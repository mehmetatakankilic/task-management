package com.mehmetatakankilic.taskmanagement.domain.identity;

/**
 * Platform-level role of a global user account.
 * Mirrors {@code users.platform_role} CHECK constraint.
 */
public enum PlatformRole {
    USER,
    PLATFORM_ADMIN
}
