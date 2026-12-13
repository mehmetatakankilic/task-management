package com.mehmetatakankilic.taskmanagement.domain.project;

/**
 * Lifecycle status of a project membership period.
 * Mirrors {@code project_members.status} CHECK constraint.
 */
public enum ProjectMemberStatus {
    ACTIVE,
    REMOVED
}
