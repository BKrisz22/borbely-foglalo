package hu.szakdolgozat.borbely.schedule;

import hu.szakdolgozat.borbely.common.BadRequestException;
import hu.szakdolgozat.borbely.common.ConflictException;
import hu.szakdolgozat.borbely.schedule.dto.AvailabilitySlotRequest;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.List;

/** A munkaidő-sávok szabályai, adatbázis nélkül: negyedórás rács, sorrend és átfedés. */
final class AvailabilityRules {

    static final Comparator<AvailabilitySlotRequest> CHRONOLOGICAL =
            Comparator.comparing(AvailabilitySlotRequest::workDate).thenComparing(AvailabilitySlotRequest::startTime);

    private AvailabilityRules() {
    }

    /** A kezdés és a befejezés negyedórás rácsra esik, és a befejezés későbbi a kezdésnél. */
    static void requireValidTimes(LocalTime start, LocalTime end) {
        if (!onQuarterHour(start) || !onQuarterHour(end)) {
            throw new BadRequestException("availability.quarterHour");
        }
        if (!end.isAfter(start)) {
            throw new BadRequestException("availability.endBeforeStart");
        }
    }

    /**
     * Az időrendbe tett kérésen belül nincs átfedés. Elég a szomszédokat összevetni: ha két sáv átfed,
     * a köztük lévő is átfedi az elsőt.
     */
    static void requireNoOverlapWithin(List<AvailabilitySlotRequest> sorted) {
        for (int i = 1; i < sorted.size(); i++) {
            AvailabilitySlotRequest previous = sorted.get(i - 1);
            AvailabilitySlotRequest current = sorted.get(i);
            if (previous.workDate().equals(current.workDate()) && current.startTime().isBefore(previous.endTime())) {
                throw new ConflictException("availability.overlapInRequest",
                        describe(current.workDate(), current.startTime(), current.endTime()));
            }
        }
    }

    /** Két, ugyanarra a napra eső sáv átfedi-e egymást. A sávok félig nyitottak: a 9–12 és a 12–14 nem fed át. */
    static boolean overlaps(LocalTime start, LocalTime end, Availability other) {
        return start.isBefore(other.getEndTime()) && other.getStartTime().isBefore(end);
    }

    static String describe(Availability slot) {
        return describe(slot.getWorkDate(), slot.getStartTime(), slot.getEndTime());
    }

    static String describe(LocalDate date, LocalTime start, LocalTime end) {
        return date + " " + start + "–" + end;
    }

    private static boolean onQuarterHour(LocalTime time) {
        return time.getMinute() % 15 == 0 && time.getSecond() == 0 && time.getNano() == 0;
    }
}
