/** A felület nyelvei; a fordítások a public/i18n/<nyelv>.json fájlokban vannak. */
export const LANGUAGES = ['hu', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'hu';

/** A dátumok, számok és pénzösszegek formátuma nyelvenként (Intl-locale). */
export const LOCALES: Readonly<Record<Language, string>> = { hu: 'hu-HU', en: 'en-GB' };

/** A nyelv neve a saját nyelvén: a váltógombon így mindenki megtalálja a sajátját. */
export const LANGUAGE_NAMES: Readonly<Record<Language, string>> = { hu: 'Magyar', en: 'English' };

/** Nyelvenként egy-egy előre elkészített érték, például Intl-formázó (ezek létrehozása drága). */
export function perLanguage<T>(create: (locale: string) => T): Readonly<Record<Language, T>> {
  return { hu: create(LOCALES.hu), en: create(LOCALES.en) };
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}
