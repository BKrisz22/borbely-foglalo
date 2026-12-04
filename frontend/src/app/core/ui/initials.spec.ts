import { initials } from './initials';

describe('initials', () => {
  it('a név első két tagjának kezdőbetűi', () => {
    expect(initials('Kovács Péter')).toBe('KP');
    expect(initials('Nagy Anna Mária')).toBe('NA');
  });

  it('a fölösleges szóközöket és a kisbetűt is kezeli', () => {
    expect(initials('  ádám   éva ')).toBe('ÁÉ');
    expect(initials('Zoltán')).toBe('Z');
  });
});
