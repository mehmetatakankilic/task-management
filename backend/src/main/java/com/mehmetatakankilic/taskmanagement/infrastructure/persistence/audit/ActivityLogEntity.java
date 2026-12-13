package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit;

import com.mehmetatakankilic.taskmanagement.domain.audit.AuditScope;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * JPA entity mapped to the {@code activity_logs} table.
 * Append-only, scope-isolated audit log entry written within the caller's business transaction.
 */
@Entity
@Table(name = "activity_logs")
public class ActivityLogEntity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(name = "scope", nullable = false, updatable = false, length = 12)
    private AuditScope scope;

    @Column(name = "workspace_id", updatable = false)
    private UUID workspaceId;

    @Column(name = "project_id", updatable = false)
    private UUID projectId;

    @Column(name = "actor_user_id", updatable = false)
    private UUID actorUserId;

    @Column(name = "action", nullable = false, updatable = false, length = 80)
    private String action;

    @Column(name = "entity_type", nullable = false, updatable = false, length = 50)
    private String entityType;

    @Column(name = "entity_id", updatable = false)
    private UUID entityId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "details", nullable = false, updatable = false, columnDefinition = "jsonb")
    private Map<String, Object> details;

    @Column(name = "occurred_at", nullable = false, updatable = false)
    private Instant occurredAt;

    protected ActivityLogEntity() {
        // Required by JPA
    }

    public ActivityLogEntity(
            UUID id,
            AuditScope scope,
            UUID workspaceId,
            UUID projectId,
            UUID actorUserId,
            String action,
            String entityType,
            UUID entityId,
            Map<String, Object> details,
            Instant occurredAt
    ) {
        this.id = Objects.requireNonNull(id, "id must not be null");
        this.scope = Objects.requireNonNull(scope, "scope must not be null");
        this.workspaceId = workspaceId;
        this.projectId = projectId;
        this.actorUserId = actorUserId;
        this.action = Objects.requireNonNull(action, "action must not be null");
        this.entityType = Objects.requireNonNull(entityType, "entityType must not be null");
        this.entityId = entityId;
        this.details = details == null ? new LinkedHashMap<>() : new LinkedHashMap<>(details);
        this.occurredAt = Objects.requireNonNull(occurredAt, "occurredAt must not be null");
    }

    public UUID getId() {
        return id;
    }

    public AuditScope getScope() {
        return scope;
    }

    public UUID getWorkspaceId() {
        return workspaceId;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public UUID getActorUserId() {
        return actorUserId;
    }

    public String getAction() {
        return action;
    }

    public String getEntityType() {
        return entityType;
    }

    public UUID getEntityId() {
        return entityId;
    }

    public Map<String, Object> getDetails() {
        return details == null ? Collections.emptyMap() : Collections.unmodifiableMap(details);
    }

    public Instant getOccurredAt() {
        return occurredAt;
    }
}
