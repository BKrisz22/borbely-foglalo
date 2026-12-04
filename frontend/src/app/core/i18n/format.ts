import { Language, perLanguage } from './language';

/**
 * Pénzösszegek és dátumok a nyelv szokása szerint (Intl). Ugyanez a függvény szolgálja ki a
 * sablonokat (HufPipe, FullDatePipe) és a kódban összerakott szövegeket.
 */

const HUF = perLanguage(
  (locale) =>
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'HUF',
      maximumFractionDigits: 0,
    }),
);

const FULL_DATE = perLanguage((locale) => new Intl.DateTimeFormat(locale, { dateStyle: 'full' }));

/** Forintösszeg: magyarul "6500 Ft", angolul "HUF 6,500". Az ár mindig forintban marad. */
export function formatHuf(amount: number, lang: Language): string {
  return HUF[lang].format(amount);
}

/** Egy nap (a böngésző helyi dátuma) hosszan: "2026. december 1., kedd", angolul "Tuesday 1 December 2026". */
export function formatFullDate(date: Date, lang: Language): string {
  return FULL_DATE[lang].format(date);
}
