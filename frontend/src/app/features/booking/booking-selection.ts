import { ParamMap } from '@angular/router';
import { translate } from '@jsverse/transloco';

import { BarberPublic, ServiceOffering, Slot } from '../../core/api/api.models';
import { formatFullDate, formatHuf } from '../../core/i18n/format';
import { Language } from '../../core/i18n/language';
import { localized } from '../../core/i18n/localized';
import { isIsoDate } from '../../core/time/local-date';

/**
 * A címsorban megőrzött választás (?serviceId=1&barberId=2&date=2026-12-01&startAt=…).
 * Így a tölcsér belépés vagy oldalfrissítés után ugyanott folytatódik, és a hivatkozás
 * meg is osztható. Szolgáltatás nélkül (?barberId=2&date=…&startAt=…) a naptárból érkező
 * előválasztás: a borbély, a nap és az időpont a szolgáltatás kiválasztása után érvényesül.
 */
export interface PendingSelection {
  /** null: előválasztás a naptárból, a szolgáltatást még választani kell. */
  serviceId: number | null;
  barberId: number | null;
  date: string | null;
  startAt: string | null;
}

export function readPendingSelection(params: ParamMap): PendingSelection | null {
  const serviceId = toId(params.get('serviceId'));
  const barberId = toId(params.get('barberId'));
  // Szolgáltatás és borbély nélkül nincs mit visszaállítani.
  if (serviceId === null && barberId === null) {
    return null;
  }
  const date = params.get('date');
  return {
    serviceId,
    barberId,
    date: isIsoDate(date) ? date : null,
    startAt: params.get('startAt'),
  };
}

function toId(value: string | null): number | null {
  const id = Number(value);
  return value !== null && Number.isInteger(id) && id > 0 ? id : null;
}

export interface SlotGroup {
  /** A napszak nevének fordítási kulcsa ("booking.morning"). */
  label: string;
  slots: Slot[];
}

/** Napszakok szerint csoportosít (a slot helyi ideje alapján): délelőtt, délután (12-től), este (17-től). */
export function groupSlots(slots: readonly Slot[]): SlotGroup[] {
  const groups: SlotGroup[] = [
    { label: 'booking.morning', slots: [] },
    { label: 'booking.afternoon', slots: [] },
    { label: 'booking.evening', slots: [] },
  ];
  for (const slot of slots) {
    const hour = Number(slot.time.slice(0, 2));
    groups[hour < 12 ? 0 : hour < 17 ? 1 : 2].slots.push(slot);
  }
  return groups.filter((group) => group.slots.length > 0);
}

/** "09:45" + 30 perc → "10:15". */
export function addMinutesToTime(time: string, minutes: number): string {
  const [hours, mins] = time.split(':').map(Number);
  const total = (hours * 60 + mins + minutes) % (24 * 60);
  const pad = (value: number) => value.toString().padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** Ugyanazt az időpillanatot jelöli-e a két ISO időpont (például "…T08:00:00Z" és "…T09:00:00+01:00"). */
export function sameInstant(a: string, b: string): boolean {
  const first = Date.parse(a);
  return !Number.isNaN(first) && first === Date.parse(b);
}

/** A teljes választás az összegzéshez és a visszaigazoláshoz; az `end` a szolgáltatás vége ("10:15"). */
export interface BookingSelection {
  service: ServiceOffering;
  barber: BarberPublic;
  date: Date;
  slot: Slot;
  end: string;
}

/** A szolgáltatás lépés összefoglalója: "Hajvágás · 30 perc · 6500 Ft", angolul "Haircut · 30 min · HUF 6,500". */
export function serviceSummary(service: ServiceOffering, lang: Language): string {
  const name = localized(service.name, service.nameEn, lang);
  const minutes = translate('common.minutes', { minutes: service.durationMinutes }, lang);
  return `${name} · ${minutes} · ${formatHuf(service.priceHuf, lang)}`;
}

/** Az időpont lépés összefoglalója: "2026. december 1., kedd, 09:00–09:30". */
export function timeSummary(selection: BookingSelection, lang: Language): string {
  return `${formatFullDate(selection.date, lang)}, ${selection.slot.time}–${selection.end}`;
}
