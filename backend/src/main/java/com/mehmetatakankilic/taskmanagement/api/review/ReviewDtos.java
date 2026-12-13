package com.mehmetatakankilic.taskmanagement.api.review;

import com.mehmetatakankilic.taskmanagement.api.task.TaskDtos.TaskDetailResponse;
import com.mehmetatakankilic.taskmanagement.application.review.ReviewService.ReviewQueueItem;
import com.mehmetatakankilic.taskmanagement.application.review.ReviewService.ReviewView;
import com.mehmetatakankilic.taskmanagement.application.review.ReviewService.SubmissionResult;
import com.mehmetatakankilic.taskmanagement.application.review.ReviewService.SubmissionView;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService.MemberRef;
import com.mehmetatakankilic.taskmanagement.domain.task.ReviewDecision;
import com.mehmetatakankilic.taskmanagement.domain.task.SubmissionStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class ReviewDtos {

    private ReviewDtos() {
    }

    public record SubmitTaskRequest(
            @NotNull Long expectedVersion,
            @Size(max = 10000) String submissionNote
    ) {
    }

    public record ApproveSubmissionRequest(
            @NotNull Long expectedVersion,
            @Size(max = 10000) String feedback
    ) {
    }

    public record RequestRevisionRequest(
            @NotNull Long expectedVersion,
            @NotBlank @Size(max = 10000) String feedback
    ) {
    }

    public record ReviewResponse(
            UUID id,
            UUID submissionId,
            MemberRef reviewer,
            ReviewDecision decision,
            String feedback,
            Instant reviewedAt
    ) {
        public static ReviewResponse from(ReviewView view) {
            var r = view.review();
            return new ReviewResponse(
                    r.getId(), r.getSubmissionId(), view.reviewer(), r.getDecision(), r.getFeedback(), r.getReviewedAt()
            );
        }
    }

    public record SubmissionResponse(
            UUID id,
            UUID taskId,
            int attemptNumber,
            MemberRef submittedBy,
            String submissionNote,
            String sourceBranch,
            String targetBranch,
            String mergeRequestUrl,
            boolean reviewRequired,
            SubmissionStatus status,
            Instant submittedAt,
            ReviewResponse review
    ) {
        public static SubmissionResponse from(SubmissionView view) {
            var s = view.submission();
            return new SubmissionResponse(
                    s.getId(),
                    s.getTaskId(),
                    s.getAttemptNumber(),
                    view.submittedBy(),
                    s.getSubmissionNote(),
                    s.getSourceBranch(),
                    s.getTargetBranch(),
                    s.getMergeRequestUrl(),
                    s.isReviewRequired(),
                    s.getStatus(),
                    s.getSubmittedAt(),
                    view.review() != null ? ReviewResponse.from(view.review()) : null
            );
        }
    }

    public record SubmissionResultResponse(
            TaskDetailResponse task,
            SubmissionResponse submission
    ) {
        public static SubmissionResultResponse from(SubmissionResult result) {
            return new SubmissionResultResponse(
                    TaskDetailResponse.from(result.task()),
                    SubmissionResponse.from(result.submission())
            );
        }
    }

    public record ReviewQueueItemResponse(
            UUID taskId,
            String taskKey,
            String taskTitle,
            long taskVersion,
            UUID submissionId,
            int attemptNumber,
            MemberRef submittedBy,
            String submissionNote,
            Instant submittedAt,
            boolean canDecide
    ) {
        public static ReviewQueueItemResponse from(ReviewQueueItem item) {
            var t = item.task();
            var s = item.submission();
            return new ReviewQueueItemResponse(
                    t.getId(),
                    item.taskKey(),
                    t.getTitle(),
                    t.getVersion(),
                    s.getId(),
                    s.getAttemptNumber(),
                    item.submittedBy(),
                    s.getSubmissionNote(),
                    s.getSubmittedAt(),
                    item.canDecide()
            );
        }
    }
}
