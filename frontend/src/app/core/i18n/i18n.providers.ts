import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import {
  EnvironmentProviders,
  Injectable,
  inject,
  isDevMode,
  provideAppInitializer,
} from '@angular/core';
import { Translation, TranslocoLoader, provideTransloco } from '@jsverse/transloco';

import { DEFAULT_LANGUAGE, LANGUAGES } from './language';
import { LanguageService } from './language.service';

/** A fordítások a public/i18n mappából jönnek (/i18n/hu.json, /i18n/en.json). */
@Injectable({ providedIn: 'root' })
export class TranslationLoader implements TranslocoLoader {
  private readonly http = inject(HttpClient);

  getTranslation(lang: string) {
    return this.http.get<Translation>(`/i18n/${lang}.json`);
  }
}

/** Az /api/ kérések a felület nyelvén kérik a backend üzeneteit (messages_en.properties). */
export const acceptLanguageInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) {
    return next(request);
  }
  const language = inject(LanguageService).current();
  return next(request.clone({ setHeaders: { 'Accept-Language': language } }));
};

/**
 * Transloco a szövegekhez, és a választott nyelv beállítása induláskor. A dátumokat és a
 * pénzösszegeket a format.ts formázza (Intl), a nyelvhez tartozó locale-lal.
 */
export function provideI18n(): EnvironmentProviders[] {
  return [
    ...provideTransloco({
      config: {
        availableLangs: [...LANGUAGES],
        defaultLang: DEFAULT_LANGUAGE,
        fallbackLang: DEFAULT_LANGUAGE,
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
        missingHandler: { useFallbackTranslation: true },
      },
      loader: TranslationLoader,
    }),
    provideAppInitializer(() => inject(LanguageService).init()),
  ];
}
