package com.mehmetatakankilic.taskmanagement.api.task;

import com.mehmetatakankilic.taskmanagement.application.task.TaskService.MemberRef;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService.ProgressNoteResult;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService.ProgressNoteView;
import com.mehmetatakankilic.taskmanagement.application.task.TaskService.TaskView;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskPriority;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class TaskDtos {

    private TaskDtos() {
    }

    public record TaskCreateRequest(
            @NotBlank @Size(min = 2, max = 200) String title,
            @NotBlank @Size(max = 10000) String description,
            @NotNull TaskType taskType,
            TaskPriority priority,
            LocalDate dueDate
    ) {
    }

    public record TaskMetadataPatchRequest(
            @NotNull Long expectedVersion,
            @Size(min = 2, max = 200) String title,
            @Size(max = 10000) String description,
            TaskPriority priority,
            LocalDate dueDate
    ) {
    }

    public record TaskAssignmentRequest(
            @NotNull Long expectedVersion,
            UUID assigneeMemberId
    ) {
    }

    public record VersionCommandRequest(
            @NotNull Long expectedVersion
    ) {
    }

    public record TechnicalInfoUpdateRequest(
            @NotNull Long expectedVersion,
            @Size(max = 255) String sourceBranch,
            @Size(max = 255) String targetBranch,
            @Size(max = 2048) String mergeRequestUrl
    ) {
    }

    public record ProgressNoteCreateRequest(
            @NotNull Long expectedVersion,
            @NotBlank @Size(max = 10000) String body
    ) {
    }

    public record TaskSummaryResponse(
            UUID id,
            UUID workspaceId,
            UUID projectId,
            String taskKey,
            String title,
            TaskType taskType,
            TaskStatus status,
            TaskPriority priority,
            MemberRef assignee,
            LocalDate dueDate,
            long version
    ) {
        public static TaskSummaryResponse from(TaskView view) {
            var t = view.task();
            return new TaskSummaryResponse(
                    t.getId(),
                    t.getWorkspaceId(),
                    t.getProjectId(),
                    view.taskKey(),
                    t.getTitle(),
                    t.getTaskType(),
                    t.getStatus(),
                    t.getPriority(),
                    view.assignee(),
                    t.getDueDate(),
                    t.getVersion()
            );
        }
    }

    public record TaskDetailResponse(
            UUID id,
            UUID workspaceId,
            UUID projectId,
            String taskKey,
            String title,
            TaskType taskType,
            TaskStatus status,
            TaskPriority priority,
            MemberRef assignee,
            LocalDate dueDate,
            long version,
            String description,
            String sourceBranch,
            String targetBranch,
            String mergeRequestUrl,
            MemberRef createdBy,
            Instant createdAt,
            Instant updatedAt,
            Instant startedAt,
            Instant completedAt,
            List<String> allowedActions
    ) {
        public static TaskDetailResponse from(TaskView view) {
            var t = view.task();
            return new TaskDetailResponse(
                    t.getId(),
                    t.getWorkspaceId(),
                    t.getProjectId(),
                    view.taskKey(),
                    t.getTitle(),
                    t.getTaskType(),
                    t.getStatus(),
                    t.getPriority(),
                    view.assignee(),
                    t.getDueDate(),
                    t.getVersion(),
                    t.getDescription(),
                    t.getSourceBranch(),
                    t.getTargetBranch(),
                    t.getMergeRequestUrl(),
                    view.createdBy(),
                    t.getCreatedAt(),
                    t.getUpdatedAt(),
                    t.getStartedAt(),
                    t.getCompletedAt(),
                    view.allowedActions()
            );
        }
    }

    public record ProgressNoteResponse(
            UUID id,
            UUID taskId,
            MemberRef author,
            String body,
            Instant createdAt
    ) {
        public static ProgressNoteResponse from(ProgressNoteView view) {
            var n = view.note();
            return new ProgressNoteResponse(
                    n.getId(),
                    n.getTaskId(),
                    view.author(),
                    n.getBody(),
                    n.getCreatedAt()
            );
        }
    }

    public record ProgressResultResponse(
            TaskDetailResponse task,
            ProgressNoteResponse note
    ) {
        public static ProgressResultResponse from(ProgressNoteResult r) {
            return new ProgressResultResponse(
                    TaskDetailResponse.from(r.task()),
                    ProgressNoteResponse.from(r.note())
            );
        }
    }
}
