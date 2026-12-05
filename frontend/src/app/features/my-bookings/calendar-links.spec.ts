import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';

import { Booking } from '../../core/api/api.models';
import { translocoTesting } from '../../core/i18n/transloco-testing';
import { googleCalendarUrl } from './calendar-links';

describe('googleCalendarUrl', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [translocoTesting()] });
    TestBed.inject(TranslocoService);
  });

  const booking = {
    id: 7,
    barberId: 1,
    barberName: 'Kovács Péter',
    customerId: 3,
    customerName: 'Vendég Vilma',
    serviceId: 1,
    serviceName: 'Hajvágás',
    serviceNameEn: 'Haircut',
    startAt: '2026-12-07T08:00:00Z',
    endAt: '2026-12-07T08:30:00Z',
    priceHuf: 6500,
    status: 'BOOKED',
    cancelledAt: null,
  } as Booking;

  it('kitöltött új eseményt nyit a Google Naptárban, UTC-időkkel', () => {
    const url = new URL(googleCalendarUrl(booking, 'hu'));

    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render');
    expect(url.searchParams.get('action')).toBe('TEMPLATE');
    expect(url.searchParams.get('text')).toBe('Hajvágás – Kovács Péter');
    expect(url.searchParams.get('dates')).toBe('20261207T080000Z/20261207T083000Z');
    expect(url.searchParams.get('details')).toContain('24 órával');
  });

  it('angolul angol szolgáltatásnévvel és leírással', () => {
    const url = new URL(googleCalendarUrl(booking, 'en'));

    expect(url.searchParams.get('text')).toBe('Haircut – Kovács Péter');
    expect(url.searchParams.get('details')).toContain('24 hours');
  });
});
