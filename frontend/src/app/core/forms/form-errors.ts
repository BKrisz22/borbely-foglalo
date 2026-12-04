import { AbstractControl } from '@angular/forms';
import { translate } from '@jsverse/transloco';

import { Message, isTranslatable } from '../i18n/message';

/**
 * Egy mező első hibájának szövege az aktuális nyelven. Ha a hibakulcshoz van saját üzenet, azt
 * adja vissza; ha a hiba értéke üzenet (saját validátorok, szerver), azt; különben egy általános
 * üzenetet. A sablon minden változásérzékeléskor újra meghívja, így nyelvváltáskor is friss.
 */
export function errorMessage(
  control: AbstractControl,
  messages: Readonly<Record<string, Message>> = {},
): string {
  const errors = control.errors;
  if (!errors) {
    return '';
  }
  for (const key of Object.keys(errors)) {
    const custom = messages[key];
    if (custom) {
      return text(custom);
    }
    const value: unknown = errors[key];
    if (typeof value === 'string' || isTranslatable(value)) {
      return text(value);
    }
  }
  return translate('form.invalidValue');
}

function text(message: Message): string {
  return typeof message === 'string' ? message : translate(message.key, message.params);
}

/**
 * A szerver mezőhibáit (ProblemDetail errors) a megfelelő űrlapmezőkre teszi { server: üzenet }
 * alakban. A mező következő módosításakor a hiba magától eltűnik, mert a validátorok újrafutnak.
 *
 * @returns azok az üzenetek, amelyekhez nincs ilyen nevű mező
 */
export function applyFieldErrors(form: AbstractControl, errors: Record<string, string>): string[] {
  const unmatched: string[] = [];
  for (const [field, message] of Object.entries(errors)) {
    const control = form.get(field);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), server: message });
      control.markAsTouched();
    } else {
      unmatched.push(message);
    }
  }
  return unmatched;
}
