package hu.szakdolgozat.borbely.booking.dto;

import hu.szakdolgozat.borbely.booking.Booking;
import hu.szakdolgozat.borbely.booking.BookingStatus;

import java.time.Instant;
import java.util.Locale;

/**
 * Egy foglalás, ahogy a vendég, a borbély és a tulajdonos látja. Az időpontok UTC-ben mennek ki;
 * a felület alakítja budapesti időre. A szolgáltatás neve mindkét nyelven megy ki.
 */
public record BookingResponse(
        Long id,
        Long barberId,
        String barberName,
        Long customerId,
        String customerName,
        Long serviceId,
        String serviceName,
        String serviceNameEn,
        Instant startAt,
        Instant endAt,
        int priceHuf,
        BookingStatus status,
        Instant cancelledAt
) {

    /** A szolgáltatás neve az adott nyelven; ha nincs angol neve, a magyar. */
    public String serviceNameIn(Locale locale) {
        boolean english = "en".equals(locale.getLanguage());
        return english && serviceNameEn != null && !serviceNameEn.isBlank() ? serviceNameEn : serviceName;
    }

    public static BookingResponse from(Booking booking) {
        return new BookingResponse(
                booking.getId(),
                booking.getBarber().getId(),
                booking.getBarber().getUser().getFullName(),
                booking.getCustomer().getId(),
                booking.getCustomer().getFullName(),
                booking.getServiceOffering().getId(),
                booking.getServiceOffering().getName(),
                booking.getServiceOffering().getNameEn(),
                booking.getStartAt(),
                booking.getEndAt(),
                booking.getPriceHuf(),
                booking.getStatus(),
                booking.getCancelledAt()
        );
    }
}
