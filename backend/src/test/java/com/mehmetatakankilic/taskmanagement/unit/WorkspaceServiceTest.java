package com.mehmetatakankilic.taskmanagement.unit;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.WorkspaceAccess;
import com.mehmetatakankilic.taskmanagement.application.workspace.WorkspaceService;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsRepository;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link WorkspaceService}:
 * workspace creation, single-owner transfer flush ordering, last-owner leave guard,
 * and IN_REVIEW task blocking on workspace member removal.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("WorkspaceService — Tenant Lifecycle & Ownership Transfer Unit Tests")
class WorkspaceServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-15T20:00:00Z");

    @Mock
    private WorkspaceRepository workspaceRepository;

    @Mock
    private WorkspaceSettingsRepository workspaceSettingsRepository;

    @Mock
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Mock
    private ProjectMemberRepository projectMemberRepository;

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuthorizationService authorizationService;

    @Mock
    private AuditService auditService;

    private WorkspaceService workspaceService;

    @BeforeEach
    void setUp() {
        workspaceService = new WorkspaceService(
                workspaceRepository,
                workspaceSettingsRepository,
                workspaceMemberRepository,
                projectMemberRepository,
                taskRepository,
                userRepository,
                authorizationService,
                auditService,
                Clock.fixed(NOW, ZoneOffset.UTC)
        );
    }

    private static AuthenticatedUser actor(String email) {
        return new AuthenticatedUser(
                UUID.randomUUID(), email, "Test User", PlatformRole.USER, UUID.randomUUID(), NOW.plusSeconds(3600)
        );
    }

    @Test
    @DisplayName("createWorkspace creates workspace, default settings, and OWNER membership")
    void createWorkspaceInitializesSettingsAndOwner() {
        AuthenticatedUser meltem = actor("meltem@example.com");

        WorkspaceService.WorkspaceSummary summary = workspaceService.createWorkspace(meltem, "  3G Vakfi  ");

        assertThat(summary.workspace().getName()).isEqualTo("3G Vakfi");
        assertThat(summary.myRole()).isEqualTo(WorkspaceRole.OWNER);
        verify(workspaceRepository).save(any(WorkspaceEntity.class));
        verify(workspaceSettingsRepository).save(any(WorkspaceSettingsEntity.class));
        verify(workspaceMemberRepository).save(any(WorkspaceMemberEntity.class));
    }

    @Test
    @DisplayName("transferOwnership flushes old OWNER demotion BEFORE promoting target (V2 unique index safe)")
    void transferOwnershipFlushesDemotionBeforePromotion() {
        UUID wsId = UUID.randomUUID();
        AuthenticatedUser meltem = actor("meltem@example.com");
        WorkspaceEntity ws = new WorkspaceEntity(wsId, "3G Vakfi", meltem.userId(), NOW, NOW);
        WorkspaceMemberEntity oldOwner = new WorkspaceMemberEntity(
                UUID.randomUUID(), wsId, meltem.userId(), WorkspaceRole.OWNER, WorkspaceMemberStatus.ACTIVE, NOW, null
        );
        WorkspaceMemberEntity ilker = new WorkspaceMemberEntity(
                UUID.randomUUID(), wsId, UUID.randomUUID(), WorkspaceRole.ADMIN, WorkspaceMemberStatus.ACTIVE, NOW, null
        );

        when(authorizationService.requireWorkspacePermission(meltem, wsId, Permission.WORKSPACE_OWNERSHIP_TRANSFER))
                .thenReturn(new WorkspaceAccess(ws, oldOwner));
        when(workspaceRepository.findByIdForUpdate(wsId)).thenReturn(Optional.of(ws));
        when(workspaceMemberRepository.findByIdAndWorkspaceId(ilker.getId(), wsId)).thenReturn(Optional.of(ilker));

        workspaceService.transferOwnership(meltem, wsId, ilker.getId());

        assertThat(oldOwner.getRole()).isEqualTo(WorkspaceRole.ADMIN);
        assertThat(ilker.getRole()).isEqualTo(WorkspaceRole.OWNER);

        InOrder order = inOrder(workspaceMemberRepository);
        order.verify(workspaceMemberRepository).saveAndFlush(oldOwner);
        order.verify(workspaceMemberRepository).save(ilker);
    }

    @Test
    @DisplayName("leaveWorkspace blocks the last active OWNER with 409 INVALID_STATE")
    void leaveWorkspaceBlocksLastOwner() {
        UUID wsId = UUID.randomUUID();
        AuthenticatedUser meltem = actor("meltem@example.com");
        WorkspaceEntity ws = new WorkspaceEntity(wsId, "3G Vakfi", meltem.userId(), NOW, NOW);
        WorkspaceMemberEntity owner = new WorkspaceMemberEntity(
                UUID.randomUUID(), wsId, meltem.userId(), WorkspaceRole.OWNER, WorkspaceMemberStatus.ACTIVE, NOW, null
        );

        when(authorizationService.requireWorkspaceMember(meltem, wsId))
                .thenReturn(new WorkspaceAccess(ws, owner));
        when(workspaceRepository.findByIdForUpdate(wsId)).thenReturn(Optional.of(ws));
        when(workspaceMemberRepository.countByWorkspaceIdAndRoleAndStatus(
                wsId, WorkspaceRole.OWNER, WorkspaceMemberStatus.ACTIVE))
                .thenReturn(1L);

        assertThatThrownBy(() -> workspaceService.leaveWorkspace(meltem, wsId))
                .isInstanceOf(ApiException.class)
                .extracting("code")
                .isEqualTo(ErrorCode.INVALID_STATE);
    }

    @Test
    @DisplayName("removeMember blocks removal when target has an IN_REVIEW task in any project")
    void removeMemberBlocksWhenInReviewTaskExists() {
        UUID wsId = UUID.randomUUID();
        AuthenticatedUser meltem = actor("meltem@example.com");
        WorkspaceEntity ws = new WorkspaceEntity(wsId, "3G Vakfi", meltem.userId(), NOW, NOW);
        WorkspaceMemberEntity owner = new WorkspaceMemberEntity(
                UUID.randomUUID(), wsId, meltem.userId(), WorkspaceRole.OWNER, WorkspaceMemberStatus.ACTIVE, NOW, null
        );
        WorkspaceMemberEntity enes = new WorkspaceMemberEntity(
                UUID.randomUUID(), wsId, UUID.randomUUID(), WorkspaceRole.MEMBER, WorkspaceMemberStatus.ACTIVE, NOW, null
        );
        ProjectMemberEntity enesInClimate = new ProjectMemberEntity(
                UUID.randomUUID(), wsId, UUID.randomUUID(), enes.getId(), ProjectRole.DEVELOPER,
                ProjectMemberStatus.ACTIVE, NOW, null
        );

        when(authorizationService.requireWorkspacePermission(meltem, wsId, Permission.WORKSPACE_MEMBER_REMOVE))
                .thenReturn(new WorkspaceAccess(ws, owner));
        when(workspaceRepository.findByIdForUpdate(wsId)).thenReturn(Optional.of(ws));
        when(workspaceMemberRepository.findByIdAndWorkspaceId(enes.getId(), wsId)).thenReturn(Optional.of(enes));
        when(projectMemberRepository.findByWorkspaceMemberIdAndStatus(enes.getId(), ProjectMemberStatus.ACTIVE))
                .thenReturn(List.of(enesInClimate));
        when(taskRepository.existsByAssigneeMemberIdAndStatusIn(
                enesInClimate.getId(), List.of(TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW)))
                .thenReturn(true);

        assertThatThrownBy(() -> workspaceService.removeMember(meltem, wsId, enes.getId()))
                .isInstanceOf(ApiException.class)
                .extracting("code")
                .isEqualTo(ErrorCode.INVALID_STATE);
    }
}
