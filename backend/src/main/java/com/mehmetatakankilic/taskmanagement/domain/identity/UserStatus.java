package com.mehmetatakankilic.taskmanagement.domain.identity;

/**
 * Lifecycle status of a global user account.
 * Mirrors {@code users.status} CHECK constraint.
 */
public enum UserStatus {
    UNVERIFIED,
    ACTIVE,
    SUSPENDED
}
