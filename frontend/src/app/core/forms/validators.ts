import { ValidatorFn } from '@angular/forms';

import { Message, Translatable, msg } from '../i18n/message';

/**
 * A jelszószabályok a backend StrongPasswordValidator-ával egyeznek, hogy a hiba már
 * beküldés előtt látszódjon. A végső ellenőrzés a szerveren történik.
 */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;
/** A BCrypt csak az első 72 bájtot veszi figyelembe. */
export const PASSWORD_MAX_BYTES = 72;

export const PASSWORD_HINT = msg('password.hint', { min: PASSWORD_MIN_LENGTH });

/** A jelszó hibája fordítási kulcsként (a backend üzenetkulcsaival egyezik), vagy null, ha megfelel. */
export function passwordProblem(value: string | null | undefined): Translatable | null {
  if (!value || value.trim() === '') {
    return msg('password.required');
  }
  if (value.length < PASSWORD_MIN_LENGTH) {
    return msg('password.tooShort', { min: PASSWORD_MIN_LENGTH });
  }
  if (
    value.length > PASSWORD_MAX_LENGTH ||
    new TextEncoder().encode(value).length > PASSWORD_MAX_BYTES
  ) {
    return msg('password.tooLong', { max: PASSWORD_MAX_LENGTH });
  }
  if (!/\p{L}/u.test(value) || !/\p{Nd}/u.test(value)) {
    return msg('password.needsLetterAndDigit');
  }
  return null;
}

/** Erős jelszó; hiba esetén { password: <üzenet> }. */
export const strongPassword: ValidatorFn = (control) => {
  const problem = passwordProblem(control.value as string | null);
  return problem ? { password: problem } : null;
};

/**
 * Egyezzen a szülőcsoport megadott mezőjével (jelszó megerősítése). A másik mező
 * változásakor ezt a mezőt újra kell validálni (updateValueAndValidity).
 */
export function sameAs(field: string, message: Message): ValidatorFn {
  return (control) => {
    const other = control.parent?.get(field);
    if (!other || control.value === other.value) {
      return null;
    }
    return { sameAs: message };
  };
}
