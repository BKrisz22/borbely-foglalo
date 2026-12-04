import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { TranslocoCurrencyPipe } from '@jsverse/transloco-locale';
import { forkJoin } from 'rxjs';

import { BarberPublic, ServiceOffering } from '../../core/api/api.models';
import { CatalogApi } from '../../core/api/catalog-api';
import { AuthService } from '../../core/auth/auth.service';
import { toProblem } from '../../core/http/problem';
import { LocalizedPipe } from '../../core/i18n/localized.pipe';
import { initials } from '../../core/ui/initials';

/** Nyilvános kezdőlap: a kínálat (szolgáltatások, borbélyok) és a foglalás indítása. */
@Component({
  selector: 'app-home-page',
  imports: [
    RouterLink,
    TranslocoPipe,
    TranslocoCurrencyPipe,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatProgressSpinnerModule,
    LocalizedPipe,
  ],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  private readonly auth = inject(AuthService);

  protected readonly services = signal<ServiceOffering[] | null>(null);
  protected readonly barbers = signal<BarberPublic[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly isStaff = computed(() => {
    const role = this.auth.role();
    return role === 'BARBER' || role === 'OWNER';
  });
  protected readonly isLoggedIn = this.auth.isLoggedIn;
  protected readonly initials = initials;

  constructor() {
    const catalog = inject(CatalogApi);
    forkJoin([catalog.services(), catalog.barbers()])
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ([services, barbers]) => {
          this.services.set(services);
          this.barbers.set(barbers);
        },
        error: (error: unknown) => this.error.set(toProblem(error).message),
      });
  }

  protected homeUrl(): string {
    return this.auth.homeUrl();
  }
}
