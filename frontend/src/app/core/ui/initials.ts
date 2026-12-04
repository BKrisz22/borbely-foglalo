/** A név első két tagjának kezdőbetűi az avatárhoz: „Kovács Péter” → „KP”. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}
