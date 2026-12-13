package com.mehmetatakankilic.taskmanagement.domain.workspace;

/**
 * Workspace-scoped role of a member.
 * Mirrors {@code workspace_members.role} CHECK constraint.
 */
public enum WorkspaceRole {
    OWNER,
    ADMIN,
    MEMBER
}
