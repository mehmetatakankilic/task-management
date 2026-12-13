package com.mehmetatakankilic.taskmanagement.application.audit;

import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.domain.audit.AuditScope;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit.ActivityLogEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit.ActivityLogRepository;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class AuditQueryService {

    private final ActivityLogRepository activityLogRepository;
    private final AuthorizationService authorizationService;

    public AuditQueryService(
            ActivityLogRepository activityLogRepository,
            AuthorizationService authorizationService
    ) {
        this.activityLogRepository = activityLogRepository;
        this.authorizationService = authorizationService;
    }

    public PageResponse<ActivityLogEntity> listWorkspaceAudit(
            AuthenticatedUser actor,
            UUID workspaceId,
            Pageable pageable
    ) {
        authorizationService.requireWorkspacePermission(actor, workspaceId, Permission.WORKSPACE_AUDIT_VIEW);
        return PageResponse.from(activityLogRepository.findByScopeAndWorkspaceIdOrderByOccurredAtDesc(
                AuditScope.WORKSPACE, workspaceId, pageable
        ));
    }

    public PageResponse<ActivityLogEntity> listProjectAudit(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            Pageable pageable
    ) {
        authorizationService.requireProjectPermission(actor, workspaceId, projectId, Permission.PROJECT_AUDIT_VIEW);
        return PageResponse.from(activityLogRepository.findByScopeAndWorkspaceIdAndProjectIdOrderByOccurredAtDesc(
                AuditScope.PROJECT, workspaceId, projectId, pageable
        ));
    }

    public PageResponse<ActivityLogEntity> listPlatformAudit(AuthenticatedUser actor, Pageable pageable) {
        authorizationService.requirePlatformAdmin(actor);
        return PageResponse.from(activityLogRepository.findByScopeOrderByOccurredAtDesc(AuditScope.PLATFORM, pageable));
    }
}
