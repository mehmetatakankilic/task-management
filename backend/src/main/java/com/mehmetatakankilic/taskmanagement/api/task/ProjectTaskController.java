package com.mehmetatakankilic.taskmanagement.api.task;

import com.mehmetatakankilic.taskmanagement.api.task.TaskDtos.*;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/workspaces/{workspaceId}/projects/{projectId}/tasks")
public class ProjectTaskController {

    private final TaskService taskService;

    public ProjectTaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public PageResponse<TaskSummaryResponse> listTasks(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = taskService.listProjectTasks(
                actor, workspaceId, projectId, status, PageRequest.of(Math.max(page, 0), safeSize)
        );
        return new PageResponse<>(
                result.items().stream().map(TaskSummaryResponse::from).toList(),
                result.page(), result.size(), result.totalElements(), result.totalPages()
        );
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TaskDetailResponse createTask(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @Valid @RequestBody TaskCreateRequest body
    ) {
        return TaskDetailResponse.from(taskService.createTask(
                actor, workspaceId, projectId,
                body.title(), body.description(), body.taskType(), body.priority(), body.dueDate()
        ));
    }

    @GetMapping("/{taskId}")
    public TaskDetailResponse getTask(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId
    ) {
        return TaskDetailResponse.from(taskService.getTask(actor, workspaceId, projectId, taskId));
    }

    @PatchMapping("/{taskId}/metadata")
    public TaskDetailResponse updateMetadata(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @Valid @RequestBody TaskMetadataPatchRequest body
    ) {
        return TaskDetailResponse.from(taskService.updateMetadata(
                actor, workspaceId, projectId, taskId,
                body.expectedVersion(), body.title(), body.description(), body.priority(), body.dueDate()
        ));
    }

    @PutMapping("/{taskId}/assignee")
    public TaskDetailResponse assignTask(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @Valid @RequestBody TaskAssignmentRequest body
    ) {
        return TaskDetailResponse.from(taskService.assignTask(
                actor, workspaceId, projectId, taskId, body.expectedVersion(), body.assigneeMemberId()
        ));
    }

    @PostMapping("/{taskId}/claim")
    public TaskDetailResponse claimTask(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @Valid @RequestBody VersionCommandRequest body
    ) {
        return TaskDetailResponse.from(taskService.claimTask(
                actor, workspaceId, projectId, taskId, body.expectedVersion()
        ));
    }

    @PostMapping("/{taskId}/start")
    public TaskDetailResponse startTask(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @Valid @RequestBody VersionCommandRequest body
    ) {
        return TaskDetailResponse.from(taskService.startTask(
                actor, workspaceId, projectId, taskId, body.expectedVersion()
        ));
    }

    @PostMapping("/{taskId}/release")
    public TaskDetailResponse releaseTask(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @Valid @RequestBody VersionCommandRequest body
    ) {
        return TaskDetailResponse.from(taskService.releaseTask(
                actor, workspaceId, projectId, taskId, body.expectedVersion()
        ));
    }

    @PutMapping("/{taskId}/technical-info")
    public TaskDetailResponse updateTechnicalInfo(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @Valid @RequestBody TechnicalInfoUpdateRequest body
    ) {
        return TaskDetailResponse.from(taskService.updateTechnicalInfo(
                actor, workspaceId, projectId, taskId,
                body.expectedVersion(), body.sourceBranch(), body.targetBranch(), body.mergeRequestUrl()
        ));
    }

    @PostMapping("/{taskId}/progress-notes")
    @ResponseStatus(HttpStatus.CREATED)
    public ProgressResultResponse addProgressNote(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @Valid @RequestBody ProgressNoteCreateRequest body
    ) {
        return ProgressResultResponse.from(taskService.addProgressNote(
                actor, workspaceId, projectId, taskId, body.expectedVersion(), body.body()
        ));
    }

    @GetMapping("/{taskId}/progress-notes")
    public PageResponse<ProgressNoteResponse> listProgressNotes(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID taskId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = taskService.listProgressNotes(
                actor, workspaceId, projectId, taskId, PageRequest.of(Math.max(page, 0), safeSize)
        );
        return new PageResponse<>(
                result.items().stream().map(ProgressNoteResponse::from).toList(),
                result.page(), result.size(), result.totalElements(), result.totalPages()
        );
    }
}
