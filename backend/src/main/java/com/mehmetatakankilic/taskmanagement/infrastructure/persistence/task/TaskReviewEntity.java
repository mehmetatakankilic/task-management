package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task;

import com.mehmetatakankilic.taskmanagement.domain.task.ReviewDecision;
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
 * JPA entity mapped to the {@code task_reviews} table.
 * At most one final human review decision per {@code task_submissions} row.
 */
@Entity
@Table(name = "task_reviews")
public class TaskReviewEntity {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "workspace_id", nullable = false, updatable = false)
    private UUID workspaceId;

    @Column(name = "project_id", nullable = false, updatable = false)
    private UUID projectId;

    @Column(name = "submission_id", nullable = false, unique = true, updatable = false)
    private UUID submissionId;

    @Column(name = "reviewer_member_id", nullable = false, updatable = false)
    private UUID reviewerMemberId;

    @Enumerated(EnumType.STRING)
    @Column(name = "decision", nullable = false, updatable = false, length = 24)
    private ReviewDecision decision;

    @Column(name = "feedback", updatable = false, columnDefinition = "text")
    private String feedback;

    @Column(name = "reviewed_at", nullable = false, updatable = false)
    private Instant reviewedAt;

    protected TaskReviewEntity() {
        // Required by JPA
    }

    public TaskReviewEntity(
            UUID id,
            UUID workspaceId,
            UUID projectId,
            UUID submissionId,
            UUID reviewerMemberId,
            ReviewDecision decision,
            String feedback,
            Instant reviewedAt
    ) {
        this.id = Objects.requireNonNull(id, "id must not be null");
        this.workspaceId = Objects.requireNonNull(workspaceId, "workspaceId must not be null");
        this.projectId = Objects.requireNonNull(projectId, "projectId must not be null");
        this.submissionId = Objects.requireNonNull(submissionId, "submissionId must not be null");
        this.reviewerMemberId = Objects.requireNonNull(reviewerMemberId, "reviewerMemberId must not be null");
        this.decision = Objects.requireNonNull(decision, "decision must not be null");
        this.feedback = feedback;
        this.reviewedAt = Objects.requireNonNull(reviewedAt, "reviewedAt must not be null");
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

    public UUID getSubmissionId() {
        return submissionId;
    }

    public UUID getReviewerMemberId() {
        return reviewerMemberId;
    }

    public ReviewDecision getDecision() {
        return decision;
    }

    public String getFeedback() {
        return feedback;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }
}
