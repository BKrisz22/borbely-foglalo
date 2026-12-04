import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { LANGUAGE_NAMES, Language } from './language';
import { LanguageService } from './language.service';

/** Nyelvváltó gomb a felső sávban: a másik nyelvre vált (HU ↔ EN). */
@Component({
  selector: 'app-language-switch',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <button
      mat-button
      type="button"
      class="language-switch"
      [attr.aria-label]="name()"
      [attr.lang]="other()"
      (click)="switch()"
    >
      <mat-icon>translate</mat-icon>
      {{ other().toUpperCase() }}
    </button>
  `,
})
export class LanguageSwitch {
  private readonly languages = inject(LanguageService);

  protected readonly other = computed<Language>(() =>
    this.languages.current() === 'hu' ? 'en' : 'hu',
  );
  protected readonly name = computed(() => LANGUAGE_NAMES[this.other()]);

  protected switch(): void {
    this.languages.use(this.other());
  }
}
