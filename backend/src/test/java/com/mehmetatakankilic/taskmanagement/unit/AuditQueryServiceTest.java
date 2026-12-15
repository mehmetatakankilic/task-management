package com.mehmetatakankilic.taskmanagement.unit;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditQueryService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.domain.audit.AuditScope;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit.ActivityLogRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link AuditQueryService}:
 * verifies strict scope isolation across PLATFORM, WORKSPACE, and PROJECT audit queries.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AuditQueryService — Scope Isolation Unit Tests")
class AuditQueryServiceTest {

    @Mock
    private ActivityLogRepository activityLogRepository;

    @Mock
    private AuthorizationService authorizationService;

    @InjectMocks
    private AuditQueryService auditQueryService;

    private static AuthenticatedUser actor(PlatformRole role) {
        return new AuthenticatedUser(
                UUID.randomUUID(), "user@example.com", "User", role, UUID.randomUUID(), Instant.now().plusSeconds(3600)
        );
    }

    @Test
    @DisplayName("listWorkspaceAudit enforces WORKSPACE_AUDIT_VIEW and queries only WORKSPACE scope")
    void workspaceAuditScoped() {
        AuthenticatedUser owner = actor(PlatformRole.USER);
        UUID wsId = UUID.randomUUID();
        PageRequest pageable = PageRequest.of(0, 20);

        when(activityLogRepository.findByScopeAndWorkspaceIdOrderByOccurredAtDesc(AuditScope.WORKSPACE, wsId, pageable))
                .thenReturn(new PageImpl<>(List.of(), pageable, 0));

        auditQueryService.listWorkspaceAudit(owner, wsId, pageable);

        verify(authorizationService).requireWorkspacePermission(owner, wsId, Permission.WORKSPACE_AUDIT_VIEW);
        verify(activityLogRepository).findByScopeAndWorkspaceIdOrderByOccurredAtDesc(AuditScope.WORKSPACE, wsId, pageable);
    }

    @Test
    @DisplayName("listProjectAudit enforces PROJECT_AUDIT_VIEW and queries only PROJECT scope")
    void projectAuditScoped() {
        AuthenticatedUser pm = actor(PlatformRole.USER);
        UUID wsId = UUID.randomUUID();
        UUID projId = UUID.randomUUID();
        PageRequest pageable = PageRequest.of(0, 20);

        when(activityLogRepository.findByScopeAndWorkspaceIdAndProjectIdOrderByOccurredAtDesc(
                AuditScope.PROJECT, wsId, projId, pageable))
                .thenReturn(new PageImpl<>(List.of(), pageable, 0));

        auditQueryService.listProjectAudit(pm, wsId, projId, pageable);

        verify(authorizationService).requireProjectPermission(pm, wsId, projId, Permission.PROJECT_AUDIT_VIEW);
        verify(activityLogRepository).findByScopeAndWorkspaceIdAndProjectIdOrderByOccurredAtDesc(
                AuditScope.PROJECT, wsId, projId, pageable);
    }

    @Test
    @DisplayName("listPlatformAudit enforces PLATFORM_ADMIN and queries only PLATFORM scope")
    void platformAuditScoped() {
        AuthenticatedUser admin = actor(PlatformRole.PLATFORM_ADMIN);
        PageRequest pageable = PageRequest.of(0, 20);

        when(activityLogRepository.findByScopeOrderByOccurredAtDesc(AuditScope.PLATFORM, pageable))
                .thenReturn(new PageImpl<>(List.of(), pageable, 0));

        auditQueryService.listPlatformAudit(admin, pageable);

        verify(authorizationService).requirePlatformAdmin(admin);
        verify(activityLogRepository).findByScopeOrderByOccurredAtDesc(AuditScope.PLATFORM, pageable);
    }
}
