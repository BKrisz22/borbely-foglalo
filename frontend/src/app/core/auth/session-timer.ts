import { DestroyRef, Injectable, inject } from '@angular/core';

import { EXPIRY_MARGIN_MS, Session, expiresAtMs } from './session';

/** A setTimeout legnagyobb késleltetése (kb. 24,8 nap). */
const MAX_TIMER_MS = 2_147_483_647;

/** Szól, amikor a token lejár (a ráhagyással korábban), hogy a felhasználót ki lehessen léptetni. */
@Injectable({ providedIn: 'root' })
export class SessionTimer {
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancel());
  }

  /** Újraindítja az időzítőt az adott munkamenetre; munkamenet nélkül csak leállítja. */
  schedule(session: Session | null, expired: () => void): void {
    this.cancel();
    if (!session) {
      return;
    }
    const delay = expiresAtMs(session) - EXPIRY_MARGIN_MS - Date.now();
    this.timer = setTimeout(expired, Math.min(Math.max(delay, 0), MAX_TIMER_MS));
  }

  cancel(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }
}
