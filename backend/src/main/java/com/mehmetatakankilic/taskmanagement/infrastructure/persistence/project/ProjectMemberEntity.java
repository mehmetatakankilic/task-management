package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project;

import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * JPA entity mapped to the {@code project_members} table.
 * Each row represents a project membership period linked to a workspace membership.
 */
@Entity
@Table(name = "project_members")
public class ProjectMemberEntity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "workspace_id", nullable = false, updatable = false)
    private UUID workspaceId;

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "workspace_member_id", nullable = false, updatable = false)
    private UUID workspaceMemberId;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 24)
    private ProjectRole role;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 10)
    private ProjectMemberStatus status;

    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt;

    @Column(name = "removed_at")
    private Instant removedAt;

    protected ProjectMemberEntity() {
        // Required by JPA
    }

    public ProjectMemberEntity(
            UUID id,
            UUID workspaceId,
            UUID projectId,
            UUID workspaceMemberId,
            ProjectRole role,
            ProjectMemberStatus status,
            Instant joinedAt,
            Instant removedAt
    ) {
        this.id = Objects.requireNonNull(id, "id must not be null");
        this.workspaceId = Objects.requireNonNull(workspaceId, "workspaceId must not be null");
        this.projectId = Objects.requireNonNull(projectId, "projectId must not be null");
        this.workspaceMemberId = Objects.requireNonNull(workspaceMemberId, "workspaceMemberId must not be null");
        this.role = Objects.requireNonNull(role, "role must not be null");
        this.status = Objects.requireNonNull(status, "status must not be null");
        this.joinedAt = Objects.requireNonNull(joinedAt, "joinedAt must not be null");
        this.removedAt = removedAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getWorkspaceId() {
        return workspaceId;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public UUID getWorkspaceMemberId() {
        return workspaceMemberId;
    }

    public ProjectRole getRole() {
        return role;
    }

    public void setRole(ProjectRole role) {
        this.role = Objects.requireNonNull(role, "role must not be null");
    }

    public ProjectMemberStatus getStatus() {
        return status;
    }

    public void setStatus(ProjectMemberStatus status) {
        this.status = Objects.requireNonNull(status, "status must not be null");
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }

    public Instant getRemovedAt() {
        return removedAt;
    }

    public void setRemovedAt(Instant removedAt) {
        this.removedAt = removedAt;
    }
}
