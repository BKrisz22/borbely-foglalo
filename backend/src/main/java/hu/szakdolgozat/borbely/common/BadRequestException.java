package hu.szakdolgozat.borbely.common;

import org.springframework.http.HttpStatus;

/** A kérés formailag helyes, de üzleti szabályba ütközik (például hibás a jelenlegi jelszó). A válasz 400 Bad Request. */
public class BadRequestException extends ApiException {

    public BadRequestException(String messageKey, Object... args) {
        super(HttpStatus.BAD_REQUEST, messageKey, args);
    }
}
