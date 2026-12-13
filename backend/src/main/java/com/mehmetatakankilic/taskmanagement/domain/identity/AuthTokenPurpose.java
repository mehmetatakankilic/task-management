package com.mehmetatakankilic.taskmanagement.domain.identity;

/**
 * Purpose of a single-use authentication token.
 * Mirrors {@code auth_tokens.purpose} CHECK constraint.
 */
public enum AuthTokenPurpose {
    EMAIL_VERIFY,
    PASSWORD_RESET
}
