package com.mehmetatakankilic.taskmanagement.api.audit;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditQueryService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.domain.audit.AuditScope;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit.ActivityLogEntity;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class AuditController {

    private final AuditQueryService auditQueryService;

    public AuditController(AuditQueryService auditQueryService) {
        this.auditQueryService = auditQueryService;
    }

    public record AuditEntryResponse(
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
        public static AuditEntryResponse from(ActivityLogEntity e) {
            return new AuditEntryResponse(
                    e.getId(), e.getScope(), e.getWorkspaceId(), e.getProjectId(),
                    e.getActorUserId(), e.getAction(), e.getEntityType(), e.getEntityId(),
                    e.getDetails(), e.getOccurredAt()
            );
        }
    }

    @GetMapping("/workspaces/{workspaceId}/audit")
    public PageResponse<AuditEntryResponse> listWorkspaceAudit(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = auditQueryService.listWorkspaceAudit(actor, workspaceId, PageRequest.of(Math.max(page, 0), safeSize));
        return mapPage(result);
    }

    @GetMapping("/workspaces/{workspaceId}/projects/{projectId}/audit")
    public PageResponse<AuditEntryResponse> listProjectAudit(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = auditQueryService.listProjectAudit(
                actor, workspaceId, projectId, PageRequest.of(Math.max(page, 0), safeSize)
        );
        return mapPage(result);
    }

    @GetMapping("/platform/audit")
    public PageResponse<AuditEntryResponse> listPlatformAudit(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = auditQueryService.listPlatformAudit(actor, PageRequest.of(Math.max(page, 0), safeSize));
        return mapPage(result);
    }

    private PageResponse<AuditEntryResponse> mapPage(PageResponse<ActivityLogEntity> result) {
        return new PageResponse<>(
                result.items().stream().map(AuditEntryResponse::from).toList(),
                result.page(), result.size(), result.totalElements(), result.totalPages()
        );
    }
}
