package com.mehmetatakankilic.taskmanagement.application.authorization;

/**
 * Fine-grained permission keys matching {@code docs/architecture/rbac-permission-matrix.md}.
 */
public enum Permission {
    // Platform scope
    PLATFORM_OPERATIONS_VIEW,
    PLATFORM_ACCOUNT_STATUS_MANAGE,
    PLATFORM_AUDIT_VIEW,

    // Workspace scope
    WORKSPACE_VIEW,
    WORKSPACE_SETTINGS_UPDATE,
    WORKSPACE_MEMBERS_MANAGE,
    WORKSPACE_OWNERSHIP_TRANSFER,
    WORKSPACE_MEMBER_REMOVE,
    WORKSPACE_INVITE,
    WORKSPACE_INVITATION_MANAGE,
    WORKSPACE_AUDIT_VIEW,
    PROJECT_CREATE,
    PROJECT_METADATA_LIST,

    // Project scope (management — also accessible to Workspace OWNER/ADMIN where explicit)
    PROJECT_MEMBER_INVITE,
    PROJECT_INVITATION_MANAGE,
    PROJECT_MEMBER_ADD,
    PROJECT_MEMBER_ROLE_UPDATE,
    PROJECT_MEMBER_REMOVE,

    // Project scope (private content — requires active Project membership)
    PROJECT_VIEW,
    PROJECT_SETTINGS_UPDATE,
    PROJECT_PERMISSIONS_UPDATE,
    TASK_CREATE,
    TASK_ASSIGN,
    TASK_VIEW,
    TASK_CLAIM,
    TASK_START,
    TASK_UPDATE_METADATA,
    TASK_PROGRESS_NOTE,
    TASK_TECHNICAL_INFO,
    TASK_RELEASE_OWN,
    TASK_RELEASE_MANAGED,
    TASK_SUBMIT,
    REVIEW_QUEUE_VIEW,
    TASK_APPROVE,
    TASK_REQUEST_REVISION,
    SUBMISSION_HISTORY_VIEW,
    PROJECT_AUDIT_VIEW
}
