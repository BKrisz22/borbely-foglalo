import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-not-found-page',
  imports: [MatButtonModule, RouterLink, TranslocoPipe],
  template: `
    <div class="page">
      <h1 class="page-title">{{ 'notFound.title' | transloco }}</h1>
      <p class="page-lead">{{ 'notFound.lead' | transloco }}</p>
      <a matButton="filled" routerLink="/">{{ 'notFound.back' | transloco }}</a>
    </div>
  `,
})
export class NotFoundPage {}
