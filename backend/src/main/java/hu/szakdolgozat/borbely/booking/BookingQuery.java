package hu.szakdolgozat.borbely.booking;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

/** A foglalások olvasása más modulok számára (beosztás, slotkeresés). */
@Component
public class BookingQuery {

    private final BookingRepository bookings;

    public BookingQuery(BookingRepository bookings) {
        this.bookings = bookings;
    }

    /** A borbély nem lemondott foglalásai, amelyek átfedik a [from, to) időszakot, időrendben. */
    public List<Booking> activeOverlapping(Long barberId, Instant from, Instant to) {
        return bookings.findActiveOverlapping(barberId, from, to);
    }
}
