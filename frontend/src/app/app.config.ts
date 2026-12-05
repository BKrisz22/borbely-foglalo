import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  MAT_FORM_FIELD_DEFAULT_OPTIONS,
  MatFormFieldDefaultOptions,
} from '@angular/material/form-field';
import { TitleStrategy, provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { AuthService } from './core/auth/auth.service';
import { acceptLanguageInterceptor, provideI18n } from './core/i18n/i18n.providers';
import { providePwa } from './core/pwa/pwa.providers';
import { AppTitleStrategy } from './core/ui/app-title-strategy';
import { provideDateAdapter } from './core/ui/date-adapter';

const formFieldDefaults: MatFormFieldDefaultOptions = { appearance: 'outline' };

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: az útvonal paraméterei, a query és a data a komponens inputjaiba kerül.
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, acceptLanguageInterceptor])),
    // Szövegek, dátum- és pénzformátum a választott nyelven (core/i18n).
    ...provideI18n(),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    { provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: formFieldDefaults },
    // A Material naptár hétfői hétkezdettel; a nyelvét a LanguageService állítja.
    ...provideDateAdapter(),
    ...providePwa(),
    provideAppInitializer(() => inject(AuthService).syncUser()),
  ],
};
