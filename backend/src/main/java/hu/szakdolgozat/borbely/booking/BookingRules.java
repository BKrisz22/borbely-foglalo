package hu.szakdolgozat.borbely.booking;

import hu.szakdolgozat.borbely.common.ConflictException;
import hu.szakdolgozat.borbely.common.ForbiddenException;
import hu.szakdolgozat.borbely.security.CurrentUser;
import org.springframework.stereotype.Component;

import java.time.Instant;

/**
 * A foglalás szabályai: ki láthatja, mikor mondható le és mikor zárható le. Adatbázis nélkül dolgozik,
 * az időt paraméterként kapja, ezért egységtesztben könnyen ellenőrizhető.
 */
@Component
public class BookingRules {

    private final BookingProperties properties;

    public BookingRules(BookingProperties properties) {
        this.properties = properties;
    }

    /** A tulajdonos vagy a foglalás borbélya. */
    public boolean isStaff(Booking booking, CurrentUser actor) {
        return actor.isOwner() || booking.getBarber().getUser().getId().equals(actor.id());
    }

    /** A foglalást a vendége, a borbélya és a tulajdonos láthatja. */
    public boolean isVisibleTo(Booking booking, CurrentUser actor) {
        return isStaff(booking, actor) || booking.getCustomer().getId().equals(actor.id());
    }

    /**
     * Lemondás: a vendég a kezdés előtt legalább {@code cancelDeadline} idővel mondhatja le,
     * a borbély és a tulajdonos a kezdésig.
     */
    public void checkCancellable(Booking booking, CurrentUser actor, Instant now) {
        requireBooked(booking);
        if (isStaff(booking, actor)) {
            if (!now.isBefore(booking.getStartAt())) {
                throw new ConflictException("booking.alreadyStarted");
            }
        } else if (now.isAfter(booking.getStartAt().minus(properties.cancelDeadline()))) {
            throw new ConflictException("booking.cancelDeadline", properties.cancelDeadline().toHours());
        }
    }

    /** Lezárás (megjelent / nem jelent meg): csak a borbély vagy a tulajdonos, a kezdés után. */
    public void checkClosable(Booking booking, CurrentUser actor, Instant now) {
        if (!isStaff(booking, actor)) {
            throw new ForbiddenException("booking.closeNotAllowed");
        }
        requireBooked(booking);
        if (now.isBefore(booking.getStartAt())) {
            throw new ConflictException("booking.notStartedYet");
        }
    }

    private static void requireBooked(Booking booking) {
        if (booking.getStatus() != BookingStatus.BOOKED) {
            throw new ConflictException("booking.notActive");
        }
    }
}
