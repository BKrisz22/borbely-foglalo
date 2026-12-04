package hu.szakdolgozat.borbely.common;

import org.springframework.http.HttpStatus;

/**
 * Az alkalmazás saját hibáinak közös őse. Kész szöveg helyett üzenetkulcsot és paramétereket hordoz:
 * a szöveget a {@link GlobalExceptionHandler} oldja fel a {@code messages.properties}-ből, a kérés nyelve szerint.
 */
public abstract class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String messageKey;
    private final Object[] args;

    protected ApiException(HttpStatus status, String messageKey, Object... args) {
        super(messageKey);
        this.status = status;
        this.messageKey = messageKey;
        this.args = args;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getMessageKey() {
        return messageKey;
    }

    public Object[] getArgs() {
        return args.clone();
    }
}
