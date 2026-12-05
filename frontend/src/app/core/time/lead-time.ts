import { translate } from '@jsverse/transloco';

import { Language } from '../i18n/language';

/**
 * A borbély foglalási határideje: legalább hány perccel a kezdés előtt foglalhat a vendég
 * (0–1440 perc, a backend BarberProfileRequest szabálya szerint). Ezek a választható értékek;
 * ha a mentett érték nincs köztük, a lista kiegészül vele.
 */
export const LEAD_TIME_PRESETS: readonly number[] = [0, 15, 30, 60, 120, 180, 360, 720, 1440];

/** "Nincs határidő", "30 perc", "2 óra", "1 óra 30 perc", "1 nap"; angolul "30 min", "1 h 30 min". */
export function leadTimeLabel(minutes: number, lang: Language): string {
  if (minutes <= 0) {
    return translate('leadTime.none', {}, lang);
  }
  if (minutes % 1440 === 0) {
    return translate('leadTime.days', { days: minutes / 1440 }, lang);
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return translate('common.minutes', { minutes: rest }, lang);
  }
  return rest === 0
    ? translate('leadTime.hours', { hours }, lang)
    : translate('leadTime.hoursMinutes', { hours, minutes: rest }, lang);
}

/** A választható értékek növekvő sorrendben, a jelenlegi értékkel kiegészítve. */
export function leadTimeOptions(current?: number | null): number[] {
  const options = new Set(LEAD_TIME_PRESETS);
  if (current !== undefined && current !== null) {
    options.add(current);
  }
  return [...options].sort((a, b) => a - b);
}
