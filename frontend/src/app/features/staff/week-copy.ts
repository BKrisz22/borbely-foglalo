import { Component, computed, inject, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { concatMap, filter, from, switchMap, tap } from 'rxjs';

import { ScheduleApi } from '../../core/api/schedule-api';
import { toProblem } from '../../core/http/problem';
import { LanguageService } from '../../core/i18n/language.service';
import { msg } from '../../core/i18n/message';
import { toIsoDate } from '../../core/time/local-date';
import { confirmAction } from '../../core/ui/confirm-dialog';
import { Notifier } from '../../core/ui/notifier';
import { mondayOf, shiftDate, weekLabel, weeksLabel } from './calendar-events';

/** Ennyi hétre ismétli a látott hetet az „Ismétlés” gomb (a foglalási ablak 30 nap). */
const REPEAT_WEEKS = 4;

/**
 * A beosztás hét-másoló gombjai: az előző hét munkaidejét a látott hétre, vagy a látott hetet a
 * következő hetekre másolja. Csak a mostani vagy egy későbbi hétre lehet másolni.
 */
@Component({
  selector: 'app-week-copy',
  imports: [MatButtonModule, MatIconModule, TranslocoPipe],
  // A gombok a szülő .actions sorának elemei maradnak, mintha nem lenne köztük saját elem.
  host: { style: 'display: contents' },
  template: `
    <button matButton="tonal" type="button" [disabled]="!canCopy()" (click)="copyPreviousWeek()">
      <mat-icon>content_copy</mat-icon>
      {{ 'schedule.copyPrevious' | transloco }}
    </button>
    <button matButton="tonal" type="button" [disabled]="!canCopy()" (click)="repeatWeek()">
      <mat-icon>repeat</mat-icon>
      {{ 'schedule.repeat' | transloco: { weeks: repeatWeeks } }}
    </button>
  `,
})
export class WeekCopy {
  private readonly schedule = inject(ScheduleApi);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly language = inject(LanguageService);

  /** A látott hét hétfője ("2026-11-23"). */
  readonly week = input.required<string | null>();
  readonly barberId = input.required<number | null>();
  /** A munkaidő (akár csak részben) megváltozott: a naptárnak frissülnie kell. */
  readonly changed = output<void>();

  private readonly copying = signal(false);
  protected readonly repeatWeeks = REPEAT_WEEKS;

  protected readonly canCopy = computed(() => {
    const week = this.week();
    return (
      week !== null &&
      week >= mondayOf(toIsoDate(new Date())) &&
      this.barberId() !== null &&
      !this.copying()
    );
  });

  protected copyPreviousWeek(): void {
    const target = this.week();
    const barberId = this.barberId();
    if (target === null || barberId === null) {
      return;
    }
    const source = shiftDate(target, -7);
    const lang = this.language.current();
    confirmAction(this.dialog, {
      title: translate('schedule.copyPrevious'),
      message: translate('schedule.copyPreviousConfirm', {
        source: weekLabel(source, lang),
        target: weekLabel(target, lang),
      }),
      confirmLabel: translate('schedule.copy'),
    })
      .pipe(
        filter((confirmed) => confirmed),
        switchMap(() => {
          this.copying.set(true);
          return this.schedule.copyWeek(barberId, source, target);
        }),
      )
      .subscribe({
        next: (slots) => {
          this.copying.set(false);
          this.notifier.info(msg('schedule.copied', { count: slots.length }));
          this.changed.emit();
        },
        error: (error: unknown) => {
          this.copying.set(false);
          this.notifier.error(toProblem(error).message);
        },
      });
  }

  /**
   * A látott hét munkaidejét a következő hetekre másolja, hetente külön kéréssel. Ütközésnél
   * megáll: a már átmásolt hetek megmaradnak, és az üzenet megmondja, melyik hétnél akadt el.
   */
  protected repeatWeek(): void {
    const source = this.week();
    const barberId = this.barberId();
    if (source === null || barberId === null) {
      return;
    }
    const targets = Array.from({ length: REPEAT_WEEKS }, (_, index) =>
      shiftDate(source, 7 * (index + 1)),
    );
    let done = 0;
    let current = targets[0];
    const lang = this.language.current();
    confirmAction(this.dialog, {
      title: translate('schedule.repeat', { weeks: REPEAT_WEEKS }),
      message: translate('schedule.repeatConfirm', {
        source: weekLabel(source, lang),
        weeks: REPEAT_WEEKS,
        targets: weeksLabel(targets[0], REPEAT_WEEKS, lang),
      }),
      confirmLabel: translate('schedule.repeatAction'),
    })
      .pipe(
        filter((confirmed) => confirmed),
        tap(() => this.copying.set(true)),
        switchMap(() => from(targets)),
        concatMap((target) => {
          current = target;
          return this.schedule.copyWeek(barberId, source, target).pipe(tap(() => done++));
        }),
      )
      .subscribe({
        complete: () => {
          this.copying.set(false);
          if (done > 0) {
            this.notifier.info(msg('schedule.repeated', { weeks: done }));
            this.changed.emit();
          }
        },
        error: (error: unknown) => {
          this.copying.set(false);
          const failed = translate('schedule.repeatFailed', {
            week: weekLabel(current, lang),
            error: toProblem(error).message,
          });
          const prefix = done > 0 ? `${translate('schedule.repeatPartial', { done })} ` : '';
          this.notifier.error(prefix + failed);
          this.changed.emit();
        },
      });
  }
}
