package com.mehmetatakankilic.taskmanagement.unit;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.application.review.ReviewService;
import com.mehmetatakankilic.taskmanagement.application.review.ReviewService.SubmissionResult;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.task.ReviewDecision;
import com.mehmetatakankilic.taskmanagement.domain.task.SubmissionStatus;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskPriority;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskType;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskReviewEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskReviewRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskSubmissionEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskSubmissionRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anySet;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link ReviewService}.
 * Verifies submission policy enforcement, auto-complete vs review-required modes,
 * ST-05 self-review block, approval, and revision request workflows.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("ReviewService — Submission & Review Workflow Unit Tests")
class ReviewServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-15T10:00:00Z");

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private TaskSubmissionRepository submissionRepository;

    @Mock
    private TaskReviewRepository reviewRepository;

    @Mock
    private TaskService taskService;

    @Mock
    private AuthorizationService authorizationService;

    @Mock
    private AuditService auditService;

    private ReviewService reviewService;

    @BeforeEach
    void setUp() {
        Clock fixedClock = Clock.fixed(NOW, ZoneOffset.UTC);
        reviewService = new ReviewService(
                taskRepository,
                submissionRepository,
                reviewRepository,
                taskService,
                authorizationService,
                auditService,
                fixedClock
        );
    }

    private static AuthenticatedUser actor(String email) {
        return new AuthenticatedUser(
                UUID.randomUUID(),
                email,
                "Test Actor",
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
            TaskStatus status,
            UUID assigneeMemberId,
            String sourceBranch,
            String mergeRequestUrl
    ) {
        return new TaskEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                1L,
                "Implement payment callback",
                "Details",
                TaskType.SOFTWARE,
                TaskPriority.HIGH,
                status,
                UUID.randomUUID(),
                assigneeMemberId,
                sourceBranch,
                "main",
                mergeRequestUrl,
                null,
                NOW,
                NOW
        );
    }

    // =========================================================================
    // 1. Task Submission
    // =========================================================================

    @Nested
    @DisplayName("submitTask")
    class SubmitTaskTests {

        @Test
        @DisplayName("Moves task to IN_REVIEW with PENDING_REVIEW submission when reviewRequired=true")
        void submitWithReviewRequiredMovesToInReview() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser dev = actor("dev1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, dev, ProjectRole.DEVELOPER, settings);
            TaskEntity t = task(wsId, projId, TaskStatus.IN_PROGRESS, access.projectMember().getId(), "feat/ecom-1", null);

            when(authorizationService.requireProjectPermission(dev, wsId, projId, Permission.TASK_SUBMIT))
                    .thenReturn(access);
            when(taskService.loadTaskWithVersion(wsId, projId, t.getId(), 0L)).thenReturn(t);
            when(submissionRepository.countByTaskId(t.getId())).thenReturn(0);
            when(taskService.resolveMemberRefsByIds(anySet())).thenReturn(Map.of());

            // Act
            SubmissionResult result = reviewService.submitTask(dev, wsId, projId, t.getId(), 0L, "All unit tests pass.");

            // Assert
            assertThat(t.getStatus()).isEqualTo(TaskStatus.IN_REVIEW);
            assertThat(t.getCompletedAt()).isNull();
            assertThat(result.submission().submission().getStatus()).isEqualTo(SubmissionStatus.PENDING_REVIEW);
            assertThat(result.submission().submission().getAttemptNumber()).isEqualTo(1);
            verify(taskRepository).saveAndFlush(t);
        }

        @Test
        @DisplayName("Auto-completes task to DONE when reviewRequired=false")
        void submitWithoutReviewRequiredAutoCompletesTask() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser dev = actor("dev1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            settings.setReviewRequired(false);
            ProjectAccess access = projectAccess(wsId, projId, dev, ProjectRole.DEVELOPER, settings);
            TaskEntity t = task(wsId, projId, TaskStatus.IN_PROGRESS, access.projectMember().getId(), "feat/ecom-1", null);

            when(authorizationService.requireProjectPermission(dev, wsId, projId, Permission.TASK_SUBMIT))
                    .thenReturn(access);
            when(taskService.loadTaskWithVersion(wsId, projId, t.getId(), 0L)).thenReturn(t);
            when(submissionRepository.countByTaskId(t.getId())).thenReturn(0);
            when(taskService.resolveMemberRefsByIds(anySet())).thenReturn(Map.of());

            // Act
            SubmissionResult result = reviewService.submitTask(dev, wsId, projId, t.getId(), 0L, "Done and verified.");

            // Assert
            assertThat(t.getStatus()).isEqualTo(TaskStatus.DONE);
            assertThat(t.getCompletedAt()).isEqualTo(NOW);
            assertThat(result.submission().submission().getStatus()).isEqualTo(SubmissionStatus.AUTO_COMPLETED);
            assertThat(result.submission().submission().isReviewRequired()).isFalse();
        }

        @Test
        @DisplayName("Rejects submission with SUBMISSION_FIELDS_REQUIRED when required note/branch/MR are missing")
        void rejectsSubmissionWhenPolicyFieldsMissing() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser dev = actor("dev1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            settings.setSubmissionNotesRequired(true);
            settings.setRequireBranch(true);
            settings.setRequireMergeRequest(true);
            ProjectAccess access = projectAccess(wsId, projId, dev, ProjectRole.DEVELOPER, settings);
            TaskEntity t = task(wsId, projId, TaskStatus.IN_PROGRESS, access.projectMember().getId(), null, null);

            when(authorizationService.requireProjectPermission(dev, wsId, projId, Permission.TASK_SUBMIT))
                    .thenReturn(access);
            when(taskService.loadTaskWithVersion(wsId, projId, t.getId(), 0L)).thenReturn(t);

            // Act & Assert
            assertThatThrownBy(() -> reviewService.submitTask(dev, wsId, projId, t.getId(), 0L, "   "))
                    .isInstanceOf(ApiException.class)
                    .satisfies(ex -> {
                        ApiException apiEx = (ApiException) ex;
                        assertThat(apiEx.getCode()).isEqualTo(ErrorCode.SUBMISSION_FIELDS_REQUIRED);
                        assertThat(apiEx.getFieldErrors()).hasSize(3);
                    });
        }
    }

    // =========================================================================
    // 2. Review Decisions & ST-05 Self-Review Block
    // =========================================================================

    @Nested
    @DisplayName("approveSubmission & requestRevision")
    class ReviewDecisionTests {

        @Test
        @DisplayName("ST-05: Blocks reviewer from approving their own submission (403 FORBIDDEN)")
        void blocksSelfReviewOnApprove() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser owner = actor("owner1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, owner, ProjectRole.PROJECT_ADMIN, settings);
            UUID sameMemberId = access.projectMember().getId();

            TaskEntity t = task(wsId, projId, TaskStatus.IN_REVIEW, sameMemberId, "feat/self", null);
            TaskSubmissionEntity sub = new TaskSubmissionEntity(
                    UUID.randomUUID(), wsId, projId, t.getId(), sameMemberId, 1,
                    "My own submission", "feat/self", "main", null, true, SubmissionStatus.PENDING_REVIEW, NOW
            );

            when(authorizationService.requireProjectPermission(owner, wsId, projId, Permission.TASK_APPROVE))
                    .thenReturn(access);
            when(taskService.loadTaskWithVersion(wsId, projId, t.getId(), 0L)).thenReturn(t);
            when(submissionRepository.findByIdAndWorkspaceIdAndProjectIdAndTaskId(sub.getId(), wsId, projId, t.getId()))
                    .thenReturn(Optional.of(sub));

            // Act & Assert
            assertThatThrownBy(() -> reviewService.approveSubmission(owner, wsId, projId, t.getId(), sub.getId(), 0L, "LGTM"))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }

        @Test
        @DisplayName("Approving another member's submission marks submission APPROVED and task DONE")
        void approvesSubmissionAndCompletesTask() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser pm = actor("pm1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, pm, ProjectRole.PROJECT_MANAGER, settings);
            UUID devMemberId = UUID.randomUUID();

            TaskEntity t = task(wsId, projId, TaskStatus.IN_REVIEW, devMemberId, "feat/ecom-4", null);
            TaskSubmissionEntity sub = new TaskSubmissionEntity(
                    UUID.randomUUID(), wsId, projId, t.getId(), devMemberId, 1,
                    "Ready for review", "feat/ecom-4", "main", null, true, SubmissionStatus.PENDING_REVIEW, NOW
            );

            when(authorizationService.requireProjectPermission(pm, wsId, projId, Permission.TASK_APPROVE))
                    .thenReturn(access);
            when(taskService.loadTaskWithVersion(wsId, projId, t.getId(), 0L)).thenReturn(t);
            when(submissionRepository.findByIdAndWorkspaceIdAndProjectIdAndTaskId(sub.getId(), wsId, projId, t.getId()))
                    .thenReturn(Optional.of(sub));
            when(taskService.resolveMemberRefsByIds(anySet())).thenReturn(Map.of());

            // Act
            reviewService.approveSubmission(pm, wsId, projId, t.getId(), sub.getId(), 0L, "Clean PR.");

            // Assert
            assertThat(sub.getStatus()).isEqualTo(SubmissionStatus.APPROVED);
            assertThat(t.getStatus()).isEqualTo(TaskStatus.DONE);
            assertThat(t.getCompletedAt()).isEqualTo(NOW);

            ArgumentCaptor<TaskReviewEntity> reviewCaptor = ArgumentCaptor.forClass(TaskReviewEntity.class);
            verify(reviewRepository).save(reviewCaptor.capture());
            assertThat(reviewCaptor.getValue().getDecision()).isEqualTo(ReviewDecision.APPROVED);
        }

        @Test
        @DisplayName("Requesting revision with blank feedback fails with 422 VALIDATION_FAILED")
        void requestRevisionRequiresNonBlankFeedback() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser pm = actor("pm1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, pm, ProjectRole.PROJECT_MANAGER, settings);

            when(authorizationService.requireProjectPermission(pm, wsId, projId, Permission.TASK_REQUEST_REVISION))
                    .thenReturn(access);

            // Act & Assert
            assertThatThrownBy(() -> reviewService.requestRevision(
                    pm, wsId, projId, UUID.randomUUID(), UUID.randomUUID(), 0L, "   "))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.VALIDATION_FAILED);
        }

        @Test
        @DisplayName("Requesting revision moves task back to IN_PROGRESS and marks submission REVISION_REQUESTED")
        void requestRevisionReturnsTaskToInProgress() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser pm = actor("pm1@example.com");
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectAccess access = projectAccess(wsId, projId, pm, ProjectRole.PROJECT_MANAGER, settings);
            UUID devMemberId = UUID.randomUUID();

            TaskEntity t = task(wsId, projId, TaskStatus.IN_REVIEW, devMemberId, "feat/ecom-4", null);
            TaskSubmissionEntity sub = new TaskSubmissionEntity(
                    UUID.randomUUID(), wsId, projId, t.getId(), devMemberId, 1,
                    "Ready for review", "feat/ecom-4", "main", null, true, SubmissionStatus.PENDING_REVIEW, NOW
            );

            when(authorizationService.requireProjectPermission(pm, wsId, projId, Permission.TASK_REQUEST_REVISION))
                    .thenReturn(access);
            when(taskService.loadTaskWithVersion(wsId, projId, t.getId(), 0L)).thenReturn(t);
            when(submissionRepository.findByIdAndWorkspaceIdAndProjectIdAndTaskId(sub.getId(), wsId, projId, t.getId()))
                    .thenReturn(Optional.of(sub));
            when(taskService.resolveMemberRefsByIds(anySet())).thenReturn(Map.of());

            // Act
            reviewService.requestRevision(pm, wsId, projId, t.getId(), sub.getId(), 0L, "Please add null check.");

            // Assert
            assertThat(sub.getStatus()).isEqualTo(SubmissionStatus.REVISION_REQUESTED);
            assertThat(t.getStatus()).isEqualTo(TaskStatus.IN_PROGRESS);
            assertThat(t.getCompletedAt()).isNull();
            verify(reviewRepository).save(any(TaskReviewEntity.class));
        }
    }
}
