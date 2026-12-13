package com.mehmetatakankilic.taskmanagement.api.review;

import com.mehmetatakankilic.taskmanagement.api.review.ReviewDtos.*;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.review.ReviewService;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/workspaces/{workspaceId}/projects/{projectId}")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping("/tasks/{taskId}/submissions")
    @ResponseStatus(HttpStatus.CREATED)
    public SubmissionResultResponse submitTask(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @Valid @RequestBody SubmitTaskRequest body
    ) {
        return SubmissionResultResponse.from(reviewService.submitTask(
                actor, workspaceId, projectId, taskId, body.expectedVersion(), body.submissionNote()
        ));
    }

    @GetMapping("/tasks/{taskId}/submissions")
    public PageResponse<SubmissionResponse> listSubmissions(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = reviewService.listSubmissions(
                actor, workspaceId, projectId, taskId, PageRequest.of(Math.max(page, 0), safeSize)
        );
        return new PageResponse<>(
                result.items().stream().map(SubmissionResponse::from).toList(),
                result.page(), result.size(), result.totalElements(), result.totalPages()
        );
    }

    @GetMapping("/reviews")
    public PageResponse<ReviewQueueItemResponse> listReviewQueue(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = reviewService.listReviewQueue(
                actor, workspaceId, projectId, PageRequest.of(Math.max(page, 0), safeSize)
        );
        return new PageResponse<>(
                result.items().stream().map(ReviewQueueItemResponse::from).toList(),
                result.page(), result.size(), result.totalElements(), result.totalPages()
        );
    }

    @PostMapping("/tasks/{taskId}/submissions/{submissionId}/approve")
    public SubmissionResultResponse approveSubmission(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @PathVariable UUID submissionId,
            @Valid @RequestBody ApproveSubmissionRequest body
    ) {
        return SubmissionResultResponse.from(reviewService.approveSubmission(
                actor, workspaceId, projectId, taskId, submissionId, body.expectedVersion(), body.feedback()
        ));
    }

    @PostMapping("/tasks/{taskId}/submissions/{submissionId}/request-revision")
    public SubmissionResultResponse requestRevision(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @PathVariable UUID submissionId,
            @Valid @RequestBody RequestRevisionRequest body
    ) {
        return SubmissionResultResponse.from(reviewService.requestRevision(
                actor, workspaceId, projectId, taskId, submissionId, body.expectedVersion(), body.feedback()
        ));
    }
}
