import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoPipe } from '@jsverse/transloco';
import { Observable, map } from 'rxjs';

import { Booking } from '../../core/api/api.models';
import { HufPipe } from '../../core/i18n/format.pipes';
import { LanguageService } from '../../core/i18n/language.service';
import { LocalizedPipe } from '../../core/i18n/localized.pipe';
import { shopDate, shopTime } from '../../core/time/shop-time';
import { statusLabel } from '../my-bookings/booking-view';
import { BookingAction } from './calendar-events';

export interface BookingDetailsData {
  booking: Booking;
  /** A most elérhető műveletek (staffActions). */
  actions: BookingAction[];
  /** A tulajdonosnak a borbély neve is látszik. */
  showBarber: boolean;
}

/** Egy foglalás adatai a naptárból; a választott művelettel (vagy semmivel) zárul. */
@Component({
  selector: 'app-booking-details-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule, HufPipe, LocalizedPipe, TranslocoPipe],
  template: `
    <h2 mat-dialog-title>{{ booking.customerName }}</h2>
    <mat-dialog-content>
      <dl class="details">
        <dt>{{ 'booking.stepTime' | transloco }}</dt>
        <dd>
          {{ shopDate(booking.startAt) }}, {{ shopTime(booking.startAt) }}–{{
            shopTime(booking.endAt)
          }}
        </dd>
        <dt>{{ 'booking.stepService' | transloco }}</dt>
        <dd>
          {{ booking.serviceName | localized: booking.serviceNameEn }} ·
          {{ booking.priceHuf | huf }}
        </dd>
        @if (data.showBarber) {
          <dt>{{ 'staff.barber' | transloco }}</dt>
          <dd>{{ booking.barberName }}</dd>
        }
        <dt>{{ 'staff.status' | transloco }}</dt>
        <dd>{{ statusLabel(booking.status) | transloco }}</dd>
      </dl>
      @if (data.actions.includes('complete')) {
        <p class="hint">{{ 'staff.startedHint' | transloco }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" mat-dialog-close>{{ 'common.close' | transloco }}</button>
      @if (data.actions.includes('cancel')) {
        <button matButton="outlined" type="button" [mat-dialog-close]="'cancel'">
          <mat-icon>event_busy</mat-icon>
          {{ 'myBookings.cancel' | transloco }}
        </button>
      }
      @if (data.actions.includes('noShow')) {
        <button matButton="outlined" type="button" [mat-dialog-close]="'noShow'">
          <mat-icon>person_off</mat-icon>
          {{ 'staff.markNoShow' | transloco }}
        </button>
      }
      @if (data.actions.includes('complete')) {
        <button matButton="filled" type="button" [mat-dialog-close]="'complete'" cdkFocusInitial>
          <mat-icon>task_alt</mat-icon>
          {{ 'staff.markCompleted' | transloco }}
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: `
    .details {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 8px 16px;
      margin: 0;
    }

    dt {
      color: var(--mat-sys-on-surface-variant);
    }

    dd {
      margin: 0;
    }

    .hint {
      margin: 16px 0 0;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class BookingDetailsDialog {
  protected readonly data = inject<BookingDetailsData>(MAT_DIALOG_DATA);
  protected readonly booking = this.data.booking;
  private readonly language = inject(LanguageService);
  protected readonly statusLabel = statusLabel;
  protected readonly shopDate = (instant: string) => shopDate(instant, this.language.current());
  protected readonly shopTime = shopTime;
}

/** Megnyitja a foglalás adatait; a választott művelet, vagy undefined, ha csak bezárták. */
export function openBookingDetails(
  dialog: MatDialog,
  data: BookingDetailsData,
): Observable<BookingAction | undefined> {
  return dialog
    .open<BookingDetailsDialog, BookingDetailsData, BookingAction>(BookingDetailsDialog, {
      data,
      width: '460px',
    })
    .afterClosed()
    .pipe(map((result) => (isBookingAction(result) ? result : undefined)));
}

/** A sima mat-dialog-close üres szöveggel zár; csak a valódi művelet számít. */
function isBookingAction(value: unknown): value is BookingAction {
  return value === 'cancel' || value === 'complete' || value === 'noShow';
}
