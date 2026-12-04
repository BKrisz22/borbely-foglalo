import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import {
  CalendarOptions,
  DateClickInfo,
  EventClickInfo,
  EventInput,
  EventSourceFuncInfo,
  FullCalendarComponent,
  FullCalendarModule,
} from '@fullcalendar/angular';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import {
  EMPTY,
  Observable,
  filter,
  firstValueFrom,
  forkJoin,
  fromEvent,
  interval,
  map,
  merge,
  switchMap,
} from 'rxjs';

import { Booking } from '../../core/api/api.models';
import { BookingApi } from '../../core/api/booking-api';
import { ScheduleApi } from '../../core/api/schedule-api';
import { toProblem } from '../../core/http/problem';
import { LanguageService } from '../../core/i18n/language.service';
import { localized } from '../../core/i18n/localized';
import { Translatable, msg } from '../../core/i18n/message';
import { toIsoDate } from '../../core/time/local-date';
import { shopDate, shopTime } from '../../core/time/shop-time';
import { confirmAction } from '../../core/ui/confirm-dialog';
import { Notifier } from '../../core/ui/notifier';
import { BarberPicker } from './barber-picker';
import { openBookingDetails } from './booking-details-dialog';
import {
  BookingAction,
  availabilityEvent,
  bookingEvent,
  dayLabel,
  entryOf,
  instantOf,
  shiftDate,
  staffActions,
  timeOffEvent,
  wallClock,
  withShopOffset,
} from './calendar-events';
import { baseCalendarOptions } from './calendar-options';
import { StaffBarberContext } from './staff-barber';

/** Ilyen időközönként frissül magától a naptár (az új foglalások így maguktól megjelennek). */
const REFRESH_INTERVAL_MS = 60_000;

const DONE_MESSAGES: Readonly<Record<BookingAction, Translatable>> = {
  cancel: msg('calendar.cancelled'),
  complete: msg('calendar.completed'),
  noShow: msg('calendar.noShow'),
};

/**
 * A borbély heti naptára: a foglalások kattintható blokkok, a munkaidő és a távollét háttérszín.
 * Egy foglalásra kattintva kezdés előtt lemondható, utána lezárható (megjelent, nem jelent meg);
 * üres időpontra kattintva telefonos foglalás vehető fel erre a borbélyra és időpontra.
 */
@Component({
  selector: 'app-calendar-page',
  imports: [
    FullCalendarModule,
    RouterLink,
    TranslocoPipe,
    MatButtonModule,
    MatIconModule,
    BarberPicker,
  ],
  templateUrl: './calendar-page.html',
  styleUrl: './staff-page.scss',
})
export class CalendarPage {
  private readonly bookings = inject(BookingApi);
  private readonly schedule = inject(ScheduleApi);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  protected readonly context = inject(StaffBarberContext);

  private readonly calendar = viewChild(FullCalendarComponent);
  protected readonly error = signal<string | null>(null);

  /**
   * Nyelvváltáskor új beállítás-objektum készül: a FullCalendar átvált az új nyelvre, és az új
   * eseményforrás miatt újratölti az eseményeket, így a címük is az új nyelven jelenik meg.
   */
  protected readonly options = computed<CalendarOptions>(() => ({
    ...baseCalendarOptions(this.language.current()),
    snapDuration: '00:15',
    events: (info: EventSourceFuncInfo) => this.loadEvents(info),
    eventClick: (info: EventClickInfo) => this.onEventClick(info),
    dateClick: (info: DateClickInfo) => this.onDateClick(info),
  }));

