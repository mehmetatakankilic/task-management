package com.mehmetatakankilic.taskmanagement.application.review;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService.MemberRef;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService.TaskView;
import com.mehmetatakankilic.taskmanagement.domain.task.ReviewDecision;
import com.mehmetatakankilic.taskmanagement.domain.task.SubmissionStatus;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskType;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskReviewEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskReviewRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskSubmissionEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskSubmissionRepository;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import com.mehmetatakankilic.taskmanagement.shared.error.FieldValidationError;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ReviewService {

    private final TaskRepository taskRepository;
    private final TaskSubmissionRepository submissionRepository;
    private final TaskReviewRepository reviewRepository;
    private final TaskService taskService;
    private final AuthorizationService authorizationService;
    private final AuditService auditService;
    private final Clock clock;

    public ReviewService(
            TaskRepository taskRepository,
            TaskSubmissionRepository submissionRepository,
            TaskReviewRepository reviewRepository,
            TaskService taskService,
            AuthorizationService authorizationService,
            AuditService auditService,
            Clock clock
    ) {
        this.taskRepository = taskRepository;
        this.submissionRepository = submissionRepository;
        this.reviewRepository = reviewRepository;
        this.taskService = taskService;
        this.authorizationService = authorizationService;
        this.auditService = auditService;
        this.clock = clock;
    }

    public record ReviewView(TaskReviewEntity review, MemberRef reviewer) {
    }

    public record SubmissionView(TaskSubmissionEntity submission, MemberRef submittedBy, ReviewView review) {
    }

    public record SubmissionResult(TaskView task, SubmissionView submission) {
    }

    public record ReviewQueueItem(
            TaskEntity task,
            String taskKey,
            TaskSubmissionEntity submission,
            MemberRef submittedBy,
            boolean canDecide
    ) {
    }

    @Transactional
    public SubmissionResult submitTask(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            long expectedVersion,
            String submissionNote
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_SUBMIT
        );
        TaskEntity task = taskService.loadTaskWithVersion(workspaceId, projectId, taskId, expectedVersion);

        if (task.getStatus() != TaskStatus.IN_PROGRESS) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only IN_PROGRESS tasks can be submitted.");
        }
        if (!access.projectMember().getId().equals(task.getAssigneeMemberId())) {
            throw ApiException.forbidden("Only the assignee can submit this task.");
        }

        String normalizedNote = normalizeOptional(submissionNote);
        validateSubmissionPolicy(task, access.settings(), normalizedNote);

        Instant now = clock.instant();
        int nextAttempt = submissionRepository.countByTaskId(taskId) + 1;
        boolean reviewRequired = access.settings().isReviewRequired();
        SubmissionStatus submissionStatus = reviewRequired
                ? SubmissionStatus.PENDING_REVIEW
                : SubmissionStatus.AUTO_COMPLETED;

        TaskSubmissionEntity submission = new TaskSubmissionEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                taskId,
                access.projectMember().getId(),
                nextAttempt,
                normalizedNote,
                task.getSourceBranch(),
                task.getTargetBranch(),
                task.getMergeRequestUrl(),
                reviewRequired,
                submissionStatus,
                now
        );
        submissionRepository.save(submission);

        if (reviewRequired) {
            task.setStatus(TaskStatus.IN_REVIEW);
        } else {
            task.setStatus(TaskStatus.DONE);
            task.setCompletedAt(now);
        }
        task.setUpdatedAt(now);
        taskRepository.saveAndFlush(task);

        auditService.recordProject(
                workspaceId,
                projectId,
                actor.userId(),
                reviewRequired ? "TASK_SUBMITTED" : "TASK_AUTO_COMPLETED",
                "TASK_SUBMISSION",
                submission.getId(),
                Map.of("taskId", taskId.toString(), "attemptNumber", nextAttempt)
        );

        Map<UUID, MemberRef> refs = taskService.resolveMemberRefsByIds(Set.of(submission.getSubmittedByMemberId()));
        SubmissionView subView = new SubmissionView(submission, refs.get(submission.getSubmittedByMemberId()), null);
        return new SubmissionResult(taskService.buildTaskView(task, access), subView);
    }

    @Transactional(readOnly = true)
    public PageResponse<SubmissionView> listSubmissions(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            Pageable pageable
    ) {
        authorizationService.requireProjectPermission(actor, workspaceId, projectId, Permission.SUBMISSION_HISTORY_VIEW);
        // Verify task exists and is visible to the actor
        taskService.getTask(actor, workspaceId, projectId, taskId);

        Page<TaskSubmissionEntity> page = submissionRepository
                .findByWorkspaceIdAndProjectIdAndTaskIdOrderByAttemptNumberDesc(workspaceId, projectId, taskId, pageable);

        Set<UUID> memberIds = new HashSet<>();
        Map<UUID, TaskReviewEntity> reviewsBySubmission = page.getContent().stream()
                .map(s -> reviewRepository.findBySubmissionId(s.getId()).orElse(null))
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toMap(TaskReviewEntity::getSubmissionId, Function.identity()));

        for (TaskSubmissionEntity s : page.getContent()) {
            memberIds.add(s.getSubmittedByMemberId());
            TaskReviewEntity r = reviewsBySubmission.get(s.getId());
            if (r != null) {
                memberIds.add(r.getReviewerMemberId());
            }
        }
        Map<UUID, MemberRef> refs = taskService.resolveMemberRefsByIds(memberIds);

        List<SubmissionView> items = page.getContent().stream()
                .map(s -> {
                    TaskReviewEntity r = reviewsBySubmission.get(s.getId());
                    ReviewView rv = r != null ? new ReviewView(r, refs.get(r.getReviewerMemberId())) : null;
                    return new SubmissionView(s, refs.get(s.getSubmittedByMemberId()), rv);
                })
                .toList();

        return new PageResponse<>(items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    @Transactional(readOnly = true)
    public PageResponse<ReviewQueueItem> listReviewQueue(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            Pageable pageable
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.REVIEW_QUEUE_VIEW
        );

        Page<TaskSubmissionEntity> page = submissionRepository
                .findByWorkspaceIdAndProjectIdAndStatusOrderBySubmittedAtAsc(
                        workspaceId, projectId, SubmissionStatus.PENDING_REVIEW, pageable
                );

        Set<UUID> taskIds = page.getContent().stream().map(TaskSubmissionEntity::getTaskId).collect(Collectors.toSet());
        Map<UUID, TaskEntity> tasksById = taskRepository.findAllById(taskIds).stream()
                .collect(Collectors.toMap(TaskEntity::getId, Function.identity()));

        Set<UUID> submitterIds = page.getContent().stream()
                .map(TaskSubmissionEntity::getSubmittedByMemberId)
                .collect(Collectors.toSet());
        Map<UUID, MemberRef> refs = taskService.resolveMemberRefsByIds(submitterIds);

        UUID actorProjectMemberId = access.projectMember().getId();
        String code = access.project().getCode();

        List<ReviewQueueItem> items = page.getContent().stream()
                .filter(s -> tasksById.containsKey(s.getTaskId()))
                .map(s -> {
                    TaskEntity t = tasksById.get(s.getTaskId());
                    boolean canDecide = !s.getSubmittedByMemberId().equals(actorProjectMemberId);
                    return new ReviewQueueItem(
                            t,
                            code + "-" + t.getTaskNumber(),
                            s,
                            refs.get(s.getSubmittedByMemberId()),
                            canDecide
                    );
                })
                .toList();

        return new PageResponse<>(items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    @Transactional
    public SubmissionResult approveSubmission(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            UUID submissionId,
            long expectedVersion,
            String feedback
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_APPROVE
        );
        return decide(actor, access, taskId, submissionId, expectedVersion, ReviewDecision.APPROVED, normalizeOptional(feedback));
    }

    @Transactional
    public SubmissionResult requestRevision(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            UUID submissionId,
            long expectedVersion,
            String feedback
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_REQUEST_REVISION
        );
        String normalized = normalizeOptional(feedback);
        if (normalized == null) {
            throw ApiException.validation(
                    "Revision feedback is required.",
                    List.of(new FieldValidationError("feedback", "must not be blank"))
            );
        }
        return decide(actor, access, taskId, submissionId, expectedVersion, ReviewDecision.REVISION_REQUESTED, normalized);
    }

    private SubmissionResult decide(
            AuthenticatedUser actor,
            ProjectAccess access,
            UUID taskId,
            UUID submissionId,
            long expectedVersion,
            ReviewDecision decision,
            String feedback
    ) {
        UUID workspaceId = access.workspace().getId();
        UUID projectId = access.project().getId();

        TaskEntity task = taskService.loadTaskWithVersion(workspaceId, projectId, taskId, expectedVersion);
        if (task.getStatus() != TaskStatus.IN_REVIEW) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only IN_REVIEW tasks can be reviewed.");
        }

        TaskSubmissionEntity submission = submissionRepository
                .findByIdAndWorkspaceIdAndProjectIdAndTaskId(submissionId, workspaceId, projectId, taskId)
                .orElseThrow(() -> ApiException.notFound("Submission not found."));
        if (submission.getStatus() != SubmissionStatus.PENDING_REVIEW) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Submission is no longer pending review.");
        }

        // ST-05: Reviewer cannot approve or reject their own submission.
        if (submission.getSubmittedByMemberId().equals(access.projectMember().getId())) {
            throw ApiException.forbidden("You cannot review your own task submission.");
        }

        Instant now = clock.instant();
        TaskReviewEntity review = new TaskReviewEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                submission.getId(),
                access.projectMember().getId(),
                decision,
                feedback,
                now
        );
        reviewRepository.save(review);

        if (decision == ReviewDecision.APPROVED) {
            submission.setStatus(SubmissionStatus.APPROVED);
            task.setStatus(TaskStatus.DONE);
            task.setCompletedAt(now);
        } else {
            submission.setStatus(SubmissionStatus.REVISION_REQUESTED);
            task.setStatus(TaskStatus.IN_PROGRESS);
        }
        submissionRepository.save(submission);
        task.setUpdatedAt(now);
        taskRepository.saveAndFlush(task);

        auditService.recordProject(
                workspaceId,
                projectId,
                actor.userId(),
                decision == ReviewDecision.APPROVED ? "TASK_APPROVED" : "TASK_REVISION_REQUESTED",
                "TASK_REVIEW",
                review.getId(),
                Map.of("taskId", taskId.toString(), "submissionId", submissionId.toString())
        );

        Map<UUID, MemberRef> refs = taskService.resolveMemberRefsByIds(
                Set.of(submission.getSubmittedByMemberId(), review.getReviewerMemberId())
        );
        ReviewView reviewView = new ReviewView(review, refs.get(review.getReviewerMemberId()));
        SubmissionView subView = new SubmissionView(submission, refs.get(submission.getSubmittedByMemberId()), reviewView);
        return new SubmissionResult(taskService.buildTaskView(task, access), subView);
    }

    private void validateSubmissionPolicy(TaskEntity task, ProjectSettingsEntity settings, String note) {
        List<FieldValidationError> errors = new ArrayList<>();
        if (settings.isSubmissionNotesRequired() && note == null) {
            errors.add(new FieldValidationError("submissionNote", "Submission note is required by project policy."));
        }
        if (task.getTaskType() == TaskType.SOFTWARE) {
            if (settings.isRequireBranch() && (task.getSourceBranch() == null || task.getSourceBranch().isBlank())) {
                errors.add(new FieldValidationError("sourceBranch", "Source branch is required by project policy."));
            }
            if (settings.isRequireMergeRequest()
                    && (task.getMergeRequestUrl() == null || task.getMergeRequestUrl().isBlank())) {
                errors.add(new FieldValidationError("mergeRequestUrl", "Merge request URL is required by project policy."));
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(
                    ErrorCode.SUBMISSION_FIELDS_REQUIRED,
                    "Required submission fields are missing.",
                    errors
            );
        }
    }

    private String normalizeOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
