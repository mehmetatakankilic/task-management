package com.mehmetatakankilic.taskmanagement.unit;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService;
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
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskProgressNoteRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberRepository;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link TaskService}.
 * Verifies optimistic locking (409 VERSION_CONFLICT), claim/start/release transitions,
 * assignee boundaries, and technical info rules for SOFTWARE vs GENERAL tasks.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("TaskService — Lifecycle & Optimistic Locking Unit Tests")
class TaskServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-15T10:00:00Z");

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private TaskProgressNoteRepository progressNoteRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private ProjectMemberRepository projectMemberRepository;

    @Mock
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuthorizationService authorizationService;

    @Mock
    private AuditService auditService;

    private TaskService taskService;

    @BeforeEach
    void setUp() {
        Clock fixedClock = Clock.fixed(NOW, ZoneOffset.UTC);
        taskService = new TaskService(
                taskRepository,
                progressNoteRepository,
                projectRepository,
                projectMemberRepository,
                workspaceMemberRepository,
                userRepository,
                authorizationService,
                auditService,
                fixedClock
        );
    }

    private static AuthenticatedUser actor(String email) {
        return new AuthenticatedUser(
                UUID.randomUUID(),
                email,
                "Test Developer",
                PlatformRole.USER,
                UUID.randomUUID(),
                NOW.plusSeconds(3600)
        );
    }

    private static ProjectAccess projectAccess(
            UUID workspaceId,
            UUID projectId,
            AuthenticatedUser actor,
            ProjectRole role,
            ProjectSettingsEntity settings
    ) {
        WorkspaceEntity ws = new WorkspaceEntity(workspaceId, "Alpha Software", actor.userId(), NOW, NOW);
        WorkspaceMemberEntity wm = new WorkspaceMemberEntity(
                UUID.randomUUID(), workspaceId, actor.userId(), WorkspaceRole.MEMBER,
                WorkspaceMemberStatus.ACTIVE, NOW, null
        );
        ProjectEntity project = new ProjectEntity(
                projectId, workspaceId, "ECOM", "E-Commerce", "Desc", null, "main", 5L, wm.getId(), NOW, NOW
        );
        ProjectMemberEntity pm = new ProjectMemberEntity(
                UUID.randomUUID(), workspaceId, projectId, wm.getId(), role,
                ProjectMemberStatus.ACTIVE, NOW, null
        );
        return new ProjectAccess(ws, wm, project, settings, pm);
    }

    private static TaskEntity task(
            UUID workspaceId,
            UUID projectId,
            TaskType type,
            TaskStatus status,
            UUID assigneeMemberId
    ) {
        return new TaskEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                1L,
                "Coupon validation service",
                "Details",
                type,
                TaskPriority.HIGH,
                status,
                UUID.randomUUID(),
                assigneeMemberId,
                null,
                "main",
                null,
                null,
                NOW,
                NOW
        );
    }

    // =========================================================================
    // 1. Optimistic Locking (expectedVersion)
    // =========================================================================

    @Nested
    @DisplayName("Optimistic Locking (loadTaskWithVersion)")
    class OptimisticLockingTests {

        @Test
        @DisplayName("Throws 409 VERSION_CONFLICT when expectedVersion does not match task version")
        void rejectsStaleExpectedVersion() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            TaskEntity t = task(wsId, projId, TaskType.SOFTWARE, TaskStatus.TODO, null); // version = 0

            when(taskRepository.findByIdAndWorkspaceIdAndProjectId(t.getId(), wsId, projId))
                    .thenReturn(Optional.of(t));

            // Act & Assert
            assertThatThrownBy(() -> taskService.loadTaskWithVersion(wsId, projId, t.getId(), 99L))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.VERSION_CONFLICT);
        }
    }

    // =========================================================================
    // 2. Claim, Start & Release Transitions
    // =========================================================================

    @Nested
    @DisplayName("claimTask, startTask & releaseTask")
    class LifecycleTransitionTests {

        @Test
        @DisplayName("Claiming an unassigned TODO task assigns actor and moves task to IN_PROGRESS")
        void claimUnassignedTodoTaskSucceeds() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser dev = actor("dev1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, dev, ProjectRole.DEVELOPER, settings);
            TaskEntity t = task(wsId, projId, TaskType.SOFTWARE, TaskStatus.TODO, null);

            when(authorizationService.requireProjectPermission(dev, wsId, projId, Permission.TASK_CLAIM))
                    .thenReturn(access);
            when(taskRepository.findByIdAndWorkspaceIdAndProjectId(t.getId(), wsId, projId))
                    .thenReturn(Optional.of(t));
            when(projectMemberRepository.findAllById(anyIterable())).thenReturn(List.of());

            // Act
            taskService.claimTask(dev, wsId, projId, t.getId(), 0L);

            // Assert
            assertThat(t.getStatus()).isEqualTo(TaskStatus.IN_PROGRESS);
            assertThat(t.getAssigneeMemberId()).isEqualTo(access.projectMember().getId());
            assertThat(t.getStartedAt()).isEqualTo(NOW);
            verify(taskRepository).saveAndFlush(t);
        }

        @Test
        @DisplayName("Claiming an already-assigned TODO task fails with 409 TASK_ALREADY_CLAIMED")
        void claimAlreadyAssignedTaskFails() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser dev = actor("dev1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, dev, ProjectRole.DEVELOPER, settings);
            TaskEntity t = task(wsId, projId, TaskType.SOFTWARE, TaskStatus.TODO, UUID.randomUUID());

            when(authorizationService.requireProjectPermission(dev, wsId, projId, Permission.TASK_CLAIM))
                    .thenReturn(access);
            when(taskRepository.findByIdAndWorkspaceIdAndProjectId(t.getId(), wsId, projId))
                    .thenReturn(Optional.of(t));

            // Act & Assert
            assertThatThrownBy(() -> taskService.claimTask(dev, wsId, projId, t.getId(), 0L))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.TASK_ALREADY_CLAIMED);
        }

        @Test
        @DisplayName("Starting a task assigned to someone else fails with 403 FORBIDDEN")
        void startAnotherMembersTaskFails() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser dev = actor("dev1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, dev, ProjectRole.DEVELOPER, settings);
            TaskEntity t = task(wsId, projId, TaskType.SOFTWARE, TaskStatus.TODO, UUID.randomUUID());

            when(authorizationService.requireProjectPermission(dev, wsId, projId, Permission.TASK_START))
                    .thenReturn(access);
            when(taskRepository.findByIdAndWorkspaceIdAndProjectId(t.getId(), wsId, projId))
                    .thenReturn(Optional.of(t));

            // Act & Assert
            assertThatThrownBy(() -> taskService.startTask(dev, wsId, projId, t.getId(), 0L))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }

        @Test
        @DisplayName("Releasing an IN_PROGRESS task returns it to TODO and clears assignee")
        void releaseOwnTaskClearsAssigneeAndReturnsToTodo() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser dev = actor("dev1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, dev, ProjectRole.DEVELOPER, settings);
            TaskEntity t = task(wsId, projId, TaskType.SOFTWARE, TaskStatus.IN_PROGRESS, access.projectMember().getId());

            when(authorizationService.requireProjectContentAccess(dev, wsId, projId)).thenReturn(access);
            when(taskRepository.findByIdAndWorkspaceIdAndProjectId(t.getId(), wsId, projId))
                    .thenReturn(Optional.of(t));
            when(authorizationService.hasProjectPermission(ProjectRole.DEVELOPER, settings, Permission.TASK_RELEASE_OWN))
                    .thenReturn(true);
            when(projectMemberRepository.findAllById(anyIterable())).thenReturn(List.of());

            // Act
            taskService.releaseTask(dev, wsId, projId, t.getId(), 0L);

            // Assert
            assertThat(t.getStatus()).isEqualTo(TaskStatus.TODO);
            assertThat(t.getAssigneeMemberId()).isNull();
            verify(taskRepository).saveAndFlush(t);
        }
    }

    // =========================================================================
    // 3. Technical Delivery Info Guard
    // =========================================================================

    @Nested
    @DisplayName("updateTechnicalInfo")
    class TechnicalInfoTests {

        @Test
        @DisplayName("Rejects technical delivery info on GENERAL tasks with 409 INVALID_STATE")
        void rejectsTechnicalInfoOnGeneralTask() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser dev = actor("dev1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, dev, ProjectRole.DEVELOPER, settings);
            TaskEntity generalTask = task(wsId, projId, TaskType.GENERAL, TaskStatus.IN_PROGRESS, access.projectMember().getId());

            when(authorizationService.requireProjectPermission(dev, wsId, projId, Permission.TASK_TECHNICAL_INFO))
                    .thenReturn(access);
            when(taskRepository.findByIdAndWorkspaceIdAndProjectId(generalTask.getId(), wsId, projId))
                    .thenReturn(Optional.of(generalTask));

            // Act & Assert
            assertThatThrownBy(() -> taskService.updateTechnicalInfo(
                    dev, wsId, projId, generalTask.getId(), 0L, "feat/x", "main", "https://github.com/org/repo/pull/1"))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.INVALID_STATE);
        }

        @Test
        @DisplayName("Rejects non-http(s) merge request URL with 422 VALIDATION_FAILED")
        void rejectsInvalidMergeRequestUrlScheme() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser dev = actor("dev1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, dev, ProjectRole.DEVELOPER, settings);
            TaskEntity softwareTask = task(wsId, projId, TaskType.SOFTWARE, TaskStatus.IN_PROGRESS, access.projectMember().getId());

            when(authorizationService.requireProjectPermission(dev, wsId, projId, Permission.TASK_TECHNICAL_INFO))
                    .thenReturn(access);
            when(taskRepository.findByIdAndWorkspaceIdAndProjectId(softwareTask.getId(), wsId, projId))
                    .thenReturn(Optional.of(softwareTask));

            // Act & Assert
            assertThatThrownBy(() -> taskService.updateTechnicalInfo(
                    dev, wsId, projId, softwareTask.getId(), 0L, "feat/x", "main", "javascript:alert(1)"))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.VALIDATION_FAILED);
        }
    }
}
