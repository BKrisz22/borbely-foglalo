import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { BarberPublic, ServiceOffering, Slot } from '../../core/api/api.models';
import { BookingApi } from '../../core/api/booking-api';
import { CatalogApi } from '../../core/api/catalog-api';
import { AuthService } from '../../core/auth/auth.service';
import { toProblem } from '../../core/http/problem';
import { addDays, fromIsoDate, startOfDay, toIsoDate } from '../../core/time/local-date';
import {
  BookingSelection,
  PendingSelection,
  addMinutesToTime,
  groupSlots,
  readPendingSelection,
  sameInstant,
} from './booking-selection';

/** Hány napra előre lehet foglalni (a backend app.schedule.booking-horizon-days értéke; ott is ellenőrzött). */
export const HORIZON_DAYS = 30;

export type Step = 0 | 1 | 2 | 3;

/**
 * A foglalási tölcsér választásai (szolgáltatás → borbély → nap és időpont) és a hozzájuk
 * tartozó adatok betöltése. Az aktív lépés a választásokból következik (computed), így a
 * „Módosítás” egyszerűen törli az adott lépéstől kezdve a választást.
 *
 * A választás a címsorban is megmarad: belépés vagy oldalfrissítés után innen áll vissza
 * (lásd {@link PendingSelection}). A {@link BookingPage} adja a komponensszintű példányt.
 */
