import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, InjectionToken, inject } from '@angular/core';

import { Session, isExpired } from './session';

/** Ahol a munkamenet a böngészőben megmarad; tesztben kicserélhető. */
export const AUTH_STORAGE = new InjectionToken<Storage>('AUTH_STORAGE', {
  providedIn: 'root',
  factory: () => localStorage,
});

export const SESSION_KEY = 'borbely.session';

/**
 * A munkamenet tárolása a böngészőben (alapból a localStorage-ban), így oldalfrissítés és új lap
 * után is megmarad. Ha a tároló tiltott vagy betelt, a munkamenet csak az adott lapban él.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly storage = inject(AUTH_STORAGE);
  private readonly view = inject(DOCUMENT).defaultView;
  private readonly destroyRef = inject(DestroyRef);

  /** A tárolt, érvényes munkamenet; a lejártat vagy hiányosat törli, a sérültet figyelmen kívül hagyja. */
  load(): Session | null {
    try {
      const raw = this.storage.getItem(SESSION_KEY);
      if (!raw) {
        return null;
      }
      const session = JSON.parse(raw) as Partial<Session> | null;
      if (!session?.token || !session.user || !session.expiresAt || isExpired(session as Session)) {
        this.storage.removeItem(SESSION_KEY);
        return null;
      }
      return session as Session;
    } catch {
      return null;
    }
  }

  save(session: Session): void {
    try {
      this.storage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      // Tiltott vagy betelt tároló: a munkamenet csak ebben a lapban él.
    }
  }

  remove(): void {
    try {
      this.storage.removeItem(SESSION_KEY);
    } catch {
      // Lásd save().
    }
  }

  /** Egy másik lapon történt be- vagy kilépés: ilyenkor lefut a {@code changed}. */
  onChange(changed: () => void): void {
    const listener = (event: StorageEvent) => {
      if (event.key === SESSION_KEY) {
        changed();
      }
    };
    this.view?.addEventListener('storage', listener);
    this.destroyRef.onDestroy(() => this.view?.removeEventListener('storage', listener));
  }
}
