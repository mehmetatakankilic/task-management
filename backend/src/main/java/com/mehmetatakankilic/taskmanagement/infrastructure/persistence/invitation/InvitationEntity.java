package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.invitation;

import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationDeliveryStatus;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationScope;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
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
 * JPA entity mapped to the {@code invitations} table.
 * Single-use email invitation targeting either a workspace or a project.
 */
@Entity
@Table(name = "invitations")
public class InvitationEntity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "workspace_id", nullable = false, updatable = false)
    private UUID workspaceId;

    @Column(name = "project_id", updatable = false)
    private UUID projectId;

    @Enumerated(EnumType.STRING)
    @Column(name = "scope", nullable = false, updatable = false, length = 12)
    private InvitationScope scope;

    @Column(name = "email", nullable = false, updatable = false, length = 254)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(name = "workspace_role", updatable = false, length = 16)
    private WorkspaceRole workspaceRole;

    @Enumerated(EnumType.STRING)
    @Column(name = "project_role", updatable = false, length = 24)
    private ProjectRole projectRole;

    @Column(name = "invited_by_member_id", nullable = false, updatable = false)
    private UUID invitedByMemberId;

    @Column(name = "token_hash", nullable = false, unique = true, updatable = false, columnDefinition = "text")
    private String tokenHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 10)
    private InvitationStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "delivery_status", nullable = false, length = 12)
    private InvitationDeliveryStatus deliveryStatus;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false, updatable = false)
    private Instant expiresAt;

    @Column(name = "accepted_at")
    private Instant acceptedAt;

    @Column(name = "accepted_by_user_id")
    private UUID acceptedByUserId;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    protected InvitationEntity() {
        // Required by JPA
    }

    public InvitationEntity(
            UUID id,
            UUID workspaceId,
            UUID projectId,
            InvitationScope scope,
            String email,
            WorkspaceRole workspaceRole,
            ProjectRole projectRole,
            UUID invitedByMemberId,
            String tokenHash,
            InvitationStatus status,
            InvitationDeliveryStatus deliveryStatus,
            Instant createdAt,
            Instant expiresAt
    ) {
        this.id = Objects.requireNonNull(id, "id must not be null");
        this.workspaceId = Objects.requireNonNull(workspaceId, "workspaceId must not be null");
        this.projectId = projectId;
        this.scope = Objects.requireNonNull(scope, "scope must not be null");
        this.email = Objects.requireNonNull(email, "email must not be null");
        this.workspaceRole = workspaceRole;
        this.projectRole = projectRole;
        this.invitedByMemberId = Objects.requireNonNull(invitedByMemberId, "invitedByMemberId must not be null");
        this.tokenHash = Objects.requireNonNull(tokenHash, "tokenHash must not be null");
        this.status = Objects.requireNonNull(status, "status must not be null");
        this.deliveryStatus = Objects.requireNonNull(deliveryStatus, "deliveryStatus must not be null");
        this.createdAt = Objects.requireNonNull(createdAt, "createdAt must not be null");
        this.expiresAt = Objects.requireNonNull(expiresAt, "expiresAt must not be null");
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

    public InvitationScope getScope() {
        return scope;
    }

    public String getEmail() {
        return email;
    }

    public WorkspaceRole getWorkspaceRole() {
        return workspaceRole;
    }

    public ProjectRole getProjectRole() {
        return projectRole;
    }

    public UUID getInvitedByMemberId() {
        return invitedByMemberId;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public InvitationStatus getStatus() {
        return status;
    }

    public void setStatus(InvitationStatus status) {
        this.status = Objects.requireNonNull(status, "status must not be null");
    }

    public InvitationDeliveryStatus getDeliveryStatus() {
        return deliveryStatus;
    }

    public void setDeliveryStatus(InvitationDeliveryStatus deliveryStatus) {
        this.deliveryStatus = Objects.requireNonNull(deliveryStatus, "deliveryStatus must not be null");
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getAcceptedAt() {
        return acceptedAt;
    }

    public void setAcceptedAt(Instant acceptedAt) {
        this.acceptedAt = acceptedAt;
    }

    public UUID getAcceptedByUserId() {
        return acceptedByUserId;
    }

    public void setAcceptedByUserId(UUID acceptedByUserId) {
        this.acceptedByUserId = acceptedByUserId;
    }

    public Instant getRevokedAt() {
        return revokedAt;
    }

    public void setRevokedAt(Instant revokedAt) {
        this.revokedAt = revokedAt;
    }
}
