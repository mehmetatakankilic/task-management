package com.mehmetatakankilic.taskmanagement.unit;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.application.project.ProjectService;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskPriority;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskType;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberRepository;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link ProjectService} hardening invariants:
 * roster visibility for project members, FOR UPDATE lock on admin removal/leave,
 * IN_REVIEW task blocking, and automatic TODO unassignment on member removal.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("ProjectService — Membership & Hardening Unit Tests")
class ProjectServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-15T20:00:00Z");

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private ProjectSettingsRepository projectSettingsRepository;

    @Mock
    private ProjectMemberRepository projectMemberRepository;

    @Mock
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuthorizationService authorizationService;

    @Mock
    private AuditService auditService;

    private ProjectService projectService;

    @BeforeEach
    void setUp() {
        projectService = new ProjectService(
                projectRepository,
                projectSettingsRepository,
                projectMemberRepository,
                workspaceMemberRepository,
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

    private static ProjectAccess access(
            UUID wsId,
            UUID projId,
            AuthenticatedUser actor,
            WorkspaceRole wsRole,
            ProjectRole projRole
    ) {
        WorkspaceEntity ws = new WorkspaceEntity(wsId, "3G Vakfi", actor.userId(), NOW, NOW);
        WorkspaceMemberEntity wm = new WorkspaceMemberEntity(
                UUID.randomUUID(), wsId, actor.userId(), wsRole, WorkspaceMemberStatus.ACTIVE, NOW, null
        );
        ProjectEntity project = new ProjectEntity(
                projId, wsId, "CLIMATE", "Climate Together", "Desc", null, "main", 1L, wm.getId(), NOW, NOW
        );
        ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
        ProjectMemberEntity pm = new ProjectMemberEntity(
                UUID.randomUUID(), wsId, projId, wm.getId(), projRole, ProjectMemberStatus.ACTIVE, NOW, null
        );
        return new ProjectAccess(ws, wm, project, settings, pm);
    }

    @Test
    @DisplayName("listMembers uses requireProjectMembersView so active developers can view project roster")
    void listMembersUsesRosterViewPermission() {
        UUID wsId = UUID.randomUUID();
        UUID projId = UUID.randomUUID();
        AuthenticatedUser dev = actor("enes@example.com");
        PageRequest pageable = PageRequest.of(0, 25);

        when(projectMemberRepository.findByWorkspaceIdAndProjectIdAndStatus(
                wsId, projId, ProjectMemberStatus.ACTIVE, pageable))
                .thenReturn(new PageImpl<>(List.of(), pageable, 0));
        when(workspaceMemberRepository.findAllById(List.of())).thenReturn(List.of());
        when(userRepository.findAllById(List.of())).thenReturn(List.of());

        projectService.listMembers(dev, wsId, projId, pageable);

        verify(authorizationService).requireProjectMembersView(dev, wsId, projId);
    }

    @Test
    @DisplayName("removeMember blocks removal when target has an IN_REVIEW task (409 INVALID_STATE)")
    void removeMemberBlockedWhenInReviewTaskExists() {
        UUID wsId = UUID.randomUUID();
        UUID projId = UUID.randomUUID();
        AuthenticatedUser admin = actor("meltem@example.com");
        ProjectAccess adminAccess = access(wsId, projId, admin, WorkspaceRole.OWNER, ProjectRole.PROJECT_ADMIN);
        ProjectMemberEntity target = new ProjectMemberEntity(
                UUID.randomUUID(), wsId, projId, UUID.randomUUID(), ProjectRole.DEVELOPER,
                ProjectMemberStatus.ACTIVE, NOW, null
        );

        when(authorizationService.requireProjectPermission(admin, wsId, projId, Permission.PROJECT_MEMBER_REMOVE))
                .thenReturn(adminAccess);
        when(projectRepository.findByIdAndWorkspaceIdForUpdate(projId, wsId))
                .thenReturn(Optional.of(adminAccess.project()));
        when(projectMemberRepository.findByIdAndWorkspaceIdAndProjectId(target.getId(), wsId, projId))
                .thenReturn(Optional.of(target));
        when(taskRepository.existsByAssigneeMemberIdAndStatusIn(
                target.getId(), List.of(TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW)))
                .thenReturn(true);

        assertThatThrownBy(() -> projectService.removeMember(admin, wsId, projId, target.getId()))
                .isInstanceOf(ApiException.class)
                .extracting("code")
                .isEqualTo(ErrorCode.INVALID_STATE);
    }

    @Test
    @DisplayName("removeMember acquires FOR UPDATE lock and unassigns member's TODO tasks automatically")
    void removeMemberUnassignsTodoTasksAndLocksProject() {
        UUID wsId = UUID.randomUUID();
        UUID projId = UUID.randomUUID();
        AuthenticatedUser admin = actor("meltem@example.com");
        ProjectAccess adminAccess = access(wsId, projId, admin, WorkspaceRole.OWNER, ProjectRole.PROJECT_ADMIN);
        ProjectMemberEntity target = new ProjectMemberEntity(
                UUID.randomUUID(), wsId, projId, UUID.randomUUID(), ProjectRole.DEVELOPER,
                ProjectMemberStatus.ACTIVE, NOW, null
        );
        TaskEntity todoTask = new TaskEntity(
                UUID.randomUUID(), wsId, projId, 1L, "Open TODO", "Desc",
                TaskType.SOFTWARE, TaskPriority.MEDIUM, TaskStatus.TODO,
                adminAccess.projectMember().getId(), target.getId(),
                null, "main", null, null, NOW, NOW
        );

        when(authorizationService.requireProjectPermission(admin, wsId, projId, Permission.PROJECT_MEMBER_REMOVE))
                .thenReturn(adminAccess);
        when(projectRepository.findByIdAndWorkspaceIdForUpdate(projId, wsId))
                .thenReturn(Optional.of(adminAccess.project()));
        when(projectMemberRepository.findByIdAndWorkspaceIdAndProjectId(target.getId(), wsId, projId))
                .thenReturn(Optional.of(target));
        when(taskRepository.existsByAssigneeMemberIdAndStatusIn(
                target.getId(), List.of(TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW)))
                .thenReturn(false);
        when(taskRepository.findByAssigneeMemberIdAndStatus(target.getId(), TaskStatus.TODO))
                .thenReturn(List.of(todoTask));

        projectService.removeMember(admin, wsId, projId, target.getId());

        assertThat(todoTask.getAssigneeMemberId()).isNull();
        assertThat(target.getStatus()).isEqualTo(ProjectMemberStatus.REMOVED);
        verify(projectRepository).findByIdAndWorkspaceIdForUpdate(projId, wsId);
        verify(taskRepository).saveAll(List.of(todoTask));
    }

    @Test
    @DisplayName("leaveProject acquires FOR UPDATE lock and blocks the last active PROJECT_ADMIN")
    void leaveProjectBlocksLastProjectAdminWithLock() {
        UUID wsId = UUID.randomUUID();
        UUID projId = UUID.randomUUID();
        AuthenticatedUser admin = actor("meltem@example.com");
        ProjectAccess adminAccess = access(wsId, projId, admin, WorkspaceRole.OWNER, ProjectRole.PROJECT_ADMIN);

        when(authorizationService.requireProjectContentAccess(admin, wsId, projId)).thenReturn(adminAccess);
        when(projectRepository.findByIdAndWorkspaceIdForUpdate(projId, wsId))
                .thenReturn(Optional.of(adminAccess.project()));
        when(projectMemberRepository.countByProjectIdAndRoleAndStatus(
                projId, ProjectRole.PROJECT_ADMIN, ProjectMemberStatus.ACTIVE))
                .thenReturn(1L);

        assertThatThrownBy(() -> projectService.leaveProject(admin, wsId, projId))
                .isInstanceOf(ApiException.class)
                .extracting("code")
                .isEqualTo(ErrorCode.INVALID_STATE);

        verify(projectRepository).findByIdAndWorkspaceIdForUpdate(projId, wsId);
    }
}
