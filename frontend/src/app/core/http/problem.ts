import { HttpErrorResponse } from '@angular/common/http';
import { translate } from '@jsverse/transloco';

/**
 * Egy sikertelen kérés emberi nyelvű leírása. A backend hibái RFC 9457 ProblemDetail
 * formátumúak (GlobalExceptionHandler): title, detail, érvénytelen mezőknél errors: { mező: üzenet }.
 * A szerver szövegei már a kérés nyelvén jönnek (Accept-Language); a saját tartalék szövegek
 * az aktuális nyelven, a hiba pillanatában fordítódnak.
 */
export interface Problem {
  /** HTTP-státusz; 0 = nincs kapcsolat, -1 = nem HTTP-hiba. */
  status: number;
  title: string;
  /** A felhasználónak megjeleníthető üzenet. */
  message: string;
  /** Mezőnév → hibaüzenet (400 Érvénytelen adatok esetén). */
  fieldErrors: Record<string, string>;
}

export function toProblem(error: unknown): Problem {
  if (!(error instanceof HttpErrorResponse)) {
    return problem(-1, translate('errors.unexpectedTitle'), translate('errors.unexpected'));
  }
  if (error.status === 0) {
    return problem(0, translate('errors.noConnectionTitle'), translate('errors.noConnection'));
  }
  const body: unknown = error.error;
  const title = readString(body, 'title');
  const detail = readString(body, 'detail');
  // A fejlesztői proxy üres törzsű 5xx-et ad, ha a backend nem fut.
  if (error.status >= 500 && !title && !detail) {
    return problem(
      error.status,
      translate('errors.serverTitle'),
      translate('errors.noConnectionStatus', { status: error.status }),
    );
  }
  return {
    status: error.status,
    title: title ?? defaultTitle(error.status),
    message: detail ?? title ?? defaultMessage(error.status),
    fieldErrors: readFieldErrors(body),
  };
}

function problem(status: number, title: string, message: string): Problem {
  return { status, title, message, fieldErrors: {} };
}

function asRecord(body: unknown): Record<string, unknown> | null {
  return body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : null;
}

function readString(body: unknown, key: string): string | undefined {
  const value = asRecord(body)?.[key];
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

function readFieldErrors(body: unknown): Record<string, string> {
  const errors = asRecord(asRecord(body)?.['errors']);
  const result: Record<string, string> = {};
  if (errors) {
    for (const [field, message] of Object.entries(errors)) {
      if (typeof message === 'string') {
        result[field] = message;
      }
    }
  }
  return result;
}

function defaultTitle(status: number): string {
  if (status >= 500) {
    return translate('errors.serverTitle');
  }
  return translate(status === 409 ? 'errors.conflictTitle' : 'errors.errorTitle');
}

/** A státusz szerinti alapüzenet, ha a válasznak nincs törzse. */
const DEFAULT_MESSAGES: Readonly<Record<number, string>> = {
  400: 'errors.badRequest',
  401: 'errors.unauthorized',
  403: 'errors.forbidden',
  404: 'errors.notFound',
  409: 'errors.conflict',
};

function defaultMessage(status: number): string {
  if (status >= 500) {
    return translate('errors.server');
  }
  return translate(DEFAULT_MESSAGES[status] ?? 'errors.other');
}
