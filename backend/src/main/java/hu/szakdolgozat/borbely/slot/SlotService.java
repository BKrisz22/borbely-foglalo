package hu.szakdolgozat.borbely.slot;

import hu.szakdolgozat.borbely.barber.Barber;
import hu.szakdolgozat.borbely.barber.BarberService;
import hu.szakdolgozat.borbely.booking.Booking;
import hu.szakdolgozat.borbely.booking.BookingQuery;
import hu.szakdolgozat.borbely.common.BadRequestException;
import hu.szakdolgozat.borbely.schedule.Availability;
import hu.szakdolgozat.borbely.schedule.ScheduleProperties;
import hu.szakdolgozat.borbely.schedule.ScheduleQuery;
import hu.szakdolgozat.borbely.schedule.ScheduleTime;
import hu.szakdolgozat.borbely.schedule.TimeOff;
import hu.szakdolgozat.borbely.serviceoffering.ServiceOffering;
import hu.szakdolgozat.borbely.slot.dto.SlotResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * A foglalható kezdőpontok kiszámítása (az első három lépést egy napra a {@link DaySlotCalculator} végzi):
 * <ol>
 *   <li>a nap munkaidő-sávjai megnyitják a 15 perces slotokat;</li>
 *   <li>a nem lemondott foglalások és a távollétek lezárják azokat, amelyekbe belelógnak;</li>
 *   <li>a szolgáltatáshoz k = ⌈időtartam / 15⌉ egymást követő szabad slot kell; ezeket
 *       a {@link SlotFinder} keresi meg;</li>
 *   <li>kiesnek a borbély foglalási határidején belüli kezdőpontok, és csak ma és
 *       ma + N nap (app.schedule.booking-horizon-days) közötti napra lehet foglalni.</li>
 * </ol>
 * A két munkaidő-sáv közötti szünet zárt slot marad, így egy foglalás nem nyúlhat át rajta.
 * Ugyanígy zárt a tavaszi óraátállításkor kimaradó óra is.
 */
@Service
public class SlotService {

    private final BarberService barbers;
    private final ScheduleQuery schedule;
    private final BookingQuery bookings;
    private final DaySlotCalculator calculator;
    private final ScheduleTime time;
    private final ScheduleProperties properties;

    public SlotService(BarberService barbers, ScheduleQuery schedule, BookingQuery bookings,
                       DaySlotCalculator calculator, ScheduleTime time, ScheduleProperties properties) {
        this.barbers = barbers;
        this.schedule = schedule;
        this.bookings = bookings;
        this.calculator = calculator;
        this.time = time;
        this.properties = properties;
    }

    /** Egy nap foglalható kezdőpontjai egy szolgáltatáshoz, időrendben. */
    @Transactional(readOnly = true)
    public List<SlotResponse> findSlots(Long barberId, Long serviceId, LocalDate date) {
        Barber barber = barbers.requireActive(barberId);
        ServiceOffering service = requireOffered(barber, serviceId);
        LocalDate today = time.today();
        if (date.isBefore(today) || date.isAfter(lastBookableDay(today))) {
            return List.of();
        }
        Window window = load(barberId, date, date);
        return startsOn(service, date, window, earliestStart(barber)).stream()
                .map(start -> new SlotResponse(start, time.localTime(start)))
                .toList();
    }

    /**
     * Azok a napok két dátum között, amelyeken van legalább egy foglalható kezdőpont.
     * A foglalási tölcsér naptára csak ezeket kínálja fel.
     */
    @Transactional(readOnly = true)
    public List<LocalDate> findAvailableDays(Long barberId, Long serviceId, LocalDate from, LocalDate to) {
        ScheduleTime.requireValidRange(from, to);
        Barber barber = barbers.requireActive(barberId);
        ServiceOffering service = requireOffered(barber, serviceId);
        LocalDate today = time.today();
        LocalDate first = from.isBefore(today) ? today : from;
        LocalDate last = to.isAfter(lastBookableDay(today)) ? lastBookableDay(today) : to;
        if (first.isAfter(last)) {
            return List.of();
        }
        Window window = load(barberId, first, last);
        Instant earliest = earliestStart(barber);
        List<LocalDate> days = new ArrayList<>();
        for (LocalDate day = first; !day.isAfter(last); day = day.plusDays(1)) {
            if (!startsOn(service, day, window, earliest).isEmpty()) {
                days.add(day);
            }
        }
        return days;
    }

    /**
     * Foglalható-e most a megadott kezdőpont: a foglalási ablakon belüli napra esik, és a
     * slot-algoritmus is felkínálná. A vendég saját foglalásánál a borbély foglalási határideje is
     * számít ({@code applyLeadTime}); a borbély vagy a tulajdonos, például telefonos foglalásnál,
     * a kezdésig felvehet foglalást. A foglalás tranzakciójában fut, ezért nem nyit sajátot.
     */
    public boolean isBookableStart(Barber barber, ServiceOffering service, Instant startAt, boolean applyLeadTime) {
        LocalDate date = time.localDate(startAt);
        LocalDate today = time.today();
        if (date.isBefore(today) || date.isAfter(lastBookableDay(today))) {
            return false;
        }
        Instant earliest = applyLeadTime ? earliestStart(barber) : time.now();
        return startsOn(service, date, load(barber.getId(), date, date), earliest).contains(startAt);
    }

    /** Egy nap foglalható kezdőpontjai UTC-ben; a legkorábbi elfogadott kezdés {@code earliest}. */
    private List<Instant> startsOn(ServiceOffering service, LocalDate date, Window window, Instant earliest) {
        return calculator.freeStarts(date, window.availability().getOrDefault(date, List.of()),
                        window.bookings(), window.timeOffs(), service.getDurationMinutes()).stream()
                .filter(start -> !start.isBefore(earliest))
                .toList();
    }

    /** Az időszak munkaidő-sávjai, foglalásai és távollétei, három lekérdezéssel. */
    private Window load(Long barberId, LocalDate first, LocalDate last) {
        Instant from = time.startOfDay(first);
        Instant to = time.startOfDay(last.plusDays(1));
        Map<LocalDate, List<Availability>> availability = schedule
                .availabilityBetween(barberId, first, last).stream()
                .collect(Collectors.groupingBy(Availability::getWorkDate));
        return new Window(availability,
                bookings.activeOverlapping(barberId, from, to),
                schedule.timeOffsOverlapping(barberId, from, to));
    }

    /** A vendég legkorábban ennyi idő múlva kezdődő időpontot foglalhat: most + a borbély foglalási határideje. */
    private Instant earliestStart(Barber barber) {
        return time.now().plus(Duration.ofMinutes(barber.getMinLeadMinutes()));
    }

    private LocalDate lastBookableDay(LocalDate today) {
        return today.plusDays(properties.bookingHorizonDays());
    }

    /** A borbély által vállalt, aktív szolgáltatás; ha nincs ilyen, 400. */
    public static ServiceOffering requireOffered(Barber barber, Long serviceId) {
        return barber.getServices().stream()
                .filter(service -> service.getId().equals(serviceId) && service.isActive())
                .findFirst()
                .orElseThrow(() -> new BadRequestException("barber.doesNotOffer", serviceId));
    }

    /** Egy időszak adatai, hogy a napok kiszámításához ne kelljen naponta lekérdezni. */
    private record Window(Map<LocalDate, List<Availability>> availability,
                          List<Booking> bookings,
                          List<TimeOff> timeOffs) {
    }
}
