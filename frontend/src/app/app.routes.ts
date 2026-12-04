import { CanActivateFn, Route, Routes } from '@angular/router';

import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guards';
import { Shell } from './layout/shell';

/**
 * Egy még el nem készült oldal: a helyén leírás áll arról, mit fog tudni. A bemutatón így
 * a menü már a végleges szerkezetet mutatja. Az extra = true a bemutató utáni bővítéseket jelöli.
 * A title és a plans fordítási kulcsok.
 */
function comingSoon(
  path: string,
  title: string,
  icon: string,
  plans: string[],
  canActivate: CanActivateFn[] = [],
  extra = false,
): Route {
  return {
    path,
    title,
    canActivate,
    data: { heading: title, icon, plans, extra },
    loadComponent: () =>
      import('./features/coming-soon/coming-soon-page').then((m) => m.ComingSoonPage),
  };
}

export const routes: Routes = [
  {
    path: '',
    component: Shell,
    children: [
      {
        path: '',
        title: 'titles.home',
        loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
      },
      {
        path: 'belepes',
        title: 'titles.login',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/login-page').then((m) => m.LoginPage),
      },
      {
        path: 'regisztracio',
        title: 'titles.register',
        canActivate: [guestGuard],
        loadComponent: () => import('./features/auth/register-page').then((m) => m.RegisterPage),
      },
      {
        path: 'jelszo',
        title: 'titles.changePassword',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/auth/change-password-page').then((m) => m.ChangePasswordPage),
      },
      {
        // Belépés nélkül is végigjárható; a foglaláshoz a tölcsér végén kell belépni.
        path: 'foglalas',
        title: 'titles.booking',
        loadComponent: () => import('./features/booking/booking-page').then((m) => m.BookingPage),
      },
      {
        path: 'foglalasaim',
        title: 'titles.myBookings',
        canActivate: [roleGuard('CUSTOMER')],
        loadComponent: () =>
          import('./features/my-bookings/my-bookings-page').then((m) => m.MyBookingsPage),
      },
      {
        path: 'naptar',
        title: 'titles.calendar',
        canActivate: [roleGuard('BARBER', 'OWNER')],
        loadComponent: () => import('./features/staff/calendar-page').then((m) => m.CalendarPage),
      },
      {
        path: 'beosztas',
        title: 'titles.schedule',
        canActivate: [roleGuard('BARBER', 'OWNER')],
        loadComponent: () => import('./features/staff/schedule-page').then((m) => m.SchedulePage),
      },
      {
        path: 'profil',
        title: 'titles.profile',
        canActivate: [roleGuard('BARBER')],
        loadComponent: () => import('./features/profile/profile-page').then((m) => m.ProfilePage),
      },
      {
        path: 'szolgaltatasok',
        title: 'titles.services',
        canActivate: [roleGuard('OWNER')],
        loadComponent: () => import('./features/admin/services-page').then((m) => m.ServicesPage),
      },
      {
        path: 'borbelyok',
        title: 'titles.barbers',
        canActivate: [roleGuard('OWNER')],
        loadComponent: () => import('./features/admin/barbers-page').then((m) => m.BarbersPage),
      },
      comingSoon(
        'penzugyek',
        'titles.finance',
        'payments',
        ['finance.planRevenue', 'finance.planUtilization', 'finance.planInvoices'],
        [roleGuard('OWNER')],
        true,
      ),
      {
        path: '**',
        title: 'titles.notFound',
        loadComponent: () =>
          import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
