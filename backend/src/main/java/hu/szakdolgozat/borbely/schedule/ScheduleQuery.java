package hu.szakdolgozat.borbely.schedule;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** A beosztás (munkaidő-sávok, távollétek) olvasása más modulok számára (slotkeresés). */
@Component
public class ScheduleQuery {

    private final AvailabilityRepository availabilities;
    private final TimeOffRepository timeOffs;

    public ScheduleQuery(AvailabilityRepository availabilities, TimeOffRepository timeOffs) {
        this.availabilities = availabilities;
        this.timeOffs = timeOffs;
    }

    /** A borbély munkaidő-sávjai két nap között (mindkettőt beleértve), időrendben. */
    public List<Availability> availabilityBetween(Long barberId, LocalDate first, LocalDate last) {
        return availabilities.findByBarberIdAndWorkDateBetweenOrderByWorkDateAscStartTimeAsc(barberId, first, last);
    }

    /** A borbély távollétei, amelyek átfedik a [from, to) időszakot, időrendben. */
    public List<TimeOff> timeOffsOverlapping(Long barberId, Instant from, Instant to) {
        return timeOffs.findOverlapping(barberId, from, to);
    }
}
