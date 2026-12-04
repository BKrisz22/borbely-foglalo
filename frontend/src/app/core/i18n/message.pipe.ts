import { Pipe, PipeTransform, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

import { Message } from './message';

/**
 * Egy {@link Message} megjelenítése: a szöveget változatlanul adja, a fordítási kulcsot az
 * aktuális nyelven fordítja le. Nem tiszta pipe, így nyelvváltáskor az új nyelven jelenik meg.
 */
@Pipe({ name: 'message', pure: false })
export class MessagePipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);

  transform(message: Message | null | undefined): string {
    if (message === null || message === undefined) {
      return '';
    }
    return typeof message === 'string'
      ? message
      : this.transloco.translate(message.key, message.params);
  }
}
