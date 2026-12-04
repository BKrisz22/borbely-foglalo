import { formatFullDate, formatHuf } from './format';

describe('formatHuf', () => {
  it('magyarul forintjellel, fillér nélkül', () => {
    expect(formatHuf(6500, 'hu')).toMatch(/^6\s?500\sFt$/);
  });

  it('angolul a pénznem kódjával és ezres tagolással', () => {
    expect(formatHuf(6500, 'en')).toMatch(/^HUF\s6,500$/);
  });
});

describe('formatFullDate', () => {
  const day = new Date(2026, 11, 1);

  it('magyarul évvel kezdve, a hét napjával a végén', () => {
    expect(formatFullDate(day, 'hu')).toBe('2026. december 1., kedd');
  });

  it('angolul a hét napjával kezdve', () => {
    const text = formatFullDate(day, 'en');
    expect(text).toContain('Tuesday');
    expect(text).toContain('1 December 2026');
  });
});
