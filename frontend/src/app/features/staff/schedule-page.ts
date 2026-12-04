import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import {
  CalendarOptions,
  DateSelectInfo,
  DateSpanApi,
  DatesSetInfo,
  EventApi,
  EventChangeInfo,
  EventClickInfo,
  EventInput,
  EventSourceFuncInfo,
  FullCalendarComponent,
  FullCalendarModule,
} from '@fullcalendar/angular';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { firstValueFrom, forkJoin } from 'rxjs';

import { BookingApi } from '../../core/api/booking-api';
import { ScheduleApi } from '../../core/api/schedule-api';
import { toProblem } from '../../core/http/problem';
import { LanguageService } from '../../core/i18n/language.service';
import { toIsoDate } from '../../core/time/local-date';
import { BarberPicker } from './barber-picker';
import {
  availabilityEvent,
  bookingEvent,
  entryOf,
  instantOf,
  mondayOf,
  shiftDate,
  timeOffEvent,
  wallClock,
} from './calendar-events';
import { baseCalendarOptions } from './calendar-options';
import { ScheduleEntries } from './schedule-entries';
import { StaffBarberContext } from './staff-barber';
import { WeekCopy } from './week-copy';

/**
 * A borbély beosztása heti rácson: kijelöléssel munkaidő vagy távollét vehető fel 15 perces
 * pontossággal, a munkaidő a napján belül húzható és nyújtható, kattintásra törölhető.
 * A foglalások szürke háttérként látszanak, hogy a módosítás ne vágja ki őket.
 *
 * Ez az osztály a naptárat köti össze a többivel: a mentés és a törlés a {@link ScheduleEntries},
 * a hét másolása a {@link WeekCopy} dolga.
 */
@Component({
  selector: 'app-schedule-page',
  imports: [FullCalendarModule, RouterLink, TranslocoPipe, MatIconModule, BarberPicker, WeekCopy],
  providers: [ScheduleEntries],
  templateUrl: './schedule-page.html',
  styleUrl: './staff-page.scss',
})
export class SchedulePage {
  private readonly bookings = inject(BookingApi);
  private readonly schedule = inject(ScheduleApi);
  private readonly entries = inject(ScheduleEntries);
  private readonly language = inject(LanguageService);
  protected readonly context = inject(StaffBarberContext);

  private readonly calendar = viewChild(FullCalendarComponent);
  protected readonly error = signal<string | null>(null);

  /** A látott időszak első napja ("2026-11-23"); hétnézetben hétfő. */
  private readonly visibleStart = signal<string | null>(null);
  /** A látott hét hétfője. */
  protected readonly visibleWeek = computed(() => {
    const start = this.visibleStart();
    return start === null ? null : mondayOf(start);
  });

  /** Nyelvváltáskor új beállítás-objektum: új nyelv, és az események is újratöltődnek. */
  protected readonly options = computed<CalendarOptions>(() => ({
    ...baseCalendarOptions(this.language.current()),
    selectable: true,
    selectMirror: true,
    snapDuration: '00:15',
    events: (info: EventSourceFuncInfo) => this.loadEvents(info),
    datesSet: (info: DatesSetInfo) => this.visibleStart.set(wallClock(info.startStr).date),
    // Múltba nem lehet munkaidőt vagy távollétet felvenni.
    selectAllow: (span: DateSpanApi) => instantOf(span.startStr) >= Date.now(),
    eventAllow: (span: DateSpanApi, moving: EventApi | null) => this.canMoveTo(span, moving),
    select: (info: DateSelectInfo) => this.onSelect(info),
    eventClick: (info: EventClickInfo) => this.onEventClick(info),
    eventDrop: (info: EventChangeInfo) => this.onChange(info),
    eventResize: (info: EventChangeInfo) => this.onChange(info),
  }));

  constructor() {
    effect(() => {
      this.context.barberId();
      untracked(() => this.refresh());
    });
  }

  protected refresh(): void {
    // A FullCalendar csak a nézet felépülése után jön létre; addig nincs mit frissíteni.
    this.calendar()?.getApi()?.refetchEvents();
  }

  private loadEvents(info: EventSourceFuncInfo): Promise<EventInput[]> {
    const barberId = this.context.barberId();
    if (barberId === null) {
      return Promise.resolve([]);
    }
    const from = wallClock(info.startStr).date;
    const to = shiftDate(wallClock(info.endStr).date, -1);
    const today = toIsoDate(new Date());
    const lang = this.language.current();
    this.error.set(null);
    return firstValueFrom(
      forkJoin({
        availability: this.schedule.availability(barberId, from, to),
        timeOffs: this.schedule.timeOffs(barberId, from, to),
        bookings: this.bookings.list(from, to, barberId),
      }),
    ).then(
      ({ availability, timeOffs, bookings }) => [
        ...availability.map((slot) => availabilityEvent(slot, 'block', today, lang)),
        ...timeOffs.map((timeOff) => timeOffEvent(timeOff, 'block', lang)),
        ...bookings
          .filter((booking) => booking.status !== 'CANCELLED')
          .map((booking) => bookingEvent(booking, lang, 'background')),
      ],
      (error: unknown) => {
        this.error.set(toProblem(error).message);
        return [];
      },
    );
  }

  /** A munkaidő csak a saját napján belül mozgatható (a backend a napot nem módosítja). */
  private canMoveTo(span: DateSpanApi, moving: EventApi | null): boolean {
    const entry = moving ? entryOf(moving) : null;
    if (entry?.kind !== 'availability') {
      return false;
    }
    const day = entry.availability.workDate;
    return wallClock(span.startStr).date === day && wallClock(span.endStr).date === day;
  }

  private onSelect(info: DateSelectInfo): void {
    const barberId = this.context.barberId();
    if (barberId === null) {
      return;
    }
    this.entries
      .create(barberId, info, this.overlapsWorkingTime(info), () =>
        this.calendar()?.getApi()?.unselect(),
      )
      .subscribe(() => this.refresh());
  }

  /** A kijelölés belelóg-e egy meglévő munkaidő-sávba. */
  private overlapsWorkingTime(info: DateSelectInfo): boolean {
    const events = this.calendar()?.getApi()?.getEvents() ?? [];
    return events.some(
      (event) =>
        entryOf(event)?.kind === 'availability' &&
        event.start !== null &&
        event.end !== null &&
        event.start < info.end &&
        info.start < event.end,
    );
  }

  private onEventClick(info: EventClickInfo): void {
    const entry = entryOf(info.event);
    if (entry?.kind === 'availability') {
      this.entries.deleteAvailability(entry.availability).subscribe(() => this.refresh());
    } else if (entry?.kind === 'timeOff') {
      this.entries.deleteTimeOff(entry.timeOff).subscribe(() => this.refresh());
    }
  }

  /** Húzás vagy nyújtás után menti az új időt; hibánál visszaugrik. */
  private onChange(info: EventChangeInfo): void {
    const entry = entryOf(info.event);
    const barberId = this.context.barberId();
    if (entry?.kind !== 'availability' || barberId === null) {
      info.revert();
      return;
    }
    this.entries
      .move(
        barberId,
        entry.availability,
        wallClock(info.event.startStr),
        wallClock(info.event.endStr),
        () => info.revert(),
      )
      .subscribe(() => this.refresh());
  }
}
