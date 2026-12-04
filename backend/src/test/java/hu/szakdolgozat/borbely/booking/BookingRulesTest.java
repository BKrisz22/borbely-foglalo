package hu.szakdolgozat.borbely.booking;

import hu.szakdolgozat.borbely.barber.Barber;
import hu.szakdolgozat.borbely.common.ConflictException;
import hu.szakdolgozat.borbely.common.ForbiddenException;
import hu.szakdolgozat.borbely.security.CurrentUser;
import hu.szakdolgozat.borbely.serviceoffering.ServiceOffering;
import hu.szakdolgozat.borbely.user.AppUser;
import hu.szakdolgozat.borbely.user.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** A foglalás szabályai adatbázis és Spring nélkül: az időt a teszt adja meg. */
class BookingRulesTest {

    private static final Instant START = Instant.parse("2026-12-10T10:00:00Z");
    private static final CurrentUser OWNER = new CurrentUser(1L, Role.OWNER);
    private static final CurrentUser BARBER = new CurrentUser(2L, Role.BARBER);
    private static final CurrentUser CUSTOMER = new CurrentUser(3L, Role.CUSTOMER);
    private static final CurrentUser OTHER_CUSTOMER = new CurrentUser(4L, Role.CUSTOMER);

    private final BookingRules rules = new BookingRules(new BookingProperties(Duration.ofHours(24)));
    private Booking booking;

    @BeforeEach
    void prepare() {
        Barber barber = new Barber(user(2L, Role.BARBER), null);
        ServiceOffering haircut = new ServiceOffering("Hajvágás", "Haircut", null, null, 30, 6000);
        booking = new Booking(barber, user(3L, Role.CUSTOMER), haircut, START, Instant.EPOCH);
    }

    @Test
    void theCustomerTheBarberAndTheOwnerSeeTheBookingOthersDoNot() {
        assertThat(rules.isVisibleTo(booking, CUSTOMER)).isTrue();
        assertThat(rules.isVisibleTo(booking, BARBER)).isTrue();
        assertThat(rules.isVisibleTo(booking, OWNER)).isTrue();
        assertThat(rules.isVisibleTo(booking, OTHER_CUSTOMER)).isFalse();
        assertThat(rules.isVisibleTo(booking, CurrentUser.ANONYMOUS)).isFalse();
    }

    @Test
    void theCustomerCanCancelUntil24HoursBeforeTheStart() {
        assertThatCode(() -> rules.checkCancellable(booking, CUSTOMER, START.minus(Duration.ofHours(25))))
                .doesNotThrowAnyException();
        assertThatThrownBy(() -> rules.checkCancellable(booking, CUSTOMER, START.minus(Duration.ofHours(23))))
                .isInstanceOf(ConflictException.class)
                .hasMessage("booking.cancelDeadline");
    }

    @Test
    void theBarberCanCancelUntilTheStart() {
        assertThatCode(() -> rules.checkCancellable(booking, BARBER, START.minus(Duration.ofMinutes(5))))
                .doesNotThrowAnyException();
        assertThatThrownBy(() -> rules.checkCancellable(booking, BARBER, START))
                .isInstanceOf(ConflictException.class)
                .hasMessage("booking.alreadyStarted");
    }

    @Test
    void aCancelledBookingCannotBeCancelledAgain() {
        booking.cancel(START.minus(Duration.ofDays(2)));

        assertThatThrownBy(() -> rules.checkCancellable(booking, OWNER, START.minus(Duration.ofDays(1))))
                .isInstanceOf(ConflictException.class)
                .hasMessage("booking.notActive");
    }

    @Test
    void onlyTheBarberOrTheOwnerClosesABookingAndOnlyAfterItStarted() {
        Instant later = START.plus(Duration.ofMinutes(10));

        assertThatThrownBy(() -> rules.checkClosable(booking, CUSTOMER, later))
                .isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(() -> rules.checkClosable(booking, BARBER, START.minus(Duration.ofMinutes(1))))
                .isInstanceOf(ConflictException.class)
                .hasMessage("booking.notStartedYet");
        assertThatCode(() -> rules.checkClosable(booking, BARBER, later)).doesNotThrowAnyException();
        assertThatCode(() -> rules.checkClosable(booking, OWNER, later)).doesNotThrowAnyException();
    }

    private static AppUser user(long id, Role role) {
        AppUser user = new AppUser("user" + id + "@example.com", "!", "Felhasználó " + id, role, Instant.EPOCH);
        ReflectionTestUtils.setField(user, "id", id);
        return user;
    }
}
