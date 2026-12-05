package hu.szakdolgozat.borbely.booking;

import hu.szakdolgozat.borbely.booking.dto.BookingResponse;
import hu.szakdolgozat.borbely.common.IcsWriter;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.util.Locale;

/**
 * Egy foglalás naptáreseményként (.ics), hogy a vendég felvehesse a saját naptárába (Apple,
 * Outlook, Google). A szöveg a kért nyelven készül, az időpontok UTC-ben mennek: a naptárprogram
 * alakítja helyi időre. Az azonosító (UID) foglalásonként állandó, így egy újabb letöltés a
 * meglévő eseményt frissíti, a lemondott foglalás pedig lemondottként jelenik meg.
 */
@Component
public class BookingCalendar {

    private final MessageSource messages;
    private final Clock clock;
    private final BookingProperties properties;

    public BookingCalendar(MessageSource messages, Clock clock, BookingProperties properties) {
        this.messages = messages;
        this.clock = clock;
        this.properties = properties;
    }

    public String export(BookingResponse booking, Locale locale) {
        Object[] hours = {properties.cancelDeadline().toHours()};
        return new IcsWriter()
                .property("BEGIN", "VCALENDAR")
                .property("VERSION", "2.0")
                .property("PRODID", "-//Borbely idopontfoglalo//HU")
                .property("CALSCALE", "GREGORIAN")
                .property("METHOD", "PUBLISH")
                .property("BEGIN", "VEVENT")
                .property("UID", "booking-" + booking.id() + "@borbely-foglalo")
                .time("DTSTAMP", clock.instant())
                .time("DTSTART", booking.startAt())
                .time("DTEND", booking.endAt())
                .text("SUMMARY", booking.serviceNameIn(locale) + " – " + booking.barberName())
                .text("DESCRIPTION", messages.getMessage("calendar.description", hours, locale))
                .property("STATUS", booking.status() == BookingStatus.CANCELLED ? "CANCELLED" : "CONFIRMED")
                .property("END", "VEVENT")
                .property("END", "VCALENDAR")
                .toString();
    }
}
