import { ModuleWithProviders } from '@angular/core';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../../public/i18n/en.json';
import hu from '../../../../public/i18n/hu.json';

/** Transloco a tesztekhez a valódi fordításokkal, előre betöltve; az alapnyelv magyar. */
export function translocoTesting(): ModuleWithProviders<TranslocoTestingModule> {
  return TranslocoTestingModule.forRoot({
    langs: { hu, en },
    translocoConfig: { availableLangs: ['hu', 'en'], defaultLang: 'hu' },
    preloadLangs: true,
  });
}
