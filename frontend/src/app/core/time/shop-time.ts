import { DEFAULT_LANGUAGE, Language, perLanguage } from '../i18n/language';

/**
 * Időpontok megjelenítése az üzlet idejében (Europe/Budapest), a böngésző időzónájától
 * függetlenül. A backend a foglalásokat UTC-ben adja ("2026-11-26T09:00:00Z").
 */
export const SHOP_TIME_ZONE = 'Europe/Budapest';

const DATE_FORMATS = perLanguage(
  (locale) =>
    new Intl.DateTimeFormat(locale, {
      timeZone: SHOP_TIME_ZONE,
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    }),
);

const timeFormat = new Intl.DateTimeFormat('hu-HU', {
  timeZone: SHOP_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

/** "2026. november 26., csütörtök", angolul "Thursday, 26 November 2026". */
export function shopDate(instant: string, lang: Language = DEFAULT_LANGUAGE): string {
  return DATE_FORMATS[lang].format(new Date(instant));
}

/** "10:00" (mindkét nyelven 24 órás). */
export function shopTime(instant: string): string {
  return timeFormat.format(new Date(instant));
}

const offsetFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: SHOP_TIME_ZONE,
  timeZoneName: 'longOffset',
});

/**
 * Az üzlet UTC-eltérése egy helyi napon és órában: "+01:00" télen, "+02:00" nyáron.
 * A helyi időt UTC-ként értelmezve legfeljebb két órát tévedünk, ami csak az éjszakai
 * óraátállítás körül számítana, nyitvatartási időben nem.
 */
export function shopOffset(date: string, time: string): string {
  const parts = offsetFormat.formatToParts(new Date(`${date}T${time}:00Z`));
  const name = parts.find((part) => part.type === 'timeZoneName')?.value ?? 'GMT';
  return /GMT([+-]\d{2}:\d{2})/.exec(name)?.[1] ?? '+00:00';
}
