package hu.szakdolgozat.borbely.slot;

import hu.szakdolgozat.borbely.booking.Booking;
import hu.szakdolgozat.borbely.schedule.Availability;
import hu.szakdolgozat.borbely.schedule.ScheduleTime;
import hu.szakdolgozat.borbely.schedule.TimeOff;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * Egy nap szabad kezdőpontjai a 15 perces rácson: a munkaidő-sávok megnyitják a slotokat, a nem lemondott
 * foglalások és a távollétek lezárják azokat, amelyekbe belelógnak, a k = ⌈időtartam / 15⌉ egymást követő
 * szabad slotot pedig a {@link SlotFinder} keresi meg. A két sáv közötti szünet zárt marad, így egy foglalás
 * nem nyúlhat át rajta; ugyanígy zárt a tavaszi óraátállításkor kimaradó óra is.
 */
@Component
public class DaySlotCalculator {

    private final SlotFinder finder;
    private final ScheduleTime time;

    public DaySlotCalculator(SlotFinder finder, ScheduleTime time) {
        this.finder = finder;
        this.time = time;
    }

    /** A nap összes szabad kezdőpontja UTC-ben, időrendben, egy {@code durationMinutes} hosszú szolgáltatáshoz. */
    public List<Instant> freeStarts(LocalDate date, List<Availability> open, List<Booking> bookings,
                                    List<TimeOff> timeOffs, int durationMinutes) {
        if (open.isEmpty()) {
            return List.of();
        }
        SlotGrid grid = new SlotGrid();
        for (Availability slot : open) {
            grid.open(minuteOf(slot.getStartTime()), minuteOf(slot.getEndTime()));
        }
        closeNonexistentTimes(grid, date);
        Instant dayStart = time.startOfDay(date);
        Instant dayEnd = time.startOfDay(date.plusDays(1));
        for (Booking booking : bookings) {
            block(grid, date, dayStart, dayEnd, booking.getStartAt(), booking.getEndAt());
        }
        for (TimeOff timeOff : timeOffs) {
            block(grid, date, dayStart, dayEnd, timeOff.getStartAt(), timeOff.getEndAt());
        }

        int k = SlotGrid.slotsNeeded(durationMinutes);
        return finder.findStarts(grid.free(), k).stream()
                .map(index -> time.toInstant(date, SlotGrid.startOf(index)))
                .toList();
    }

    /**
     * A tavaszi óraátállítás napján helyi idő szerint 2:00 és 3:00 között nincs idő. Ezek a slotok
     * zártak maradnak, különben 3:00-ra csúsznának, és ugyanaz a kezdőpont kétszer szerepelne.
     * Az őszi átállításkor kétszer előforduló órát a rács egyszer, az első előfordulásával kezeli;
     * egy borbélyüzlet ebben az órában nem dolgozik.
     */
    private void closeNonexistentTimes(SlotGrid grid, LocalDate date) {
        for (int i = 0; i < SlotGrid.SLOTS_PER_DAY; i++) {
            if (!time.exists(date, SlotGrid.startOf(i))) {
                grid.block(i * SlotGrid.SLOT_MINUTES, (i + 1) * SlotGrid.SLOT_MINUTES);
            }
        }
    }

    /** Lezárja a rácson egy foglalás vagy távollét napra eső részét. */
    private void block(SlotGrid grid, LocalDate date, Instant dayStart, Instant dayEnd, Instant start, Instant end) {
        if (start.isBefore(dayEnd) && end.isAfter(dayStart)) {
            grid.block(time.minuteOfDay(date, start), time.minuteOfDay(date, end));
        }
    }

    private static int minuteOf(LocalTime time) {
        return time.getHour() * 60 + time.getMinute();
    }
}
