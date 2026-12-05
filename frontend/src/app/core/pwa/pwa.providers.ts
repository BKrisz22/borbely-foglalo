import { EnvironmentProviders, inject, isDevMode, provideAppInitializer } from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';

import { AppUpdate } from './app-update';

/**
 * Telepíthető alkalmazás (PWA): a service worker gyorsítótárazza a felületet, így az alkalmazás
 * gyorsan indul, és telepíthető a kezdőképernyőre. Csak éles buildben fut (ng build), az
 * ng serve alatt nem. Az API-hívásokat nem tárolja: a foglalási adatok mindig frissek.
 */
export function providePwa(): EnvironmentProviders[] {
  return [
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      // Az első betöltést nem lassítja: akkor regisztrál, amikor az alkalmazás már nyugalomban van.
      registrationStrategy: 'registerWhenStable:30000',
    }),
    provideAppInitializer(() => inject(AppUpdate).watch()),
  ];
}
