package hu.szakdolgozat.borbely.common;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import org.hibernate.validator.constraintvalidation.HibernateConstraintValidatorContext;

import java.nio.charset.StandardCharsets;

/**
 * A {@link StrongPassword} szabály ellenőrzése. A 72 bájtos korlát a BCrypt miatt kell: az ennél
 * hosszabb jelszó végét a BCrypt nem dolgozná fel, egy ékezetes betű pedig UTF-8-ban 2 bájt.
 */
public class StrongPasswordValidator implements ConstraintValidator<StrongPassword, String> {

    static final int MIN_LENGTH = 8;
    static final int MAX_LENGTH = 64;
    static final int MAX_BYTES = 72;

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        String problem = problem(value);
        if (problem == null) {
            return true;
        }
        context.disableDefaultConstraintViolation();
        context.unwrap(HibernateConstraintValidatorContext.class)
                .addMessageParameter("min", MIN_LENGTH)
                .addMessageParameter("max", MAX_LENGTH)
                .buildConstraintViolationWithTemplate("{" + problem + "}")
                .addConstraintViolation();
        return false;
    }

    /**
     * A jelszó első hibájának üzenetkulcsa (a {@code messages.properties}-ben), vagy {@code null},
     * ha a jelszó megfelel a szabálynak.
     */
    public static String problem(String value) {
        if (value == null || value.isBlank()) {
            return "password.required";
        }
        if (value.length() < MIN_LENGTH) {
            return "password.tooShort";
        }
        if (value.length() > MAX_LENGTH || value.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            return "password.tooLong";
        }
        boolean hasLetter = value.codePoints().anyMatch(Character::isLetter);
        boolean hasDigit = value.codePoints().anyMatch(Character::isDigit);
        if (!hasLetter || !hasDigit) {
            return "password.needsLetterAndDigit";
        }
        return null;
    }
}
