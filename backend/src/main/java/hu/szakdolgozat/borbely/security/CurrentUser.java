package hu.szakdolgozat.borbely.security;

import hu.szakdolgozat.borbely.user.Role;

/**
 * A bejelentkezett felhasználó, ahogy a service-ek látják: azonosító és szerepkör, Spring Security nélkül.
 * A controller paramétereként a {@link CurrentUserArgumentResolver} tölti ki; bejelentkezés nélkül {@link #ANONYMOUS}.
 */
public record CurrentUser(Long id, Role role) {

    /** Bejelentkezés nélküli kérés: nincs azonosító és szerepkör. */
    public static final CurrentUser ANONYMOUS = new CurrentUser(null, null);

    public boolean isOwner() {
        return role == Role.OWNER;
    }

    public boolean hasRole(Role expected) {
        return role == expected;
    }
}
