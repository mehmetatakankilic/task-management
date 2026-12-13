package com.mehmetatakankilic.taskmanagement.shared.error;

import org.springframework.http.HttpStatus;

/**
 * Machine-readable error codes conforming to the RFC 9457 API contract.
 */
public enum ErrorCode {

    MALFORMED_REQUEST(HttpStatus.BAD_REQUEST),
    INVALID_TOKEN(HttpStatus.BAD_REQUEST),

    AUTH_REQUIRED(HttpStatus.UNAUTHORIZED),
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED),

    FORBIDDEN(HttpStatus.FORBIDDEN),
    CSRF_INVALID(HttpStatus.FORBIDDEN),

    RESOURCE_NOT_FOUND(HttpStatus.NOT_FOUND),

    VERSION_CONFLICT(HttpStatus.CONFLICT),
    TASK_ALREADY_CLAIMED(HttpStatus.CONFLICT),
    INVALID_STATE(HttpStatus.CONFLICT),
    DUPLICATE_MEMBER(HttpStatus.CONFLICT),
    DUPLICATE_RESOURCE(HttpStatus.CONFLICT),

    VALIDATION_FAILED(HttpStatus.UNPROCESSABLE_CONTENT),
    SUBMISSION_FIELDS_REQUIRED(HttpStatus.UNPROCESSABLE_CONTENT),

    RATE_LIMITED(HttpStatus.TOO_MANY_REQUESTS),

    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR);

    private final HttpStatus httpStatus;

    ErrorCode(HttpStatus httpStatus) {
        this.httpStatus = httpStatus;
    }

    public HttpStatus httpStatus() {
        return httpStatus;
    }
}
