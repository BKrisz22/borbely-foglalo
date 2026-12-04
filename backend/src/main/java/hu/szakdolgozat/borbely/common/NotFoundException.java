package hu.szakdolgozat.borbely.common;

import org.springframework.http.HttpStatus;

/** A keresett erőforrás nem létezik. A válasz 404 Not Found. */
public class NotFoundException extends ApiException {

    public NotFoundException(String messageKey, Object... args) {
        super(HttpStatus.NOT_FOUND, messageKey, args);
    }
}
