package hu.szakdolgozat.borbely.serviceoffering;

import jakarta.persistence.*;

/**
 * Az üzlet által kínált szolgáltatás (például hajvágás) névvel, időtartammal és árral.
 * A név és a leírás angolul is megvan: a felület a választott nyelv szerint mutatja.
 * Törlés helyett kikapcsolható, hogy a korábbi foglalások hivatkozása megmaradjon.
 */
@Entity
@Table(name = "service_offering")
public class ServiceOffering {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Column(name = "name_en", nullable = false, length = 100)
    private String nameEn;

    @Column(length = 500)
    private String description;

    @Column(name = "description_en", length = 500)
    private String descriptionEn;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "price_huf", nullable = false)
    private int priceHuf;

    @Column(nullable = false)
    private boolean active = true;

    protected ServiceOffering() {
    }

    public ServiceOffering(String name, String nameEn, String description, String descriptionEn,
                           int durationMinutes, int priceHuf) {
        this.name = name;
        this.nameEn = nameEn;
        this.description = description;
        this.descriptionEn = descriptionEn;
        this.durationMinutes = durationMinutes;
        this.priceHuf = priceHuf;
    }

    /** Nevek, leírások, időtartam és ár egyszerre; a már meglévő foglalások időtartama nem változik. */
    public void update(String name, String nameEn, String description, String descriptionEn,
                       int durationMinutes, int priceHuf) {
        this.name = name;
        this.nameEn = nameEn;
        this.description = description;
        this.descriptionEn = descriptionEn;
        this.durationMinutes = durationMinutes;
        this.priceHuf = priceHuf;
    }

    /** Újra választható a foglalásnál. */
    public void activate() {
        this.active = true;
    }

    /** Nem választható többé, de a korábbi foglalások hivatkozása megmarad. */
    public void deactivate() {
        this.active = false;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getNameEn() {
        return nameEn;
    }

    public String getDescription() {
        return description;
    }

    public String getDescriptionEn() {
        return descriptionEn;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }

    public int getPriceHuf() {
        return priceHuf;
    }

    public boolean isActive() {
        return active;
    }
}
