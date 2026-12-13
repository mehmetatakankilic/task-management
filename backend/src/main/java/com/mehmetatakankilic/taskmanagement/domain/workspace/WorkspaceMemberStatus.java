package com.mehmetatakankilic.taskmanagement.domain.workspace;

/**
 * Lifecycle status of a workspace membership period.
 * Mirrors {@code workspace_members.status} CHECK constraint.
 */
public enum WorkspaceMemberStatus {
    ACTIVE,
    REMOVED
}
