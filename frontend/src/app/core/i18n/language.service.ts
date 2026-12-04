import { DOCUMENT } from '@angular/common';
import { Injectable, InjectionToken, inject, signal } from '@angular/core';
import { DateAdapter } from '@angular/material/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom, forkJoin } from 'rxjs';

import { DEFAULT_LANGUAGE, LANGUAGES, LOCALES, Language, isLanguage } from './language';

/** Ahol a választott nyelv megmarad; tesztben kicserélhető. */
export const LANGUAGE_STORAGE = new InjectionToken<Storage>('LANGUAGE_STORAGE', {
  providedIn: 'root',
  factory: () => localStorage,
});

export const LANGUAGE_KEY = 'borbely.language';

/**
 * A felület nyelve. Induláskor mindkét nyelv fordítása betöltődik (néhány KB), így a váltás
 * azonnali. A választás a böngészőben megmarad; alapból magyar.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly transloco = inject(TranslocoService);
  private readonly storage = inject(LANGUAGE_STORAGE);
  private readonly dateAdapter = inject(DateAdapter);
  private readonly document = inject(DOCUMENT);

  private readonly active = signal<Language>(this.saved() ?? DEFAULT_LANGUAGE);
  readonly current = this.active.asReadonly();

  /** Az alkalmazás indulásakor fut (provideAppInitializer). */
  init(): Promise<void> {
    const apply = () => this.apply(this.active());
    return firstValueFrom(forkJoin(LANGUAGES.map((lang) => this.transloco.load(lang)))).then(
      apply,
      // Ha a fordítás nem töltődik be, az alkalmazás akkor is induljon el.
      apply,
    );
  }

  use(lang: Language): void {
    this.active.set(lang);
    try {
      this.storage.setItem(LANGUAGE_KEY, lang);
    } catch {
      // Tiltott tároló: a választás csak ebben a lapban él.
    }
    this.apply(lang);
  }

  private apply(lang: Language): void {
    this.transloco.setActiveLang(lang);
    this.dateAdapter.setLocale(LOCALES[lang]);
    this.document.documentElement.lang = lang;
  }

  private saved(): Language | null {
    try {
      const value = this.storage.getItem(LANGUAGE_KEY);
      return isLanguage(value) ? value : null;
    } catch {
      return null;
    }
  }
}
