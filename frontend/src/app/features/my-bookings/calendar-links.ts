import { translate } from '@jsverse/transloco';

import { Booking } from '../../core/api/api.models';
import { Language } from '../../core/i18n/language';
import { localized } from '../../core/i18n/localized';
import { CANCEL_DEADLINE_HOURS } from './booking-view';

/** "2026-12-07T08:00:00Z" → "20261207T080000Z", ahogy a Google Naptár várja. */
function utc(instant: string): string {
  return new Date(instant)
    .toISOString()
    .replace(/\.\d{3}/, '')
    .replace(/[-:]/g, '');
}

/**
 * Hivatkozás, amely a Google Naptárban kitöltve nyitja meg az új eseményt: a vendégnek csak
 * a mentést kell megnyomnia. Ugyanaz a cím és leírás, mint a backend .ics-fájljában.
 */
export function googleCalendarUrl(booking: Booking, lang: Language): string {
  const service = localized(booking.serviceName, booking.serviceNameEn, lang);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${service} – ${booking.barberName}`,
    dates: `${utc(booking.startAt)}/${utc(booking.endAt)}`,
    details: translate('addToCalendar.details', { hours: CANCEL_DEADLINE_HOURS }, lang),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
