package hu.szakdolgozat.borbely.user;

import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * A felhasználók elérése a felhasználói modulon kívülről (borbély, foglalás).
 * A felhasználói modul (user, auth, customer, security) közvetlenül az {@link AppUserRepository}-t használja.
 */
@Service
public class UserService {

    private final AppUserRepository users;

    public UserService(AppUserRepository users) {
        this.users = users;
    }

    public boolean existsByEmail(String email) {
        return users.existsByEmail(email);
    }

    public AppUser save(AppUser user) {
        return users.save(user);
    }

    /** Sorzárral tölti be a felhasználót ({@code SELECT … FOR UPDATE}); a zár a hívó tranzakciójának végéig tart. */
    public Optional<AppUser> findWithLockById(Long id) {
        return users.findWithLockById(id);
    }
}
