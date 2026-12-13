package com.mehmetatakankilic.taskmanagement.domain.audit;

/**
 * Authorization scope of an immutable activity log entry.
 * Mirrors {@code activity_logs.scope} CHECK constraint.
 */
public enum AuditScope {
    PLATFORM,
    WORKSPACE,
    PROJECT
}
