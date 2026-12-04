import { Pipe, PipeTransform, inject } from '@angular/core';

import { LanguageService } from './language.service';
import { localized } from './localized';

/**
 * Két nyelven tárolt adat a választott nyelven: {{ service.name | localized: service.nameEn }}.
 * Nem tiszta pipe, és a nyelvet signalból olvassa, így nyelvváltáskor azonnal frissül.
 */
@Pipe({ name: 'localized', pure: false })
export class LocalizedPipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(hu: string, en: string | null | undefined): string;
  transform(hu: string | null, en: string | null | undefined): string | null;
  transform(hu: string | null, en: string | null | undefined): string | null {
    return localized(hu, en, this.language.current());
  }
}
