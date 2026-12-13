package com.mehmetatakankilic.taskmanagement.shared.error;

import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Objects;

/**
 * Application/domain exception mapped directly to an RFC 9457 {@code application/problem+json} response.
 */
public class ApiException extends RuntimeException {

    private final ErrorCode code;
    private final List<FieldValidationError> fieldErrors;

    public ApiException(ErrorCode code, String detail) {
        this(code, detail, List.of());
    }

    public ApiException(ErrorCode code, String detail, List<FieldValidationError> fieldErrors) {
        super(Objects.requireNonNull(detail, "detail must not be null"));
        this.code = Objects.requireNonNull(code, "code must not be null");
        this.fieldErrors = fieldErrors == null ? List.of() : List.copyOf(fieldErrors);
    }

    public ErrorCode getCode() {
        return code;
    }

    public HttpStatus getHttpStatus() {
        return code.httpStatus();
    }

    public List<FieldValidationError> getFieldErrors() {
        return fieldErrors;
    }

    public static ApiException notFound(String detail) {
        return new ApiException(ErrorCode.RESOURCE_NOT_FOUND, detail);
    }

    public static ApiException forbidden(String detail) {
        return new ApiException(ErrorCode.FORBIDDEN, detail);
    }

    public static ApiException conflict(ErrorCode code, String detail) {
        return new ApiException(code, detail);
    }

    public static ApiException validation(String detail, List<FieldValidationError> errors) {
        return new ApiException(ErrorCode.VALIDATION_FAILED, detail, errors);
    }
}
