package hu.szakdolgozat.borbely.schedule;

import hu.szakdolgozat.borbely.barber.Barber;
import hu.szakdolgozat.borbely.barber.BarberRepository;
import hu.szakdolgozat.borbely.common.ForbiddenException;
import hu.szakdolgozat.borbely.common.NotFoundException;
import hu.szakdolgozat.borbely.security.CurrentUser;
import org.springframework.stereotype.Component;

/**
 * Eldönti, ki kezelheti egy borbély beosztását: a borbély a sajátját, a tulajdonos bárkiét.
 * Azt, hogy a kérés borbélytól vagy tulajdonostól jön, már a {@code SecurityConfig} ellenőrizte;
 * itt az számít, hogy kié a beosztás. A szolgáltatások tranzakcióján belül kell hívni.
 */
@Component
public class ScheduleAccess {

    private final BarberRepository barbers;

    public ScheduleAccess(BarberRepository barbers) {
        this.barbers = barbers;
    }

    /** Visszaadja a borbélyt, ha a bejelentkezett felhasználó kezelheti a beosztását; különben 403. */
    public Barber requireManageable(Long barberId, CurrentUser actor) {
        Barber barber = barbers.findById(barberId)
                .orElseThrow(() -> new NotFoundException("barber.notFound", barberId));
        if (actor.isOwner()) {
            return barber;
        }
        Long userId = actor.id();
        if (userId == null || !userId.equals(barber.getUser().getId())) {
            throw new ForbiddenException("schedule.onlyOwn");
        }
        return barber;
    }
}
