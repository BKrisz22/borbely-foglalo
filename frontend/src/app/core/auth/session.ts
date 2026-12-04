import { User } from '../api/api.models';

/** A bejelentkezés adatai: a token, a lejárata és a felhasználó. */
export interface Session {
  token: string;
  expiresAt: string;
  user: User;
}

/** A lejárat előtt ennyivel már lejártnak tekintjük a tokent (óraeltérés, hálózati késés). */
export const EXPIRY_MARGIN_MS = 30_000;

/** A lejárat ideje ezredmásodpercben; NaN, ha nem olvasható. */
export function expiresAtMs(session: Session): number {
  const value: unknown = session.expiresAt;
  if (typeof value === 'number') {
    // Ha a szerver epoch-másodpercként küldené.
    return value * 1000;
  }
  return typeof value === 'string' ? Date.parse(value) : Number.NaN;
}

/** Lejárt-e a token (a ráhagyással együtt); az olvashatatlan lejáratot lejártnak veszi. */
export function isExpired(session: Session): boolean {
  const expiresAt = expiresAtMs(session);
  return Number.isNaN(expiresAt) || expiresAt - EXPIRY_MARGIN_MS <= Date.now();
}
