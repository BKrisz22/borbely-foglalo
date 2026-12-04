package hu.szakdolgozat.borbely.barber;

import hu.szakdolgozat.borbely.serviceoffering.ServiceOffering;
import hu.szakdolgozat.borbely.user.AppUser;
import jakarta.persistence.*;

import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

/**
 * Borbély: egy {@code BARBER} szerepkörű felhasználóhoz tartozó szakmai profil
 * (bemutatkozás, aktív-e, minimális foglalási előidő) és az általa nyújtott szolgáltatások.
 */
@Entity
@Table(name = "barber")
public class Barber {

    /** A foglalási előidő, ha a tulajdonos nem ad meg mást. */
    public static final int DEFAULT_MIN_LEAD_MINUTES = 60;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private AppUser user;

    @Column(length = 500)
    private String bio;

    @Column(nullable = false)
    private boolean active = true;

    /** Legalább ennyi perccel előre lehet időpontot foglalni ehhez a borbélyhoz. */
    @Column(name = "min_lead_minutes", nullable = false)
    private int minLeadMinutes = DEFAULT_MIN_LEAD_MINUTES;

    @ManyToMany
    @JoinTable(
            name = "barber_service",
            joinColumns = @JoinColumn(name = "barber_id"),
            inverseJoinColumns = @JoinColumn(name = "service_offering_id")
    )
    private Set<ServiceOffering> services = new HashSet<>();

    protected Barber() {
    }

    public Barber(AppUser user, String bio) {
        this(user, bio, DEFAULT_MIN_LEAD_MINUTES);
    }

    public Barber(AppUser user, String bio, int minLeadMinutes) {
        this.user = user;
        this.bio = bio;
        this.minLeadMinutes = minLeadMinutes;
    }

    /** A borbély saját profilja: bemutatkozás és foglalási előidő. */
    public void updateProfile(String bio, int minLeadMinutes) {
        this.bio = bio;
        this.minLeadMinutes = minLeadMinutes;
    }

    /** Újra foglalható lesz. */
    public void activate() {
        this.active = true;
    }

    /** Nem foglalható, és nem jelenik meg a vendégeknek; a korábbi foglalásai megmaradnak. */
    public void deactivate() {
        this.active = false;
    }

    public void addService(ServiceOffering service) {
        services.add(service);
    }

    public void removeService(ServiceOffering service) {
        services.remove(service);
    }

    public boolean offers(ServiceOffering service) {
        return services.contains(service);
    }

    public Long getId() {
        return id;
    }

    public AppUser getUser() {
        return user;
    }

    public String getBio() {
        return bio;
    }

    public boolean isActive() {
        return active;
    }

    public int getMinLeadMinutes() {
        return minLeadMinutes;
    }

    public Set<ServiceOffering> getServices() {
        return Collections.unmodifiableSet(services);
    }
}
