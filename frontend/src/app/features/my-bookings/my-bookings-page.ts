import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { filter, switchMap } from 'rxjs';

import { Booking } from '../../core/api/api.models';
import { BookingApi } from '../../core/api/booking-api';
import { toProblem } from '../../core/http/problem';
import { HufPipe } from '../../core/i18n/format.pipes';
import { LanguageService } from '../../core/i18n/language.service';
import { localized } from '../../core/i18n/localized';
import { LocalizedPipe } from '../../core/i18n/localized.pipe';
import { msg } from '../../core/i18n/message';
import { addDays, startOfDay, toIsoDate } from '../../core/time/local-date';
import { shopDate, shopTime } from '../../core/time/shop-time';
import { confirmAction } from '../../core/ui/confirm-dialog';
import { Notifier } from '../../core/ui/notifier';
import { AddToCalendar } from './add-to-calendar';
import {
  CANCEL_DEADLINE_HOURS,
  canCustomerCancel,
  splitBookings,
  statusLabel,
} from './booking-view';

/** Ennyi napra visszamenőleg mutatja a korábbi foglalásokat (a lekérdezés legfeljebb 93 napot fog át). */
const HISTORY_DAYS = 60;
/** Előre a foglalási ablak (30 nap) plusz egy nap ráhagyás. */
const AHEAD_DAYS = 31;

/** A vendég foglalásai: közelgők lemondással, alatta az elmúlt 60 nap. */
@Component({
  selector: 'app-my-bookings-page',
  imports: [
    RouterLink,
    TranslocoPipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    HufPipe,
    LocalizedPipe,
    AddToCalendar,
  ],
  templateUrl: './my-bookings-page.html',
  styleUrl: './my-bookings-page.scss',
})
export class MyBookingsPage {
  private readonly api = inject(BookingApi);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly language = inject(LanguageService);

  protected readonly historyDays = HISTORY_DAYS;
  protected readonly cancelDeadlineHours = CANCEL_DEADLINE_HOURS;
  protected readonly statusLabel = statusLabel;
  protected readonly shopDate = (instant: string) => shopDate(instant, this.language.current());
  protected readonly shopTime = shopTime;

  protected readonly bookings = signal<Booking[] | null>(null);
  protected readonly error = signal<string | null>(null);
  /** A lemondás alatt álló foglalás azonosítója (a gombja addig tiltott). */
  protected readonly cancelling = signal<number | null>(null);
  /** A „most” a lista betöltésekor és minden változáskor frissül. */
  private readonly now = signal(Date.now());

  protected readonly split = computed(() => splitBookings(this.bookings() ?? [], this.now()));

  constructor() {
    const today = startOfDay();
    this.api
      .list(toIsoDate(addDays(today, -HISTORY_DAYS)), toIsoDate(addDays(today, AHEAD_DAYS)))
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (bookings) => {
          this.now.set(Date.now());
          this.bookings.set(bookings);
        },
        error: (error: unknown) => this.error.set(toProblem(error).message),
      });
  }

  protected canCancel(booking: Booking): boolean {
    return canCustomerCancel(booking, this.now());
  }

  protected cancel(booking: Booking): void {
    const lang = this.language.current();
    const service = localized(booking.serviceName, booking.serviceNameEn, lang);
    confirmAction(this.dialog, {
      title: translate('myBookings.confirmTitle'),
      message: `${service} – ${booking.barberName}, ${shopDate(booking.startAt, lang)} ${shopTime(booking.startAt)}`,
      confirmLabel: translate('myBookings.cancel'),
      cancelLabel: translate('myBookings.keep'),
    })
      .pipe(
        filter((confirmed) => confirmed),
        switchMap(() => {
          this.cancelling.set(booking.id);
          return this.api.cancel(booking.id);
        }),
      )
      .subscribe({
        next: (updated) => {
          this.cancelling.set(null);
          this.now.set(Date.now());
          this.bookings.update((list) =>
            (list ?? []).map((item) => (item.id === updated.id ? updated : item)),
          );
          this.notifier.info(msg('myBookings.cancelled'));
        },
        error: (error: unknown) => {
          this.cancelling.set(null);
          this.notifier.error(toProblem(error).message);
        },
      });
  }
}
