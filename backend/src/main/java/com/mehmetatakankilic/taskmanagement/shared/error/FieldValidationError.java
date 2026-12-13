package com.mehmetatakankilic.taskmanagement.shared.error;

/**
 * Field-level validation error included in RFC 9457 ProblemDetail {@code errors} extension.
 */
public record FieldValidationError(String field, String message) {
}
