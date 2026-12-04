package hu.szakdolgozat.borbely.schedule;

import hu.szakdolgozat.borbely.barber.Barber;
import hu.szakdolgozat.borbely.booking.Booking;
import hu.szakdolgozat.borbely.booking.BookingQuery;
import hu.szakdolgozat.borbely.common.BadRequestException;
import hu.szakdolgozat.borbely.common.ConflictException;
import hu.szakdolgozat.borbely.common.NotFoundException;
import hu.szakdolgozat.borbely.schedule.dto.AvailabilityResponse;
import hu.szakdolgozat.borbely.schedule.dto.AvailabilitySlotRequest;
import hu.szakdolgozat.borbely.schedule.dto.AvailabilityUpdateRequest;
import hu.szakdolgozat.borbely.schedule.dto.CopyWeekRequest;
import hu.szakdolgozat.borbely.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * A munkaidő-sávok kezelése. A szabályok:
 * <ul>
 *   <li>a kezdés és a befejezés negyedórás rácsra esik, és a befejezés későbbi a kezdésnél;</li>
 *   <li>múltbeli napra nem nyitható sáv, és múltbeli sáv nem módosítható, nem törölhető;</li>
 *   <li>egy borbély sávjai nem fedhetik egymást. Ezt az adatbázis {@code availability_no_overlap}
 *       megkötése is kizárja; az alkalmazás előtte azért ellenőrzi, hogy érthető hibaüzenetet adjon;</li>
 *   <li>sávot törölni vagy szűkíteni csak akkor lehet, ha nem esik ki belőle foglalás.</li>
 * </ul>
 */
@Service
public class AvailabilityService {

    private final AvailabilityRepository availabilities;
    private final BookingQuery bookings;
    private final ScheduleAccess access;
    private final ScheduleTime time;

    public AvailabilityService(AvailabilityRepository availabilities, BookingQuery bookings,
                               ScheduleAccess access, ScheduleTime time) {
        this.availabilities = availabilities;
        this.bookings = bookings;
        this.access = access;
        this.time = time;
    }

    @Transactional(readOnly = true)
    public List<AvailabilityResponse> list(Long barberId, LocalDate from, LocalDate to, CurrentUser actor) {
        access.requireManageable(barberId, actor);
        ScheduleTime.requireValidRange(from, to);
        return toResponses(findBetween(barberId, from, to));
    }

    /** Több sáv felvétele egy tranzakcióban: ha bármelyik hibás vagy ütközik, egyik sem kerül be. */
    @Transactional
    public List<AvailabilityResponse> create(Long barberId, List<AvailabilitySlotRequest> slots,
                                             CurrentUser actor) {
        Barber barber = access.requireManageable(barberId, actor);
        return toResponses(createSlots(barber, slots));
    }

    /**
     * A forráshét sávjait ugyanarra a napra és időre másolja a célhéten. Ugyanazok a szabályok
     * érvényesek, mint az új sávoknál: ha a célhéten bármelyik ütközik, semmi sem másolódik át.
     */
    @Transactional
    public List<AvailabilityResponse> copyWeek(Long barberId, CopyWeekRequest request, CurrentUser actor) {
        Barber barber = access.requireManageable(barberId, actor);
        LocalDate source = request.sourceWeekStart();
        LocalDate target = request.targetWeekStart();
        WeekCopier.requireValidWeeks(source, target);
        List<AvailabilitySlotRequest> copies =
                WeekCopier.copies(source, target, findBetween(barberId, source, source.plusDays(6)));
        return toResponses(createSlots(barber, copies));
    }

