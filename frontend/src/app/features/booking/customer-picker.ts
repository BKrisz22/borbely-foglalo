import { Component, OnInit, inject, model, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { TranslocoPipe } from '@jsverse/transloco';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';

import { Customer } from '../../core/api/api.models';
import { CustomerApi } from '../../core/api/customer-api';

/** Ennyi karaktertől keres (a backend is ennyit kér). */
const MIN_QUERY_LENGTH = 2;

/**
 * Vendégkereső a személyzetnek (telefonos foglaláshoz): gépelés közben 300 ms szünet után keres,
 * legalább {@link MIN_QUERY_LENGTH} karakterrel. A kiválasztott vendég a `customer` modellbe
 * kerül; újragépeléskor a választás törlődik.
 */
@Component({
  selector: 'app-customer-picker',
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    TranslocoPipe,
  ],
  template: `
    <mat-form-field class="customer-field">
      <mat-label>{{ 'booking.customer' | transloco }}</mat-label>
      <input
        matInput
        [formControl]="query"
        [matAutocomplete]="customerList"
        [placeholder]="'booking.customerPlaceholder' | transloco"
      />
      <mat-icon matSuffix>search</mat-icon>
      <mat-autocomplete
        #customerList="matAutocomplete"
        [displayWith]="label"
        (optionSelected)="select($event)"
      >
        @for (item of results(); track item.id) {
          <mat-option [value]="item">{{ item.fullName }} · {{ item.email }}</mat-option>
        }
      </mat-autocomplete>
      <mat-hint>{{ 'booking.customerHint' | transloco: { min: minQueryLength } }}</mat-hint>
    </mat-form-field>
  `,
  styles: `
    :host {
      display: contents;
    }

    .customer-field {
      width: 100%;
      max-width: 480px;
    }
  `,
})
export class CustomerPicker implements OnInit {
  private readonly customers = inject(CustomerApi);

  /** A kiválasztott vendég (kétirányú kötés). */
  readonly customer = model<Customer | null>(null);

  protected readonly minQueryLength = MIN_QUERY_LENGTH;
  protected readonly query = new FormControl<string | Customer>('', { nonNullable: true });
  protected readonly results = signal<Customer[]>([]);
  protected readonly label = (value: Customer | string | null): string =>
    typeof value === 'string' ? value : value ? `${value.fullName} (${value.email})` : '';

  constructor() {
    this.query.valueChanges
      .pipe(
        map((value) => (typeof value === 'string' ? value.trim() : null)),
        tap((query) => {
          if (query !== null) {
            this.customer.set(null);
          }
        }),
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((query) =>
          query && query.length >= MIN_QUERY_LENGTH
            ? this.customers.search(query).pipe(catchError(() => of<Customer[]>([])))
            : of<Customer[]>([]),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((results) => this.results.set(results));
  }

  ngOnInit(): void {
    // Ha a lépésre visszatérve újra megjelenik, a korábban kiválasztott vendég látszódjon.
    const current = this.customer();
    if (current) {
      this.query.setValue(current, { emitEvent: false });
    }
  }

  protected select(event: MatAutocompleteSelectedEvent): void {
    this.customer.set(event.option.value as Customer);
  }
}
