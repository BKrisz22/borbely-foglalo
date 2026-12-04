import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoService } from '@jsverse/transloco';

import { Message } from '../i18n/message';

/** Rövid visszajelzések a képernyő alján (Material snackbar), az aktuális nyelven. */
@Injectable({ providedIn: 'root' })
export class Notifier {
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  info(message: Message): void {
    this.snackBar.open(this.text(message), 'OK', { duration: 4000 });
  }

  error(message: Message): void {
    this.snackBar.open(this.text(message), 'OK', { duration: 8000, panelClass: 'snack-error' });
  }

  private text(message: Message): string {
    return typeof message === 'string'
      ? message
      : this.transloco.translate(message.key, message.params);
  }
}
