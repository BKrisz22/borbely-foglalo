import { Language } from './language';

/**
 * Két nyelven tárolt adat (például a szolgáltatás neve és leírása) a megadott nyelven.
 * Ha az angol hiányzik, a magyar látszik, így üres hely helyett mindig van mit mutatni.
 */
export function localized(hu: string, en: string | null | undefined, lang: Language): string;
export function localized(
  hu: string | null,
  en: string | null | undefined,
  lang: Language,
): string | null;
export function localized(
  hu: string | null,
  en: string | null | undefined,
  lang: Language,
): string | null {
  return lang === 'en' && en?.trim() ? en : hu;
}
