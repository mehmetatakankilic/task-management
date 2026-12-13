package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task;

import com.mehmetatakankilic.taskmanagement.domain.task.SubmissionStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * JPA entity mapped to the {@code task_submissions} table.
 * Immutable delivery snapshot per submission attempt; policy outcome captured at submit time.
 */
@Entity
@Table(name = "task_submissions")
public class TaskSubmissionEntity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "workspace_id", nullable = false, updatable = false)
    private UUID workspaceId;

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "task_id", nullable = false, updatable = false)
    private UUID taskId;

    @Column(name = "submitted_by_member_id", nullable = false, updatable = false)
    private UUID submittedByMemberId;

    @Column(name = "attempt_number", nullable = false, updatable = false)
    private int attemptNumber;

    @Column(name = "submission_note", updatable = false, columnDefinition = "text")
    private String submissionNote;

    @Column(name = "source_branch", updatable = false, length = 255)
    private String sourceBranch;

    @Column(name = "target_branch", updatable = false, length = 255)
    private String targetBranch;

    @Column(name = "merge_request_url", updatable = false, columnDefinition = "text")
    private String mergeRequestUrl;

    @Column(name = "review_required", nullable = false, updatable = false)
    private boolean reviewRequired;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private SubmissionStatus status;

    @Column(name = "submitted_at", nullable = false, updatable = false)
    private Instant submittedAt;

    protected TaskSubmissionEntity() {
        // Required by JPA
    }

    public TaskSubmissionEntity(
            UUID id,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            UUID submittedByMemberId,
            int attemptNumber,
            String submissionNote,
            String sourceBranch,
            String targetBranch,
            String mergeRequestUrl,
            boolean reviewRequired,
            SubmissionStatus status,
            Instant submittedAt
    ) {
        this.id = Objects.requireNonNull(id, "id must not be null");
        this.workspaceId = Objects.requireNonNull(workspaceId, "workspaceId must not be null");
        this.projectId = Objects.requireNonNull(projectId, "projectId must not be null");
        this.taskId = Objects.requireNonNull(taskId, "taskId must not be null");
        this.submittedByMemberId = Objects.requireNonNull(submittedByMemberId, "submittedByMemberId must not be null");
        this.attemptNumber = attemptNumber;
        this.submissionNote = submissionNote;
        this.sourceBranch = sourceBranch;
        this.targetBranch = targetBranch;
        this.mergeRequestUrl = mergeRequestUrl;
        this.reviewRequired = reviewRequired;
        this.status = Objects.requireNonNull(status, "status must not be null");
        this.submittedAt = Objects.requireNonNull(submittedAt, "submittedAt must not be null");
    }

    public UUID getId() {
        return id;
    }

    public UUID getWorkspaceId() {
        return workspaceId;
    }

    public UUID getProjectId() {
        return projectId;
    }

    public UUID getTaskId() {
        return taskId;
    }

    public UUID getSubmittedByMemberId() {
        return submittedByMemberId;
    }

    public int getAttemptNumber() {
        return attemptNumber;
    }

    public String getSubmissionNote() {
        return submissionNote;
    }

    public String getSourceBranch() {
        return sourceBranch;
    }

    public String getTargetBranch() {
        return targetBranch;
    }

    public String getMergeRequestUrl() {
        return mergeRequestUrl;
    }

    public boolean isReviewRequired() {
        return reviewRequired;
    }

    public SubmissionStatus getStatus() {
        return status;
    }

    public void setStatus(SubmissionStatus status) {
        this.status = Objects.requireNonNull(status, "status must not be null");
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }
}