  constructor() {
    // Másik borbély választásakor (tulajdonos) újratölt.
    effect(() => {
      this.context.barberId();
      untracked(() => this.refresh());
    });
    // Percenként, és amikor a lap újra előtérbe kerül, frissül: az új foglalások maguktól megjelennek.
    merge(interval(REFRESH_INTERVAL_MS), fromEvent(document, 'visibilitychange'))
      .pipe(
        filter(() => document.visibilityState === 'visible'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.refresh());
  }

  private refresh(): void {
    // A FullCalendar csak a nézet felépülése után jön létre; addig nincs mit frissíteni.
    this.calendar()?.getApi()?.refetchEvents();
  }

  private loadEvents(info: EventSourceFuncInfo): Promise<EventInput[]> {
    const barberId = this.context.barberId();
    if (barberId === null) {
      return Promise.resolve([]);
    }
    // A FullCalendar vége kizáró, a backendé beleértő.
    const from = wallClock(info.startStr).date;
    const to = shiftDate(wallClock(info.endStr).date, -1);
    const today = toIsoDate(new Date());
    const lang = this.language.current();
    this.error.set(null);
    return firstValueFrom(
      forkJoin({
        bookings: this.bookings.list(from, to, barberId),
        availability: this.schedule.availability(barberId, from, to),
        timeOffs: this.schedule.timeOffs(barberId, from, to),
      }),
    ).then(
      ({ bookings, availability, timeOffs }) => [
        ...availability.map((slot) => availabilityEvent(slot, 'background', today, lang)),
        ...timeOffs.map((timeOff) => timeOffEvent(timeOff, 'background', lang)),
        ...bookings
          .filter((booking) => booking.status !== 'CANCELLED')
          .map((booking) => bookingEvent(booking, lang)),
      ],
      (error: unknown) => {
        this.error.set(toProblem(error).message);
        return [];
      },
    );
  }

  /** Üres, jövőbeli időpontra kattintva a foglalási tölcsér nyílik meg előválasztással. */
  private onDateClick(info: DateClickInfo): void {
    const barberId = this.context.barberId();
    if (barberId === null || instantOf(info.dateStr) <= Date.now()) {
      return;
    }
    const { date, time } = wallClock(info.dateStr);
    const who = this.context.barberName();
    const day = dayLabel(date, this.language.current());
    confirmAction(this.dialog, {
      title: translate('nav.staffBooking'),
      message: `${who ? who + ', ' : ''}${day}, ${time}. ${translate('calendar.newBookingNext')}`,
      confirmLabel: translate('common.continue'),
    })
      .pipe(filter((confirmed) => confirmed))
      .subscribe(() => {
        void this.router.navigate(['/foglalas'], {
          queryParams: { barberId, date, startAt: withShopOffset(info.dateStr) },
        });
      });
  }

  private onEventClick(info: EventClickInfo): void {
    const entry = entryOf(info.event);
    if (entry?.kind === 'booking') {
      this.openBooking(entry.booking);
    }
  }

  private openBooking(booking: Booking): void {
    openBookingDetails(this.dialog, {
      booking,
      actions: staffActions(booking, Date.now()),
      showBarber: this.context.isOwner(),
    })
      .pipe(
        filter((action) => action !== undefined),
        switchMap((action) => this.run(booking, action)),
      )
      .subscribe({
        next: (action) => {
          this.notifier.info(DONE_MESSAGES[action]);
          this.refresh();
        },
        error: (error: unknown) => {
          this.notifier.error(toProblem(error).message);
          this.refresh();
        },
      });
  }

  /** Végrehajtja a műveletet; a lemondást előbb megerősítteti. */
  private run(booking: Booking, action: BookingAction): Observable<BookingAction> {
    if (action === 'complete') {
      return this.bookings.complete(booking.id).pipe(map(() => action));
    }
    if (action === 'noShow') {
      return this.bookings.noShow(booking.id).pipe(map(() => action));
    }
    const lang = this.language.current();
    const service = localized(booking.serviceName, booking.serviceNameEn, lang);
    const when = `${shopDate(booking.startAt, lang)} ${shopTime(booking.startAt)}`;
    return confirmAction(this.dialog, {
      title: translate('myBookings.confirmTitle'),
      message: `${booking.customerName}: ${service}, ${when}. ${translate('calendar.notifyCustomer')}`,
      confirmLabel: translate('myBookings.cancel'),
      cancelLabel: translate('myBookings.keep'),
    }).pipe(
      switchMap((confirmed) =>
        confirmed ? this.bookings.cancel(booking.id).pipe(map(() => action)) : EMPTY,
      ),
    );
  }
}
