import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoPipe, translate } from '@jsverse/transloco';
import { filter, forkJoin, switchMap } from 'rxjs';

import { BarberDetails, ServiceOffering } from '../../core/api/api.models';
import { BarberApi } from '../../core/api/barber-api';
import { ServiceOfferingApi } from '../../core/api/service-offering-api';
import { toProblem } from '../../core/http/problem';
import { LanguageService } from '../../core/i18n/language.service';
import { localized } from '../../core/i18n/localized';
import { Translatable, msg } from '../../core/i18n/message';
import { leadTimeLabel } from '../../core/time/lead-time';
import { confirmAction } from '../../core/ui/confirm-dialog';
import { Notifier } from '../../core/ui/notifier';
import { StaffBarberContext } from '../staff/staff-barber';
import { openBarberDialog } from './barber-dialog';

/**
 * A tulajdonos borbélylistája: felvétel kezdőjelszóval, adatok és vállalt szolgáltatások
 * módosítása, kikapcsolás és visszakapcsolás. Törlés nincs, a korábbi foglalások megmaradnak.
 */
@Component({
  selector: 'app-barbers-page',
  imports: [
    TranslocoPipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  templateUrl: './barbers-page.html',
  styleUrl: './admin-page.scss',
})
export class BarbersPage {
  private readonly barberApi = inject(BarberApi);
  private readonly serviceApi = inject(ServiceOfferingApi);
  private readonly staffBarbers = inject(StaffBarberContext);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly language = inject(LanguageService);

  protected readonly leadTimeLabel = (minutes: number) =>
    leadTimeLabel(minutes, this.language.current());
  protected readonly barbers = signal<BarberDetails[] | null>(null);
  private readonly services = signal<ServiceOffering[]>([]);
  protected readonly error = signal<string | null>(null);
  /** A művelet alatt álló borbély azonosítója (a gombjai addig tiltottak). */
  protected readonly busy = signal<number | null>(null);

  constructor() {
    this.load();
  }

  protected serviceNames(barber: BarberDetails): string {
    const lang = this.language.current();
    return barber.services
      .map((service) => localized(service.name, service.nameEn, lang))
      .join(', ');
  }

  protected add(): void {
    openBarberDialog(this.dialog, { barber: null, services: this.services() }).subscribe(
      (saved) => {
        if (saved) {
          this.changed(msg('barbers.added', { name: saved.fullName }));
        }
      },
    );
  }

  protected edit(barber: BarberDetails): void {
    openBarberDialog(this.dialog, { barber, services: this.services() }).subscribe((saved) => {
      if (saved) {
        this.changed(msg('admin.saved', { name: saved.fullName }));
      }
    });
  }

  protected deactivate(barber: BarberDetails): void {
    confirmAction(this.dialog, {
      title: translate('barbers.deactivateTitle'),
      message: translate('barbers.deactivateConfirm', { name: barber.fullName }),
      confirmLabel: translate('barbers.deactivate'),
    })
      .pipe(
        filter((confirmed) => confirmed),
        switchMap(() => {
          this.busy.set(barber.id);
          return this.barberApi.deactivate(barber.id);
        }),
      )
      .subscribe({
        next: () => this.changed(msg('barbers.deactivated', { name: barber.fullName })),
        error: (error: unknown) => this.failed(error),
      });
  }

  protected reactivate(barber: BarberDetails): void {
    this.busy.set(barber.id);
    this.barberApi
      .update(barber.id, {
        fullName: barber.fullName,
        bio: barber.bio,
        minLeadMinutes: barber.minLeadMinutes,
        active: true,
      })
      .subscribe({
        next: () => this.changed(msg('admin.restored', { name: barber.fullName })),
        error: (error: unknown) => this.failed(error),
      });
  }

  private load(): void {
    forkJoin({ barbers: this.barberApi.listAll(), services: this.serviceApi.listAll() }).subscribe({
      next: ({ barbers, services }) => {
        this.error.set(null);
        this.services.set(services);
        this.barbers.set(barbers);
      },
      error: (error: unknown) => this.error.set(toProblem(error).message),
    });
  }

  /** Sikeres változtatás után: üzenet, újratöltés, és a naptár borbélyválasztója is frissül. */
  private changed(message: Translatable): void {
    this.busy.set(null);
    this.notifier.info(message);
    this.staffBarbers.invalidate();
    this.load();
  }

  private failed(error: unknown): void {
    this.busy.set(null);
    this.notifier.error(toProblem(error).message);
  }
}
