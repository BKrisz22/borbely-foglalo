import { Component, computed, inject, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { concatMap, filter, from, switchMap, tap } from 'rxjs';

import { ScheduleApi } from '../../core/api/schedule-api';
import { toProblem } from '../../core/http/problem';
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
  imports: [MatButtonModule, MatIconModule],
  // A gombok a szülő .actions sorának elemei maradnak, mintha nem lenne köztük saját elem.
  host: { style: 'display: contents' },
  template: `
    <button matButton="tonal" type="button" [disabled]="!canCopy()" (click)="copyPreviousWeek()">
      <mat-icon>content_copy</mat-icon>
      Előző hét másolása
    </button>
    <button matButton="tonal" type="button" [disabled]="!canCopy()" (click)="repeatWeek()">
      <mat-icon>repeat</mat-icon>
      Ismétlés {{ repeatWeeks }} hétre
    </button>
  `,
})
export class WeekCopy {
  private readonly schedule = inject(ScheduleApi);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);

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
    confirmAction(this.dialog, {
      title: 'Előző hét másolása',
      message:
        `Az előző hét (${weekLabel(source)}) munkaidő-sávjai erre a hétre (${weekLabel(target)}) ` +
        'kerülnek, ugyanarra a napra és órára. Ha bármelyik ütközik egy meglévővel, ' +
        'egyik sem másolódik át.',
      confirmLabel: 'Másolás',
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
          this.notifier.info(`${slots.length} munkaidő-sáv átmásolva.`);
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
    confirmAction(this.dialog, {
      title: `Ismétlés ${REPEAT_WEEKS} hétre`,
      message:
        `A látott hét (${weekLabel(source)}) munkaidő-sávjai a következő ${REPEAT_WEEKS} hétre ` +
        `(${weeksLabel(targets[0], REPEAT_WEEKS)}) kerülnek, ugyanarra a napra és órára. ` +
        'Ha egy héten ütközés van, ott megáll; a már átmásolt hetek megmaradnak.',
      confirmLabel: 'Ismétlés',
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
            this.notifier.info(`A hét munkaideje átmásolva a következő ${done} hétre.`);
            this.changed.emit();
          }
        },
        error: (error: unknown) => {
          this.copying.set(false);
          const prefix = done > 0 ? `${done} hét kész. ` : '';
          this.notifier.error(
            `${prefix}A ${weekLabel(current)} közötti hétnél elakadt: ${toProblem(error).message}`,
          );
          this.changed.emit();
        },
      });
  }
}
