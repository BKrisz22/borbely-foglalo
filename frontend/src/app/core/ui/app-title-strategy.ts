import { Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';

/**
 * A böngészőfül címe: „Oldal · Borbély időpontfoglaló”. Az útvonal title mezője fordítási kulcs
 * (például titles.home); nyelvváltáskor a cím is az új nyelven jelenik meg.
 */
@Injectable({ providedIn: 'root' })
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly transloco = inject(TranslocoService);
  private lastSnapshot: RouterStateSnapshot | null = null;

  constructor() {
    super();
    this.transloco.langChanges$.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.lastSnapshot) {
        this.updateTitle(this.lastSnapshot);
      }
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.lastSnapshot = snapshot;
    const page = this.buildTitle(snapshot);
    const app = this.transloco.translate('app.name');
    this.title.setTitle(page ? `${this.transloco.translate(page)} · ${app}` : app);
  }
}
