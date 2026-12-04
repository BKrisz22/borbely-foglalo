package hu.szakdolgozat.borbely.user;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.Locale;

/**
 * Az alkalmazás felhasználója: vendég, borbély vagy tulajdonos. Az e-mail-címet mindig
 * kisbetűsen tárolja, így az egyediség kis- és nagybetűtől független.
 */
@Entity
@Table(name = "app_user")
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "email_notifications", nullable = false)
    private boolean emailNotifications = true;

    /**
     * Igaz, ha a felhasználónak a következő belépés után le kell cserélnie a jelszavát
     * (például a tulajdonostól kapott kezdőjelszót).
     */
    @Column(name = "must_change_password", nullable = false)
    private boolean mustChangePassword;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected AppUser() {
    }

    public AppUser(String email, String passwordHash, String fullName, Role role, Instant createdAt) {
        this.email = normalizeEmail(email);
        this.passwordHash = passwordHash;
        this.fullName = fullName;
        this.role = role;
        this.createdAt = createdAt;
    }

    /**
     * Az e-mail-címet kisbetűsre alakítja és levágja a szélső szóközöket,
     * hogy az egyediség kis- és nagybetűtől független legyen.
     */
    public static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    /** Új jelszó (már hash-elve). Ezzel a kötelező jelszócsere is teljesül. */
    public void changePassword(String newPasswordHash) {
        this.passwordHash = newPasswordHash;
        this.mustChangePassword = false;
    }

    /** A következő belépés után jelszót kell cserélnie, például a tulajdonostól kapott kezdőjelszó miatt. */
    public void requirePasswordChange() {
        this.mustChangePassword = true;
    }

    public void rename(String fullName) {
        this.fullName = fullName;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getFullName() {
        return fullName;
    }

    public Role getRole() {
        return role;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public boolean isEmailNotifications() {
        return emailNotifications;
    }

    public boolean mustChangePassword() {
        return mustChangePassword;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
