import { shopDate, shopOffset, shopTime } from './shop-time';

describe('shop-time', () => {
  it('télen UTC+1 szerint írja ki az időt', () => {
    expect(shopTime('2026-11-26T09:00:00Z')).toBe('10:00');
  });

  it('nyáron UTC+2 szerint írja ki az időt', () => {
    expect(shopTime('2027-07-01T08:30:00Z')).toBe('10:30');
  });

  it('a napot is az üzlet ideje szerint adja (UTC szerint még előző nap)', () => {
    const date = shopDate('2026-11-25T23:30:00Z', 'hu');
    expect(date).toContain('november 26.');
    expect(date).toContain('csütörtök');
  });

  it('angolul angol napnévvel és hónappal', () => {
    const date = shopDate('2026-11-25T23:30:00Z', 'en');
    expect(date).toContain('26 November 2026');
    expect(date).toContain('Thursday');
  });

  it('shopOffset télen +01:00, nyáron +02:00', () => {
    expect(shopOffset('2026-11-24', '09:00')).toBe('+01:00');
    expect(shopOffset('2027-07-01', '09:00')).toBe('+02:00');
  });
});
