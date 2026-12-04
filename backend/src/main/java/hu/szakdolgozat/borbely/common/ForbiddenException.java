package hu.szakdolgozat.borbely.common;

import org.springframework.http.HttpStatus;

/** A felhasználó be van jelentkezve, de ehhez a művelethez nincs joga. A válasz 403 Forbidden. */
public class ForbiddenException extends ApiException {

    public ForbiddenException(String messageKey, Object... args) {
        super(HttpStatus.FORBIDDEN, messageKey, args);
    }
}
