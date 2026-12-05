package hu.szakdolgozat.borbely.booking;

import hu.szakdolgozat.borbely.booking.dto.BookingResponse;
import org.junit.jupiter.api.Test;
import org.springframework.context.support.ResourceBundleMessageSource;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Locale;

import static org.assertj.core.api.Assertions.assertThat;

class BookingCalendarTest {

    private final BookingCalendar calendar = new BookingCalendar(
            messages(),
            Clock.fixed(Instant.parse("2026-12-01T10:00:00Z"), ZoneOffset.UTC),
            new BookingProperties(Duration.ofHours(24)));

    @Test
    void aBookingBecomesAnEventInTheRequestedLanguage() {
        String hungarian = unfold(calendar.export(booking(BookingStatus.BOOKED), Locale.forLanguageTag("hu")));
        String english = unfold(calendar.export(booking(BookingStatus.BOOKED), Locale.ENGLISH));

        assertThat(hungarian)
                .startsWith("BEGIN:VCALENDAR\r\n")
                .contains("UID:booking-7@borbely-foglalo\r\n")
                .contains("DTSTAMP:20261201T100000Z\r\n")
                .contains("DTSTART:20261207T080000Z\r\n")
                .contains("DTEND:20261207T083000Z\r\n")
                .contains("SUMMARY:Hajvágás – Kovács Péter\r\n")
                .contains("legkésőbb 24 órával")
                .contains("STATUS:CONFIRMED\r\n")
                .endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n");
        assertThat(english)
                .contains("SUMMARY:Haircut – Kovács Péter\r\n")
                .contains("up to 24 hours");
    }

    @Test
    void aCancelledBookingIsMarkedCancelled() {
        String ics = calendar.export(booking(BookingStatus.CANCELLED), Locale.forLanguageTag("hu"));

        assertThat(ics).contains("STATUS:CANCELLED\r\n");
    }

    /** A tördelt (75 bájtnál hosszabb) sorok visszaillesztése, hogy a szövegre lehessen keresni. */
    private static String unfold(String ics) {
        return ics.replace("\r\n ", "");
    }

    private static BookingResponse booking(BookingStatus status) {
        return new BookingResponse(7L, 1L, "Kovács Péter", 3L, "Vendég Vilma", 1L, "Hajvágás", "Haircut",
                Instant.parse("2026-12-07T08:00:00Z"), Instant.parse("2026-12-07T08:30:00Z"), 6500, status, null);
    }

    private static ResourceBundleMessageSource messages() {
        ResourceBundleMessageSource messages = new ResourceBundleMessageSource();
        messages.setBasename("messages");
        messages.setDefaultEncoding("UTF-8");
        messages.setFallbackToSystemLocale(false);
        return messages;
    }
}
