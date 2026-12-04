import { Pipe, PipeTransform, inject } from '@angular/core';

import { formatFullDate, formatHuf } from './format';
import { LanguageService } from './language.service';

/**
 * A formázó pipe-ok nem tiszták, és a nyelvet signalból olvassák, így nyelvváltáskor
 * azonnal az új formátum látszik.
 */

/** {{ service.priceHuf | huf }} → "6500 Ft", angolul "HUF 6,500". */
@Pipe({ name: 'huf', pure: false })
export class HufPipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(amount: number): string {
    return formatHuf(amount, this.language.current());
  }
}

/** {{ day | fullDate }} → "2026. december 1., kedd", angolul "Tuesday 1 December 2026". */
@Pipe({ name: 'fullDate', pure: false })
export class FullDatePipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(date: Date): string {
    return formatFullDate(date, this.language.current());
  }
}
