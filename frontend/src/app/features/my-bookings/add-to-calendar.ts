import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { TranslocoPipe } from '@jsverse/transloco';

import { Booking } from '../../core/api/api.models';
import { BookingApi } from '../../core/api/booking-api';
import { toProblem } from '../../core/http/problem';
import { LanguageService } from '../../core/i18n/language.service';
import { Notifier } from '../../core/ui/notifier';
import { saveFile } from '../../core/ui/save-file';
import { googleCalendarUrl } from './calendar-links';

/**
 * „Naptárba” gomb egy foglaláshoz: Google Naptár (kitöltött új esemény), vagy .ics-fájl az
 * Apple és az Outlook naptárához. A fájlt a backend készíti, a választott nyelven.
 */
@Component({
  selector: 'app-add-to-calendar',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, TranslocoPipe],
  template: `
    <button matButton type="button" [matMenuTriggerFor]="menu">
      <mat-icon>event</mat-icon>
      {{ 'addToCalendar.button' | transloco }}
    </button>
    <mat-menu #menu="matMenu">
      <a mat-menu-item [href]="googleUrl()" target="_blank" rel="noopener">
        <mat-icon>open_in_new</mat-icon>
        <span>{{ 'addToCalendar.google' | transloco }}</span>
      </a>
      <button mat-menu-item type="button" (click)="download()">
        <mat-icon>download</mat-icon>
        <span>{{ 'addToCalendar.file' | transloco }}</span>
      </button>
    </mat-menu>
  `,
})
export class AddToCalendar {
  private readonly api = inject(BookingApi);
  private readonly language = inject(LanguageService);
  private readonly notifier = inject(Notifier);
  private readonly document = inject(DOCUMENT);

  readonly booking = input.required<Booking>();

  protected readonly googleUrl = computed(() =>
    googleCalendarUrl(this.booking(), this.language.current()),
  );

  protected download(): void {
    const booking = this.booking();
    this.api.calendarFile(booking.id).subscribe({
      next: (file) => saveFile(this.document, file, `foglalas-${booking.id}.ics`),
      error: (error: unknown) => this.notifier.error(toProblem(error).message),
    });
  }
}