    /** Egy sáv kezdésének és befejezésének módosítása; a foglalások nem eshetnek ki belőle. */
    @Transactional
    public AvailabilityResponse update(Long barberId, Long id, AvailabilityUpdateRequest request,
                                       CurrentUser actor) {
        access.requireManageable(barberId, actor);
        Availability slot = find(barberId, id);
        requireNotPast(slot, "availability.pastNotEditable");
        AvailabilityRules.requireValidTimes(request.startTime(), request.endTime());

        for (Availability other : findBetween(barberId, slot.getWorkDate(), slot.getWorkDate())) {
            if (!other.getId().equals(id) && AvailabilityRules.overlaps(request.startTime(), request.endTime(), other)) {
                throw new ConflictException("availability.overlapsExisting", AvailabilityRules.describe(other));
            }
        }

        Instant newStart = time.toInstant(slot.getWorkDate(), request.startTime());
        Instant newEnd = time.toInstant(slot.getWorkDate(), request.endTime());
        long outside = bookingsIn(slot).stream()
                .filter(booking -> booking.getStartAt().isBefore(newStart) || booking.getEndAt().isAfter(newEnd))
                .count();
        if (outside > 0) {
            throw new ConflictException("availability.bookingsOutside", outside);
        }

        slot.changeTimes(request.startTime(), request.endTime());
        availabilities.flush();
        return AvailabilityResponse.from(slot);
    }

    /** Sáv törlése; csak akkor lehet, ha nem esik bele foglalás. */
    @Transactional
    public void delete(Long barberId, Long id, CurrentUser actor) {
        access.requireManageable(barberId, actor);
        Availability slot = find(barberId, id);
        requireNotPast(slot, "availability.pastNotDeletable");
        int count = bookingsIn(slot).size();
        if (count > 0) {
            throw new ConflictException("availability.hasBookings", count);
        }
        availabilities.delete(slot);
    }

    /** Ellenőrzi és elmenti az új sávokat; ha bármelyik hibás vagy ütközik, egyik sem kerül be. */
    private List<Availability> createSlots(Barber barber, List<AvailabilitySlotRequest> slots) {
        LocalDate today = time.today();
        for (AvailabilitySlotRequest slot : slots) {
            AvailabilityRules.requireValidTimes(slot.startTime(), slot.endTime());
            if (slot.workDate().isBefore(today)) {
                throw new BadRequestException("availability.pastDay", slot.workDate().toString());
            }
        }

        List<AvailabilitySlotRequest> sorted = slots.stream().sorted(AvailabilityRules.CHRONOLOGICAL).toList();
        AvailabilityRules.requireNoOverlapWithin(sorted);

        LocalDate first = sorted.getFirst().workDate();
        LocalDate last = sorted.getLast().workDate();
        List<Availability> existing = findBetween(barber.getId(), first, last);
        for (AvailabilitySlotRequest slot : sorted) {
            for (Availability other : existing) {
                if (other.getWorkDate().equals(slot.workDate())
                        && AvailabilityRules.overlaps(slot.startTime(), slot.endTime(), other)) {
                    throw new ConflictException("availability.overlapsExisting", AvailabilityRules.describe(other));
                }
            }
        }

        List<Availability> created = sorted.stream()
                .map(slot -> new Availability(barber, slot.workDate(), slot.startTime(), slot.endTime()))
                .toList();
        return availabilities.saveAllAndFlush(created);
    }

    private Availability find(Long barberId, Long id) {
        return availabilities.findByIdAndBarberId(id, barberId)
                .orElseThrow(() -> new NotFoundException("availability.notFound", id));
    }

    private List<Availability> findBetween(Long barberId, LocalDate from, LocalDate to) {
        return availabilities.findByBarberIdAndWorkDateBetweenOrderByWorkDateAscStartTimeAsc(barberId, from, to);
    }

    /** A sávba eső, nem lemondott foglalások. */
    private List<Booking> bookingsIn(Availability slot) {
        return bookings.activeOverlapping(
                slot.getBarber().getId(),
                time.toInstant(slot.getWorkDate(), slot.getStartTime()),
                time.toInstant(slot.getWorkDate(), slot.getEndTime()));
    }

    private void requireNotPast(Availability slot, String messageKey) {
        if (slot.getWorkDate().isBefore(time.today())) {
            throw new BadRequestException(messageKey);
        }
    }

    private static List<AvailabilityResponse> toResponses(List<Availability> slots) {
        return slots.stream().map(AvailabilityResponse::from).toList();
    }
}
