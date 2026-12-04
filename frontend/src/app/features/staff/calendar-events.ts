import type { EventInput } from '@fullcalendar/angular';
import { translate } from '@jsverse/transloco';

import {
  Availability,
  AvailabilitySlotRequest,
  Booking,
  BookingStatus,
  TimeOff,
} from '../../core/api/api.models';
import { Language, perLanguage } from '../../core/i18n/language';
import { localized } from '../../core/i18n/localized';
import { addDays, fromIsoDate, toIsoDate } from '../../core/time/local-date';
import { shopDate, shopOffset, shopTime } from '../../core/time/shop-time';
import { statusLabel } from '../my-bookings/booking-view';

/**
 * A naptár és a beosztás bejegyzései FullCalendar-eseményként. A naptár az üzlet idejében
 * (Europe/Budapest) fut: a munkaidő helyi napként és órában érkezik ("2026-11-24", "09:00:00"),
 * a foglalás és a távollét UTC-időpontként; a FullCalendar mindkettőt budapesti időre teszi.
 */

/** Az eseményhez csatolt eredeti adat (extendedProps.entry). */
export type CalendarEntry =
  | { kind: 'booking'; booking: Booking }
  | { kind: 'availability'; availability: Availability }
  | { kind: 'timeOff'; timeOff: TimeOff };

/** Háttérként (a naptárban a munkaidő) vagy kattintható, húzható blokként jelenjen meg. */
export type EntryDisplay = 'block' | 'background';

/** A Material-téma színei; a FullCalendar CSS-változóként teszi az eseményre. */
const BOOKING_COLORS: Readonly<Record<BookingStatus, [string, string]>> = {
  BOOKED: ['var(--mat-sys-primary)', 'var(--mat-sys-on-primary)'],
  COMPLETED: ['var(--mat-sys-secondary)', 'var(--mat-sys-on-secondary)'],
  NO_SHOW: ['var(--mat-sys-error)', 'var(--mat-sys-on-error)'],
  CANCELLED: ['var(--mat-sys-outline)', 'var(--mat-sys-surface)'],
};

/**
 * A beosztásban a munkaidő-blokk áttetsző, hogy alatta látsszanak a foglalások (háttéresemények
 * a blokkok alatti rétegben).
 */
const AVAILABILITY_BLOCK_COLOR = 'color-mix(in oklab, var(--mat-sys-primary) 14%, transparent)';

/**
 * A beosztásban a munkaidő-blokk osztálya. A blokk nem tölti ki a napot (styles.scss), így a jobb
 * oldali sávban új kijelölés kezdhető, például munkaidőn belüli távollét.
 */
export const AVAILABILITY_BLOCK_CLASS = 'availability-block-event';
const BOOKING_BACKGROUND_COLOR = 'var(--mat-sys-on-surface-variant)';

/** "09:00:00" vagy "09:00" → "09:00" */
export function hhmm(time: string): string {
  return time.slice(0, 5);
}

/** Foglalás; a címben a vendég és a szolgáltatás a választott nyelven. */
export function bookingEvent(
  booking: Booking,
  lang: Language,
  display: EntryDisplay = 'block',
): EventInput {
  const [color, contrastColor] =
    display === 'background' ? [BOOKING_BACKGROUND_COLOR, ''] : BOOKING_COLORS[booking.status];
  const status =
    booking.status === 'BOOKED' ? '' : ` (${translate(statusLabel(booking.status), {}, lang)})`;
  const service = localized(booking.serviceName, booking.serviceNameEn, lang);
  return {
    id: `booking-${booking.id}`,
    title: `${booking.customerName} · ${service}${status}`,
    start: booking.startAt,
    end: booking.endAt,
    display: display === 'background' ? 'background' : 'auto',
    color,
    contrastColor,
    editable: false,
    extendedProps: { entry: { kind: 'booking', booking } satisfies CalendarEntry },
  };
}

/**
 * Munkaidő-sáv. Blokként csak a mai és a későbbi napoké húzható: múltbeli sávot a backend
 * sem enged módosítani.
 */
export function availabilityEvent(
  availability: Availability,
  display: EntryDisplay,
  today: string,
  lang: Language,
): EventInput {
  return {
    id: `availability-${availability.id}`,
    title: translate('staff.workingTime', {}, lang),
    start: `${availability.workDate}T${hhmm(availability.startTime)}`,
    end: `${availability.workDate}T${hhmm(availability.endTime)}`,
    display: display === 'background' ? 'background' : 'auto',
    color: display === 'background' ? 'var(--mat-sys-primary)' : AVAILABILITY_BLOCK_COLOR,
    contrastColor: 'var(--mat-sys-on-primary-container)',
    editable: display === 'block' && availability.workDate >= today,
    ...(display === 'block' ? { className: AVAILABILITY_BLOCK_CLASS } : {}),
    extendedProps: { entry: { kind: 'availability', availability } satisfies CalendarEntry },
  };
}

export function timeOffEvent(timeOff: TimeOff, display: EntryDisplay, lang: Language): EventInput {
  return {
    id: `time-off-${timeOff.id}`,
    title: timeOff.reason
      ? translate('staff.timeOffWithReason', { reason: timeOff.reason }, lang)
      : translate('staff.timeOff', {}, lang),
    start: timeOff.startAt,
    end: timeOff.endAt,
    display: display === 'background' ? 'background' : 'auto',
    color: display === 'background' ? 'var(--mat-sys-error)' : 'var(--mat-sys-error-container)',
    contrastColor: 'var(--mat-sys-on-error-container)',
    editable: false,
    extendedProps: { entry: { kind: 'timeOff', timeOff } satisfies CalendarEntry },
  };
}

