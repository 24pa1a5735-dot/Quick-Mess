package com.campus.campuseats.exception;

import org.springframework.http.HttpStatus;

/**
 * Business-rule failures (insufficient wallet, invalid status change ...).
 * The service layer throws this; GlobalExceptionHandler turns it into JSON.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    /** Shortcut for the common 400 Bad Request case. */
    public ApiException(String message) {
        this(HttpStatus.BAD_REQUEST, message);
    }

    public HttpStatus getStatus() {
        return status;
    }
}