@Injectable()
export class BookingFlow {
  private readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogApi);
  private readonly bookings = inject(BookingApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly today = startOfDay();
  readonly lastDay = addDays(this.today, HORIZON_DAYS);

  readonly services = signal<ServiceOffering[] | null>(null);
  readonly service = signal<ServiceOffering | null>(null);
  readonly barbers = signal<BarberPublic[] | null>(null);
  readonly barber = signal<BarberPublic | null>(null);
  readonly availableDays = signal<ReadonlySet<string> | null>(null);
  readonly date = signal<Date | null>(null);
  readonly slots = signal<Slot[] | null>(null);
  readonly slot = signal<Slot | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly step = computed<Step>(() => {
    if (!this.service()) {
      return 0;
    }
    if (!this.barber()) {
      return 1;
    }
    return this.slot() ? 3 : 2;
  });

  readonly slotGroups = computed(() => groupSlots(this.slots() ?? []));

  /** A naptár csak a szabad napokat engedi kiválasztani; új függvény, ha a napok változnak. */
  readonly dateFilter = computed(() => {
    const days = this.availableDays();
    return (date: Date | null) => date !== null && days !== null && days.has(toIsoDate(date));
  });

  /** A teljes választás az összegzéshez és a visszaigazoláshoz. */
  readonly selection = computed<BookingSelection | null>(() => {
    const service = this.service();
    const barber = this.barber();
    const date = this.date();
    const slot = this.slot();
    if (!service || !barber || !date || !slot) {
      return null;
    }
    return {
      service,
      barber,
      date,
      slot,
      end: addMinutesToTime(slot.time, service.durationMinutes),
    };
  });

  /** Címsorból visszaállítandó választás; az első saját kattintás eldobja. */
  private pending: PendingSelection | null;

  constructor() {
    this.pending = readPendingSelection(this.route.snapshot.queryParamMap);
    if (this.pending?.serviceId === null) {
      this.notice.set(
        'Válaszd ki a szolgáltatást: utána a naptárban kijelölt borbély és időpont lesz kiválasztva.',
      );
    }

    this.catalog
      .services()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (services) => {
          this.services.set(services);
          const wanted = services.find((service) => service.id === this.pending?.serviceId);
          if (wanted) {
            this.selectService(wanted, true);
          } else if (this.pending?.serviceId !== null) {
            // A naptárból érkező előválasztás (serviceId: null) megmarad a szolgáltatás választásáig.
            this.pending = null;
          }
        },
        error: (error: unknown) => this.showError(error),
      });
  }

  selectService(service: ServiceOffering, restoring = false): void {
    // A naptárból érkező előválasztás (borbély, nap, időpont) a szolgáltatás kiválasztása után érvényesül.
    const preset = !restoring && this.pending !== null && this.pending.serviceId === null;
    this.startSelection(restoring || preset);
    if (preset) {
      this.notice.set(null);
    }
    this.service.set(service);
    this.resetFrom(1);
    this.syncUrl();
    this.catalog
      .barbers(service.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (barbers) => {
          if (this.service() !== service) {
            return;
          }
          const visible = this.visibleBarbers(barbers);
          this.barbers.set(visible);
          const wanted =
            visible.find((barber) => barber.id === this.pending?.barberId) ??
            (this.auth.role() === 'BARBER' && visible.length === 1 ? visible[0] : undefined);
          if (wanted) {
            this.selectBarber(wanted, true);
          } else {
            if (this.pending?.barberId) {
              this.notice.set(
                'A választott borbély ezt a szolgáltatást nem vállalja, válassz mást.',
              );
            }
            this.pending = null;
          }
        },
        error: (error: unknown) => this.showError(error),
      });
  }

  selectBarber(barber: BarberPublic, restoring = false): void {
    const service = this.service();
    if (!service) {
      return;
    }
    this.startSelection(restoring);
    this.barber.set(barber);
    this.resetFrom(2);
    this.syncUrl();
    this.bookings
      .availableDays(barber.id, service.id, toIsoDate(this.today), toIsoDate(this.lastDay))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (days) => {
          if (this.barber() !== barber) {
            return;
          }
          const available = new Set(days);
          this.availableDays.set(available);
          const wanted = this.pending?.date;
          if (wanted && available.has(wanted)) {
            this.selectDate(fromIsoDate(wanted), true);
            return;
          }
          if (wanted) {
            this.notice.set('A választott nap nem foglalható, válassz másikat.');
            this.pending = null;
          }
          // A legkorábbi szabad nap legyen kiválasztva, hogy rögtön látszódjanak az időpontok.
          if (days.length > 0) {
            this.selectDate(fromIsoDate(days[0]), true);
          }
        },
        error: (error: unknown) => this.showError(error),
      });
  }

  selectDate(date: Date | null, restoring = false): void {
    const service = this.service();
    const barber = this.barber();
    if (!date || !service || !barber) {
      return;
    }
    this.startSelection(restoring);
    this.date.set(date);
    this.slots.set(null);
    this.slot.set(null);
    this.syncUrl();
    this.bookings
      .slots(barber.id, service.id, toIsoDate(date))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (slots) => {
          if (this.date() !== date) {
            return;
          }
          this.slots.set(slots);
          const wanted = this.pending?.startAt;
          if (wanted) {
            const match = slots.find((slot) => sameInstant(slot.startAt, wanted));
            if (match) {
              this.selectSlot(match, true);
            } else {
              this.notice.set(
                'A választott időpont már nem szabad, vagy nem fér bele a szolgáltatás. Válassz másikat.',
              );
            }
          }
          this.pending = null;
        },
        error: (error: unknown) => this.showError(error),
      });
  }

  selectSlot(slot: Slot, restoring = false): void {
    this.startSelection(restoring);
    this.slot.set(slot);
    this.syncUrl();
  }

  /** Friss időpontok ugyanarra a napra (például ha közben elkelt a választott). */
  reloadSlots(): void {
    this.selectDate(this.date(), true);
  }

  /** „Módosítás”: az adott lépéstől kezdve újra kell választani. */
  editStep(step: Step): void {
    this.startSelection(false);
    if (step === 0) {
      this.service.set(null);
      this.resetFrom(1);
    } else if (step === 1) {
      this.barber.set(null);
      this.resetFrom(2);
    } else {
      this.slot.set(null);
    }
    this.syncUrl();
  }

  /** Új foglalás: minden választás és üzenet törlődik. */
  restart(): void {
    this.service.set(null);
    this.resetFrom(1);
    this.error.set(null);
    this.notice.set(null);
  }

  /** Saját kattintásnál eldobja a visszaállítást és a korábbi üzeneteket; visszaállításkor megtartja őket. */
  private startSelection(restoring: boolean): void {
    if (!restoring) {
      this.pending = null;
      this.notice.set(null);
      this.error.set(null);
    }
  }

  private resetFrom(step: 1 | 2): void {
    if (step === 1) {
      this.barbers.set(null);
      this.barber.set(null);
    }
    this.availableDays.set(null);
    this.date.set(null);
    this.slots.set(null);
    this.slot.set(null);
  }

  /** A borbély csak a saját naptárába vehet fel foglalást. */
  private visibleBarbers(barbers: BarberPublic[]): BarberPublic[] {
    const user = this.auth.user();
    return user?.role === 'BARBER'
      ? barbers.filter((barber) => barber.id === user.barberId)
      : barbers;
  }

  private syncUrl(): void {
    const date = this.date();
    void this.router.navigate([], {
      relativeTo: this.route,
      replaceUrl: true,
      queryParams: {
        serviceId: this.service()?.id ?? null,
        barberId: this.barber()?.id ?? null,
        date: date ? toIsoDate(date) : null,
        startAt: this.slot()?.startAt ?? null,
      },
    });
  }

  private showError(error: unknown): void {
    this.error.set(toProblem(error).message);
  }
}