/** Az esemény eredeti adata; idegen eseménynél null. */
export function entryOf(event: { extendedProps: Record<string, unknown> }): CalendarEntry | null {
  return (event.extendedProps['entry'] as CalendarEntry | undefined) ?? null;
}

/** Egy időpont a naptár (az üzlet) idejében: nap és óra:perc. */
export interface WallClock {
  date: string;
  time: string;
}

const WALL_CLOCK = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/;
const HAS_OFFSET = /(Z|[+-]\d{2}:\d{2})$/;

/** A FullCalendar időpontszövege ("2026-11-24T09:00:00+01:00") → { date, time }. */
export function wallClock(value: string): WallClock {
  const match = WALL_CLOCK.exec(value);
  if (!match) {
    throw new Error(`Nem értelmezhető időpont: ${value}`);
  }
  return { date: match[1], time: match[2] };
}

/** Időzónával ellátott időpont a backendnek (a távollét OffsetDateTime-ot vár). */
export function withShopOffset(value: string): string {
  if (HAS_OFFSET.test(value)) {
    return value;
  }
  const { date, time } = wallClock(value);
  return `${date}T${time}:00${shopOffset(date, time)}`;
}

/** Az időpont ezredmásodpercben, a Date.now()-val összevethetően. */
export function instantOf(value: string): number {
  return Date.parse(withShopOffset(value));
}

/**
 * Kijelölt időszakból munkaidő-sáv; null, ha nem egy napon belül van (éjfélig tartó
 * kijelölés vége már a következő nap, azt sem lehet munkaidőnek felvenni).
 */
export function availabilityRequest(
  start: WallClock,
  end: WallClock,
): AvailabilitySlotRequest | null {
  if (start.date !== end.date) {
    return null;
  }
  return { workDate: start.date, startTime: start.time, endTime: end.time };
}

/** A nap hetének hétfője ("2026-11-26" → "2026-11-23"). */
export function mondayOf(date: string): string {
  const day = fromIsoDate(date);
  return toIsoDate(addDays(day, -((day.getDay() + 6) % 7)));
}

/** Egy ISO nap eltolva ("2026-11-23", -7 → "2026-11-16"). */
export function shiftDate(date: string, days: number): string {
  return toIsoDate(addDays(fromIsoDate(date), days));
}

// A nap ISO-dátumként érkezik, ezért UTC-ben formázzuk: így nem csúszik el a böngésző időzónájával.
const DAY_FORMATS = perLanguage(
  (locale) =>
    new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    }),
);

const SHORT_DAY_FORMATS = perLanguage(
  (locale) =>
    new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
    }),
);

/** "november 24., kedd", angolul "Tuesday 24 November" */
export function dayLabel(date: string, lang: Language): string {
  return DAY_FORMATS[lang].format(new Date(`${date}T00:00:00Z`));
}

/** A hétfőtől vasárnapig tartó hét: "nov. 23. – nov. 29.", angolul "23 Nov – 29 Nov" */
export function weekLabel(monday: string, lang: Language): string {
  return weeksLabel(monday, 1, lang);
}

/** Egymást követő hetek a hétfőtől az utolsó vasárnapig: "nov. 30. – dec. 27." */
export function weeksLabel(firstMonday: string, weeks: number, lang: Language): string {
  const day = (date: string) => SHORT_DAY_FORMATS[lang].format(new Date(`${date}T00:00:00Z`));
  return `${day(firstMonday)} – ${day(shiftDate(firstMonday, 7 * weeks - 1))}`;
}

/** "november 24., kedd, 09:00–12:00", több napon át: "november 24., kedd 12:00 – november 26., csütörtök 18:00" */
export function rangeLabel(start: WallClock, end: WallClock, lang: Language): string {
  const day = (date: string) => dayLabel(date, lang);
  return start.date === end.date
    ? `${day(start.date)}, ${start.time}–${end.time}`
    : `${day(start.date)} ${start.time} – ${day(end.date)} ${end.time}`;
}

/** Egy munkaidő-sáv a megerősítő ablakhoz: "november 24., kedd, 09:00–12:00". */
export function availabilityLabel(slot: Availability, lang: Language): string {
  return rangeLabel(
    { date: slot.workDate, time: hhmm(slot.startTime) },
    { date: slot.workDate, time: hhmm(slot.endTime) },
    lang,
  );
}

/** Egy távollét a megerősítő ablakhoz, az üzlet idejében, az indoklással: "2026. november 24., kedd, 12:00–14:00 (orvos)". */
export function timeOffLabel(timeOff: TimeOff, lang: Language): string {
  const startDate = shopDate(timeOff.startAt, lang);
  const endDate = shopDate(timeOff.endAt, lang);
  const range =
    startDate === endDate
      ? `${startDate}, ${shopTime(timeOff.startAt)}–${shopTime(timeOff.endAt)}`
      : `${startDate} ${shopTime(timeOff.startAt)} – ${endDate} ${shopTime(timeOff.endAt)}`;
  return range + (timeOff.reason ? ` (${timeOff.reason})` : '');
}

/** Mit tehet a személyzet egy foglalással: kezdés előtt lemondhatja, utána lezárhatja. */
export type BookingAction = 'cancel' | 'complete' | 'noShow';

export function staffActions(booking: Booking, now: number): BookingAction[] {
  if (booking.status !== 'BOOKED') {
    return [];
  }
  return Date.parse(booking.startAt) > now ? ['cancel'] : ['complete', 'noShow'];
}
