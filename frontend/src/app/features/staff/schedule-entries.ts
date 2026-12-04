import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { DateSelectInfo } from '@fullcalendar/angular';
import { translate } from '@jsverse/transloco';
import {
  EMPTY,
  Observable,
  OperatorFunction,
  catchError,
  filter,
  map,
  pipe,
  switchMap,
  tap,
} from 'rxjs';

import { Availability, TimeOff } from '../../core/api/api.models';
import { ScheduleApi } from '../../core/api/schedule-api';
import { toProblem } from '../../core/http/problem';
import { LanguageService } from '../../core/i18n/language.service';
import { Message, msg } from '../../core/i18n/message';
import { confirmAction } from '../../core/ui/confirm-dialog';
import { Notifier } from '../../core/ui/notifier';
import {
  WallClock,
  availabilityLabel,
  availabilityRequest,
  rangeLabel,
  timeOffLabel,
  wallClock,
  withShopOffset,
} from './calendar-events';
import { NewEntryResult, openNewEntry } from './new-entry-dialog';

/**
 * A beosztás bejegyzéseinek felvétele, módosítása és törlése. Ahol kell, megerősítést kér, és a
 * végén szól a felhasználónak. Minden metódus olyan Observable-t ad, amely sikeres mentés után
 * egyszer jelez (ekkor kell a naptárat frissíteni); hibánál üzenetet mutat, és jelzés nélkül zárul.
 */
@Injectable()
export class ScheduleEntries {
  private readonly schedule = inject(ScheduleApi);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly language = inject(LanguageService);

  /**
   * Új munkaidő vagy távollét a kijelölt időszakra; a párbeszédablakban dől el, melyik (meglévő
   * munkaidőn belül a távollét az alapértelmezés). A `dialogClosed` az ablak bezárásakor fut
   * (a naptárban ekkor szűnik meg a kijelölés).
   */
  create(
    barberId: number,
    info: DateSelectInfo,
    insideWorkingTime: boolean,
    dialogClosed: () => void,
  ): Observable<void> {
    const start = wallClock(info.startStr);
    const end = wallClock(info.endStr);
    return openNewEntry(this.dialog, {
      label: rangeLabel(start, end, this.language.current()),
      sameDay: availabilityRequest(start, end) !== null,
      insideWorkingTime,
    }).pipe(
      tap(() => dialogClosed()),
      filter((result) => result !== undefined),
      switchMap((result) => this.save(barberId, result, start, end, info)),
      this.report(),
    );
  }

  /** A munkaidő új kezdete és vége ugyanazon a napon; ha nem sikerül, lefut a `failed`. */
  move(
    barberId: number,
    availability: Availability,
    start: WallClock,
    end: WallClock,
    failed: () => void,
  ): Observable<void> {
    const slot = availabilityRequest(start, end);
    if (slot === null || slot.workDate !== availability.workDate) {
      failed();
      this.notifier.error(msg('schedule.moveWithinDay'));
      return EMPTY;
    }
    return this.schedule
      .updateAvailability(barberId, availability.id, {
        startTime: slot.startTime,
        endTime: slot.endTime,
      })
      .pipe(
        map(() => msg('schedule.availabilityMoved', { range: this.range(start, end) })),
        this.report(failed),
      );
  }

  deleteAvailability(slot: Availability): Observable<void> {
    const label = availabilityLabel(slot, this.language.current());
    return this.confirmDelete(translate('schedule.deleteAvailability'), label, () =>
      this.schedule.deleteAvailability(slot.barberId, slot.id),
    );
  }

  deleteTimeOff(timeOff: TimeOff): Observable<void> {
    const label = timeOffLabel(timeOff, this.language.current());
    return this.confirmDelete(translate('schedule.deleteTimeOff'), label, () =>
      this.schedule.deleteTimeOff(timeOff.barberId, timeOff.id),
    );
  }

  /** A kijelölt időszak a választott nyelven, az üzenetekhez. */
  private range(start: WallClock, end: WallClock): string {
    return rangeLabel(start, end, this.language.current());
  }

  private save(
    barberId: number,
    result: NewEntryResult,
    start: WallClock,
    end: WallClock,
    info: DateSelectInfo,
  ): Observable<Message> {
    const slot = availabilityRequest(start, end);
    if (result.kind === 'availability' && slot !== null) {
      return this.schedule
        .createAvailability(barberId, [slot])
        .pipe(map(() => msg('schedule.availabilityAdded', { range: this.range(start, end) })));
    }
    return this.schedule
      .createTimeOff(barberId, {
        startAt: withShopOffset(info.startStr),
        endAt: withShopOffset(info.endStr),
        reason: result.kind === 'timeOff' ? result.reason : null,
      })
      .pipe(map(() => msg('schedule.timeOffAdded', { range: this.range(start, end) })));
  }

  private confirmDelete(
    title: string,
    message: string,
    remove: () => Observable<void>,
  ): Observable<void> {
    return confirmAction(this.dialog, {
      title,
      message,
      confirmLabel: translate('common.delete'),
    }).pipe(
      filter((confirmed) => confirmed),
      switchMap(() => remove()),
      map(() => msg('schedule.deleted')),
      this.report(),
    );
  }

  /** Sikernél kiírja az üzenetet és jelez; hibánál lefuttatja a `failed`-et, és kiírja a hibát. */
  private report(failed?: () => void): OperatorFunction<Message, void> {
    return pipe(
      tap((message: Message) => this.notifier.info(message)),
      map(() => undefined),
      catchError((error: unknown) => {
        failed?.();
        this.notifier.error(toProblem(error).message);
        return EMPTY;
      }),
    );
  }
}
