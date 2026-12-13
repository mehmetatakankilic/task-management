package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * JPA entity mapped to the {@code workspace_settings} table (1:1 with {@code workspaces}).
 */
@Entity
@Table(name = "workspace_settings")
public class WorkspaceSettingsEntity {

    @Id
    @Column(name = "workspace_id", nullable = false, updatable = false)
    private UUID workspaceId;

    @Column(name = "allow_external_project_invitations", nullable = false)
    private boolean allowExternalProjectInvitations;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected WorkspaceSettingsEntity() {
        // Required by JPA
    }

    public WorkspaceSettingsEntity(
            UUID workspaceId,
            boolean allowExternalProjectInvitations,
            Instant updatedAt
    ) {
        this.workspaceId = Objects.requireNonNull(workspaceId, "workspaceId must not be null");
        this.allowExternalProjectInvitations = allowExternalProjectInvitations;
        this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt must not be null");
    }

    public UUID getWorkspaceId() {
        return workspaceId;
    }

    public boolean isAllowExternalProjectInvitations() {
        return allowExternalProjectInvitations;
    }

    public void setAllowExternalProjectInvitations(boolean allowExternalProjectInvitations) {
        this.allowExternalProjectInvitations = allowExternalProjectInvitations;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt must not be null");
    }
}
