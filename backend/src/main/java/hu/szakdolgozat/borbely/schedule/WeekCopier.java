package hu.szakdolgozat.borbely.schedule;

import hu.szakdolgozat.borbely.common.BadRequestException;
import hu.szakdolgozat.borbely.schedule.dto.AvailabilitySlotRequest;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * A hét másolása: a forráshét sávjai ugyanarra a napra és időre kerülnek a célhéten.
 * Mindkét hét hétfővel kezdődik, nem lehet ugyanaz, és a forráshéten kell lennie munkaidőnek.
 */
final class WeekCopier {

    private WeekCopier() {
    }

    static void requireValidWeeks(LocalDate source, LocalDate target) {
        if (source.getDayOfWeek() != DayOfWeek.MONDAY || target.getDayOfWeek() != DayOfWeek.MONDAY) {
            throw new BadRequestException("schedule.weekStartNotMonday");
        }
        if (source.equals(target)) {
            throw new BadRequestException("schedule.sameWeek");
        }
    }

    /** A forráshét sávjai a célhétre tolva, új sávkérésként. */
    static List<AvailabilitySlotRequest> copies(LocalDate source, LocalDate target, List<Availability> sourceWeek) {
        long shiftDays = ChronoUnit.DAYS.between(source, target);
        List<AvailabilitySlotRequest> copies = sourceWeek.stream()
                .map(slot -> new AvailabilitySlotRequest(
                        slot.getWorkDate().plusDays(shiftDays), slot.getStartTime(), slot.getEndTime()))
                .toList();
        if (copies.isEmpty()) {
            throw new BadRequestException("schedule.sourceWeekEmpty");
        }
        return copies;
    }
}
