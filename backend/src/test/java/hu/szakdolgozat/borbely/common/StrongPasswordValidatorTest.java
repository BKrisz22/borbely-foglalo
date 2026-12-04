package hu.szakdolgozat.borbely.common;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A jelszószabály egységtesztjei, Spring-környezet nélkül.
 */
class StrongPasswordValidatorTest {

    @Test
    void acceptsPasswordWithLetterAndDigit() {
        assertThat(StrongPasswordValidator.problem("Titkos123")).isNull();
    }

    @Test
    void acceptsAccentedLetters() {
        assertThat(StrongPasswordValidator.problem("Árvíztűrő1")).isNull();
    }

    @Test
    void rejectsBlankPassword() {
        assertThat(StrongPasswordValidator.problem("   ")).isEqualTo("password.required");
        assertThat(StrongPasswordValidator.problem(null)).isEqualTo("password.required");
    }

    @Test
    void rejectsTooShortPassword() {
        assertThat(StrongPasswordValidator.problem("Ab1")).isEqualTo("password.tooShort");
    }

    @Test
    void rejectsPasswordWithoutDigit() {
        assertThat(StrongPasswordValidator.problem("csakbetuk")).isEqualTo("password.needsLetterAndDigit");
    }

    @Test
    void rejectsPasswordWithoutLetter() {
        assertThat(StrongPasswordValidator.problem("12345678")).isEqualTo("password.needsLetterAndDigit");
    }

    @Test
    void rejectsMoreThan64Characters() {
        assertThat(StrongPasswordValidator.problem("a1".repeat(33))).isEqualTo("password.tooLong");
    }

    @Test
    void rejectsMoreThan72BytesEvenUnder64Characters() {
        // 36 darab "á" (2-2 bájt) és egy számjegy: 37 karakter, de 73 bájt.
        assertThat(StrongPasswordValidator.problem("á".repeat(36) + "1")).isEqualTo("password.tooLong");
    }
}
