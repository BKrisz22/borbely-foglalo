import { Role } from '../core/api/api.models';

export interface NavItem {
  /** Fordítási kulcs (nav.*). */
  label: string;
  icon: string;
  path: string;
  /** Csak pontos egyezésnél legyen kiemelve (a kezdőlapnál kell, mert minden útvonal '/'-rel kezdődik). */
  exact?: boolean;
  /** A bemutató utáni bővítések része; a menüben „hamarosan” jelölést kap. */
  soon?: boolean;
}

/** A szerepkör nevének fordítási kulcsa (roles.*). */
export function roleLabel(role: Role): string {
  return `roles.${role}`;
}

const HOME: NavItem = { label: 'nav.home', icon: 'home', path: '/', exact: true };
const BOOKING: NavItem = { label: 'nav.booking', icon: 'event_available', path: '/foglalas' };
const CALENDAR: NavItem = { label: 'nav.calendar', icon: 'calendar_month', path: '/naptar' };
const SCHEDULE: NavItem = { label: 'nav.schedule', icon: 'schedule', path: '/beosztas' };
/** A személyzetnek ugyanaz a tölcsér, vendég nevében (telefonos foglalás). */
const STAFF_BOOKING: NavItem = {
  label: 'nav.staffBooking',
  icon: 'add_circle',
  path: '/foglalas',
};

/** A menü pontjai szerepkör szerint; null = nincs belépve. */
export function navItemsFor(role: Role | null): NavItem[] {
  switch (role) {
    case 'CUSTOMER':
      return [HOME, BOOKING, { label: 'nav.myBookings', icon: 'event_note', path: '/foglalasaim' }];
    case 'BARBER':
      return [
        HOME,
        CALENDAR,
        STAFF_BOOKING,
        SCHEDULE,
        { label: 'nav.profile', icon: 'badge', path: '/profil' },
      ];
    case 'OWNER':
      return [
        HOME,
        CALENDAR,
        STAFF_BOOKING,
        SCHEDULE,
        { label: 'nav.services', icon: 'content_cut', path: '/szolgaltatasok' },
        { label: 'nav.barbers', icon: 'groups', path: '/borbelyok' },
        { label: 'nav.finance', icon: 'payments', path: '/penzugyek', soon: true },
      ];
    default:
      return [HOME, BOOKING];
  }
}
