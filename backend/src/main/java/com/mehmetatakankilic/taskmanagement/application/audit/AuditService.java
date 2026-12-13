package com.mehmetatakankilic.taskmanagement.application.audit;

import com.mehmetatakankilic.taskmanagement.domain.audit.AuditScope;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit.ActivityLogEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit.ActivityLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Map;
import java.util.UUID;

/**
 * Writes immutable, scope-isolated audit log entries within the caller's business transaction.
 */
@Service
public class AuditService {

    private final ActivityLogRepository activityLogRepository;
    private final Clock clock;

    public AuditService(ActivityLogRepository activityLogRepository, Clock clock) {
        this.activityLogRepository = activityLogRepository;
        this.clock = clock;
    }

    @Transactional
    public void recordPlatform(UUID actorUserId, String action, String entityType, UUID entityId, Map<String, Object> details) {
        save(AuditScope.PLATFORM, null, null, actorUserId, action, entityType, entityId, details);
    }

    @Transactional
    public void recordWorkspace(
            UUID workspaceId,
            UUID actorUserId,
            String action,
            String entityType,
            UUID entityId,
            Map<String, Object> details
    ) {
        save(AuditScope.WORKSPACE, workspaceId, null, actorUserId, action, entityType, entityId, details);
    }

    @Transactional
    public void recordProject(
            UUID workspaceId,
            UUID projectId,
            UUID actorUserId,
            String action,
            String entityType,
            UUID entityId,
            Map<String, Object> details
    ) {
        save(AuditScope.PROJECT, workspaceId, projectId, actorUserId, action, entityType, entityId, details);
    }

    private void save(
            AuditScope scope,
            UUID workspaceId,
            UUID projectId,
            UUID actorUserId,
            String action,
            String entityType,
            UUID entityId,
            Map<String, Object> details
    ) {
        ActivityLogEntity entry = new ActivityLogEntity(
                UUID.randomUUID(),
                scope,
                workspaceId,
                projectId,
                actorUserId,
                action,
                entityType,
                entityId,
                details == null ? Map.of() : details,
                clock.instant()
        );
        activityLogRepository.save(entry);
    }
}
