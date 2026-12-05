import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, InjectionToken, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter, switchMap } from 'rxjs';

import { msg } from '../i18n/message';
import { Notifier } from '../ui/notifier';

/** Az oldal újratöltése; külön token, hogy a teszt kicserélhesse. */
export const PAGE_RELOAD = new InjectionToken<() => void>('PAGE_RELOAD', {
  providedIn: 'root',
  factory: () => {
    const document = inject(DOCUMENT);
    return () => document.location.reload();
  },
});

/**
 * A telepített alkalmazás frissítése. A service worker a háttérben letölti az új változatot;
 * ha kész, egy üzenet felajánlja az újratöltést, hogy ne a régi kód fusson tovább.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdate {
  private readonly updates = inject(SwUpdate);
  private readonly notifier = inject(Notifier);
  private readonly reload = inject(PAGE_RELOAD);
  private readonly destroyRef = inject(DestroyRef);

  /** Induláskor hívódik; fejlesztés közben (ng serve) nincs service worker, ilyenkor nem csinál semmit. */
  watch(): void {
    if (!this.updates.isEnabled) {
      return;
    }
    this.updates.versionUpdates
      .pipe(
        filter((event): event is VersionReadyEvent => event.type === 'VERSION_READY'),
        switchMap(() => this.notifier.ask(msg('pwa.updateReady'), msg('pwa.reload'))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.reload());
    // Ha a gyorsítótárban lévő változat már nem tölthető be, csak az újratöltés segít.
    this.updates.unrecoverable
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.reload());
  }
}
