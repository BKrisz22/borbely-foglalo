import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';

import { translocoTesting } from '../i18n/transloco-testing';
import { leadTimeLabel, leadTimeOptions } from './lead-time';

describe('leadTimeLabel', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [translocoTesting()] });
    TestBed.inject(TranslocoService);
  });

  it('percben, órában és napban is olvasható', () => {
    expect(leadTimeLabel(0, 'hu')).toBe('Nincs határidő');
    expect(leadTimeLabel(30, 'hu')).toBe('30 perc');
    expect(leadTimeLabel(60, 'hu')).toBe('1 óra');
    expect(leadTimeLabel(90, 'hu')).toBe('1 óra 30 perc');
    expect(leadTimeLabel(720, 'hu')).toBe('12 óra');
    expect(leadTimeLabel(1440, 'hu')).toBe('1 nap');
  });

  it('angolul rövidítve', () => {
    expect(leadTimeLabel(0, 'en')).toBe('No limit');
    expect(leadTimeLabel(90, 'en')).toBe('1 h 30 min');
    expect(leadTimeLabel(1440, 'en')).toBe('1 d');
  });
});

describe('leadTimeOptions', () => {
  it('a mentett, de nem szokásos értéket is felkínálja, sorrendben', () => {
    const options = leadTimeOptions(45);
    expect(options).toContain(45);
    expect(options.indexOf(45)).toBe(options.indexOf(30) + 1);
  });

  it('a szokásos értéket nem duplázza', () => {
    expect(leadTimeOptions(60).filter((value) => value === 60)).toHaveLength(1);
  });
});
