import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';

import {
  AuthResponse,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  Role,
  User,
} from '../api/api.models';
import { AuthApi } from '../api/auth-api';
import { msg } from '../i18n/message';
import { Notifier } from '../ui/notifier';
import { isSafeReturnUrl } from './return-url';
import { Session, isExpired } from './session';
import { SessionStore } from './session-store';
import { SessionTimer } from './session-timer';

/**
 * A bejelentkezett felhasználó állapota. A backend állapotmentes: belépéskor 1 órás JWT-t ad,
 * frissítőtoken nincs. A munkamenetet a {@link SessionStore} őrzi a böngészőben, a lejáratot a
 * {@link SessionTimer} figyeli; a lejáratkor (vagy ha a szerver 401-gyel utasít el egy tokenes
 * kérést) a munkamenet megszűnik, és a felhasználó a belépőoldalra kerül.
 *
 * Az állapot signalokban van, így a felület (zóna nélküli változásérzékelés mellett is)
 * magától frissül belépéskor és kilépéskor.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly store = inject(SessionStore);
  private readonly timer = inject(SessionTimer);
  private readonly notifier = inject(Notifier);

  private readonly session = signal<Session | null>(this.store.load());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly role = computed<Role | null>(() => this.user()?.role ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);

  constructor() {
    this.scheduleExpiry();
    // Egy másik lapon történt be- vagy kilépés.
    this.store.onChange(() => this.reloadFromStorage());
  }

  /** Az érvényes token, vagy null, ha nincs belépve (vagy a token lejárt). */
  token(): string | null {
    const session = this.session();
    return session && !isExpired(session) ? session.token : null;
  }

  login(request: LoginRequest): Observable<User> {
    return this.api.login(request).pipe(map((response) => this.start(response)));
  }

  /** A regisztráció rögtön be is léptet (a backend tokent ad vissza). */
  register(request: RegisterRequest): Observable<User> {
    return this.api.register(request).pipe(map((response) => this.start(response)));
  }

  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.api
      .changePassword(request)
      .pipe(tap(() => this.patchUser({ mustChangePassword: false })));
  }

  /**
   * Induláskor frissíti a tárolt felhasználói adatokat a szerverről (név, szerepkör,
   * borbély-azonosító). Nem várakoztat: ha a token már érvénytelen, az interceptor léptet ki.
   */
  syncUser(): void {
    if (!this.token()) {
      return;
    }
    this.api.me().subscribe({
      next: (user) => this.patchUser(user),
      error: () => {
        // A 401-et az interceptor kezeli; más hibánál marad a tárolt adat.
      },
    });
  }

  logout(): void {
    this.clear();
    this.notifier.info(msg('account.loggedOut'));
    void this.router.navigateByUrl('/');
  }

  /** A token lejárt vagy a szerver nem fogadja el: kiléptetés, majd vissza a belépéshez. */
  sessionExpired(): void {
    if (!this.session()) {
      return;
    }
    this.clear();
    this.notifier.error(msg('account.sessionExpired'));
    const current = this.router.url;
    void this.router.navigate(['/belepes'], {
      queryParams: isSafeReturnUrl(current) ? { returnUrl: current } : {},
    });
  }

  /** A szerepkör kezdőoldala: a vendégé a foglalásai, a személyzeté a naptár. */
  homeUrl(): string {
    switch (this.role()) {
      case 'CUSTOMER':
        return '/foglalasaim';
      case 'BARBER':
      case 'OWNER':
        return '/naptar';
      default:
        return '/';
    }
  }

  private start(response: AuthResponse): User {
    this.persist({ token: response.token, expiresAt: response.expiresAt, user: response.user });
    return response.user;
  }

  private patchUser(changes: Partial<User>): void {
    const session = this.session();
    if (session) {
      this.persist({ ...session, user: { ...session.user, ...changes } });
    }
  }

  private persist(session: Session): void {
    this.session.set(session);
    this.store.save(session);
    this.scheduleExpiry();
  }

  private clear(): void {
    this.session.set(null);
    this.store.remove();
    this.scheduleExpiry();
  }

  private reloadFromStorage(): void {
    const previous = this.user();
    this.session.set(this.store.load());
    this.scheduleExpiry();
    const current = this.user();
    if (previous && !current) {
      void this.router.navigateByUrl('/');
    } else if (current && current.id !== previous?.id) {
      void this.router.navigateByUrl(this.homeUrl());
    }
  }

  private scheduleExpiry(): void {
    this.timer.schedule(this.session(), () => this.sessionExpired());
  }
}
