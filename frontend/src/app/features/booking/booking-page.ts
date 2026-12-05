import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

import { Booking, Customer } from '../../core/api/api.models';
import { BookingApi } from '../../core/api/booking-api';
import { AuthService } from '../../core/auth/auth.service';
import { toProblem } from '../../core/http/problem';
import { FullDatePipe, HufPipe } from '../../core/i18n/format.pipes';
import { LanguageService } from '../../core/i18n/language.service';
import { LocalizedPipe } from '../../core/i18n/localized.pipe';
import { msg } from '../../core/i18n/message';
import { MessagePipe } from '../../core/i18n/message.pipe';
import { initials } from '../../core/ui/initials';
import { AddToCalendar } from '../my-bookings/add-to-calendar';
import { BookingFlow, HORIZON_DAYS, Step } from './booking-flow';
import { serviceSummary, timeSummary } from './booking-selection';
import { CustomerPicker } from './customer-picker';
import { StepHeader, StepState } from './step-header';

/** Lemondási határidő órában (a backend app.booking.cancel-deadline értéke). */
const CANCEL_DEADLINE_HOURS = 24;

/**
 * Foglalási tölcsér: szolgáltatás → borbély → nap és időpont → összegzés. Belépés nélkül is
 * végigjárható; a foglaláshoz csak a végén kell belépni, a választás a címsorban megmarad.
 * A személyzet ugyanitt vendég nevében foglalhat (telefonos foglalás); a borbély csak a saját
 * naptárába.
 *
 * A választásokat és az adatok betöltését a {@link BookingFlow} végzi; ez az osztály a
 * megjelenítést és a foglalás elküldését.
 */
@Component({
  selector: 'app-booking-page',
  imports: [
    RouterLink,
    TranslocoPipe,
    MatButtonModule,
    MatCardModule,
    MatDatepickerModule,
    MatIconModule,
    MatProgressSpinnerModule,
    AddToCalendar,
    CustomerPicker,
    StepHeader,
    FullDatePipe,
    HufPipe,
    LocalizedPipe,
    MessagePipe,
  ],
  providers: [BookingFlow],
  templateUrl: './booking-page.html',
  styleUrl: './booking-page.scss',
})
export class BookingPage {
  private readonly auth = inject(AuthService);
  private readonly bookings = inject(BookingApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly language = inject(LanguageService);
  protected readonly flow = inject(BookingFlow);

  protected readonly horizonDays = HORIZON_DAYS;
  protected readonly cancelDeadlineHours = CANCEL_DEADLINE_HOURS;
  protected readonly initials = initials;

  protected readonly isLoggedIn = this.auth.isLoggedIn;
  protected readonly isStaff = computed(() => {
    const role = this.auth.role();
    return role === 'BARBER' || role === 'OWNER';
  });

  /** Személyzetnél: a vendég, akinek a nevére a foglalás szól. */
  protected readonly customer = signal<Customer | null>(null);
  protected readonly booked = signal<Booking | null>(null);
  protected readonly submitting = signal(false);

  protected readonly serviceSummary = computed(() => {
    const service = this.flow.service();
    return service ? serviceSummary(service, this.language.current()) : '';
  });
  protected readonly barberSummary = computed(() => this.flow.barber()?.fullName ?? '');
  protected readonly timeSummary = computed(() => {
    const selection = this.flow.selection();
    return selection ? timeSummary(selection, this.language.current()) : '';
  });

  protected stateOf(step: Step): StepState {
    const current = this.flow.step();
    return step < current ? 'done' : step === current ? 'active' : 'todo';
  }

  protected book(): void {
    const selection = this.flow.selection();
    if (!selection) {
      return;
    }
    const customer = this.isStaff() ? this.customer() : null;
    if (this.isStaff() && !customer) {
      this.flow.error.set(msg('booking.pickCustomer'));
      return;
    }
    this.submitting.set(true);
    this.flow.error.set(null);
    this.bookings
      .create({
        barberId: selection.barber.id,
        serviceId: selection.service.id,
        startAt: selection.slot.startAt,
        ...(customer ? { customerId: customer.id } : {}),
      })
      .subscribe({
        next: (booking) => {
          this.submitting.set(false);
          this.booked.set(booking);
          void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: {},
            replaceUrl: true,
          });
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          const problem = toProblem(error);
          this.flow.error.set(problem.message);
          if (problem.status === 409) {
            // Közben elkelt (vagy lejárt a foglalási határidő): friss időpontok ugyanarra a napra.
            this.flow.reloadSlots();
          }
        },
      });
  }

  protected newBooking(): void {
    this.booked.set(null);
    this.customer.set(null);
    this.flow.restart();
  }

  /** A belépés és a regisztráció ide tér vissza, a választással együtt. */
  protected currentUrl(): string {
    return this.router.url;
  }
}
