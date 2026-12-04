import { localized } from './localized';

describe('localized', () => {
  it('magyarul a magyar szöveg', () => {
    expect(localized('Hajvágás', 'Haircut', 'hu')).toBe('Hajvágás');
  });

  it('angolul az angol szöveg', () => {
    expect(localized('Hajvágás', 'Haircut', 'en')).toBe('Haircut');
  });

  it('ha az angol hiányzik vagy üres, a magyar látszik', () => {
    expect(localized('Mosás, vágás.', null, 'en')).toBe('Mosás, vágás.');
    expect(localized('Mosás, vágás.', '  ', 'en')).toBe('Mosás, vágás.');
  });

  it('ha egyik sincs, null', () => {
    expect(localized(null, null, 'en')).toBeNull();
  });
});
