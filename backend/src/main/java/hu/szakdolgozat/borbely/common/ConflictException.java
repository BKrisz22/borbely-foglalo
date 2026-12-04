package hu.szakdolgozat.borbely.common;

import org.springframework.http.HttpStatus;

/** Ütközés a meglévő adatokkal (például foglalt e-mail-cím vagy szolgáltatásnév). A válasz 409 Conflict. */
public class ConflictException extends ApiException {

    public ConflictException(String messageKey, Object... args) {
        super(HttpStatus.CONFLICT, messageKey, args);
    }
}
