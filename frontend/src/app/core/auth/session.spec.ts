import { User } from '../api/api.models';
import { EXPIRY_MARGIN_MS, Session, expiresAtMs, isExpired } from './session';

const USER: User = {
  id: 7,
  email: 'vilma@example.com',
  fullName: 'Teszt Vilma',
  role: 'CUSTOMER',
  mustChangePassword: false,
  barberId: null,
};

function session(expiresAt: unknown): Session {
  return { token: 't', expiresAt: expiresAt as string, user: USER };
}

describe('session', () => {
  it('az ISO lejáratot ezredmásodpercre alakítja', () => {
    expect(expiresAtMs(session('2026-12-04T10:00:00Z'))).toBe(Date.parse('2026-12-04T10:00:00Z'));
  });

  it('az epoch-másodpercben érkező lejáratot is érti', () => {
    expect(expiresAtMs(session(1_800_000_000))).toBe(1_800_000_000_000);
  });

  it('a ráhagyáson belül már lejártnak veszi a tokent', () => {
    const soon = new Date(Date.now() + EXPIRY_MARGIN_MS / 2).toISOString();
    const later = new Date(Date.now() + 60 * 60_000).toISOString();

    expect(isExpired(session(soon))).toBe(true);
    expect(isExpired(session(later))).toBe(false);
  });

  it('az olvashatatlan lejáratot lejártnak veszi', () => {
    expect(isExpired(session('holnap'))).toBe(true);
    expect(isExpired(session(null))).toBe(true);
  });
});
