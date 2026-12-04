/** Fordítási kulcs a behelyettesítendő értékekkel, például `{ key: 'password.tooShort', params: { min: 8 } }`. */
export interface Translatable {
  readonly key: string;
  readonly params?: Readonly<Record<string, unknown>>;
}

/**
 * Megjeleníthető üzenet: a szerver már lefordított szövege (a kérés nyelvén), vagy egy
 * fordítási kulcs, amelyet a felület a megjelenítéskor, az aktuális nyelven fordít le.
 */
export type Message = string | Translatable;

/** Fordítási kulcs rövid alakban: `msg('account.loggedOut')`. */
export function msg(key: string, params?: Readonly<Record<string, unknown>>): Translatable {
  return params ? { key, params } : { key };
}

export function isTranslatable(value: unknown): value is Translatable {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as { key?: unknown }).key === 'string'
  );
}
