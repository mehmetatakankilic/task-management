package com.mehmetatakankilic.taskmanagement.domain.project;

/**
 * Project-scoped role of a member.
 * Mirrors {@code project_members.role} CHECK constraint.
 */
public enum ProjectRole {
    PROJECT_ADMIN,
    PROJECT_MANAGER,
    TECH_LEAD,
    DEVELOPER,
    VIEWER
}
