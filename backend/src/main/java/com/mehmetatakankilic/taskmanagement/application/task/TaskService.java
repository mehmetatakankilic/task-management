package com.mehmetatakankilic.taskmanagement.application.task;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskPriority;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskType;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskProgressNoteEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskProgressNoteRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberRepository;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final TaskProgressNoteRepository progressNoteRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final UserRepository userRepository;
    private final AuthorizationService authorizationService;
    private final AuditService auditService;
    private final Clock clock;

    public TaskService(
            TaskRepository taskRepository,
            TaskProgressNoteRepository progressNoteRepository,
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            UserRepository userRepository,
            AuthorizationService authorizationService,
            AuditService auditService,
            Clock clock
    ) {
        this.taskRepository = taskRepository;
        this.progressNoteRepository = progressNoteRepository;
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.userRepository = userRepository;
        this.authorizationService = authorizationService;
        this.auditService = auditService;
        this.clock = clock;
    }

    public record MemberRef(UUID id, String fullName) {
    }

    public record TaskView(
            TaskEntity task,
            String projectCode,
            MemberRef createdBy,
            MemberRef assignee,
            List<String> allowedActions
    ) {
        public String taskKey() {
            return projectCode + "-" + task.getTaskNumber();
        }
    }

    public record ProgressNoteView(TaskProgressNoteEntity note, MemberRef author) {
    }

    public record ProgressNoteResult(TaskView task, ProgressNoteView note) {
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskView> listProjectTasks(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            TaskStatus statusFilter,
            Pageable pageable
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_VIEW
        );

        Page<TaskEntity> page = (statusFilter != null)
                ? taskRepository.findByWorkspaceIdAndProjectIdAndStatusOrderByTaskNumberAsc(
                        workspaceId, projectId, statusFilter, pageable)
                : taskRepository.findByWorkspaceIdAndProjectIdOrderByTaskNumberAsc(
                        workspaceId, projectId, pageable);

        boolean restrictToOwn = access.projectMember().getRole() == ProjectRole.DEVELOPER
                && !access.settings().isAllowDeveloperViewOthers();

        List<TaskEntity> visible = restrictToOwn
                ? page.getContent().stream()
                        .filter(t -> t.getAssigneeMemberId() == null
                                || t.getAssigneeMemberId().equals(access.projectMember().getId()))
                        .toList()
                : page.getContent();

        Map<UUID, MemberRef> memberRefs = resolveMemberRefs(visible);
        List<TaskView> items = visible.stream()
                .map(t -> toTaskView(t, access, memberRefs))
                .toList();

        return new PageResponse<>(
                items,
                page.getNumber(),
                page.getSize(),
                restrictToOwn ? items.size() : page.getTotalElements(),
                page.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<TaskView> listMyTasks(AuthenticatedUser actor, Pageable pageable) {
        List<WorkspaceMemberEntity> activeWs = workspaceMemberRepository
                .findByUserIdAndStatus(actor.userId(), WorkspaceMemberStatus.ACTIVE);
        if (activeWs.isEmpty()) {
            return new PageResponse<>(List.of(), pageable.getPageNumber(), pageable.getPageSize(), 0, 0);
        }

        List<UUID> projectMemberIds = activeWs.stream()
                .flatMap(wm -> projectMemberRepository
                        .findByWorkspaceMemberIdAndStatus(wm.getId(), ProjectMemberStatus.ACTIVE).stream())
                .map(ProjectMemberEntity::getId)
                .toList();
        if (projectMemberIds.isEmpty()) {
            return new PageResponse<>(List.of(), pageable.getPageNumber(), pageable.getPageSize(), 0, 0);
        }

        Page<TaskEntity> page = taskRepository.findByAssigneeMemberIdIn(projectMemberIds, pageable);
        Map<UUID, ProjectEntity> projects = projectRepository
                .findAllById(page.getContent().stream().map(TaskEntity::getProjectId).collect(Collectors.toSet()))
                .stream()
                .collect(Collectors.toMap(ProjectEntity::getId, Function.identity()));
        Map<UUID, MemberRef> refs = resolveMemberRefs(page.getContent());

        List<TaskView> items = page.getContent().stream()
                .map(t -> {
                    ProjectEntity p = projects.get(t.getProjectId());
                    String code = p != null ? p.getCode() : "TASK";
                    return new TaskView(
                            t,
                            code,
                            refs.get(t.getCreatedByMemberId()),
                            t.getAssigneeMemberId() != null ? refs.get(t.getAssigneeMemberId()) : null,
                            List.of()
                    );
                })
                .toList();

        return new PageResponse<>(items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    @Transactional
    public TaskView createTask(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            String title,
            String description,
            TaskType taskType,
            TaskPriority priority,
            LocalDate dueDate
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_CREATE
        );

        ProjectEntity lockedProject = projectRepository.findByIdAndWorkspaceIdForUpdate(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project not found."));
        long taskNumber = lockedProject.getNextTaskNumber();
        lockedProject.setNextTaskNumber(taskNumber + 1);
        projectRepository.save(lockedProject);

        Instant now = clock.instant();
        TaskEntity task = new TaskEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                taskNumber,
                title.trim(),
                description.trim(),
                taskType,
                priority != null ? priority : TaskPriority.MEDIUM,
                TaskStatus.TODO,
                access.projectMember().getId(),
                null,
                null,
                taskType == TaskType.SOFTWARE ? lockedProject.getDefaultTargetBranch() : null,
                null,
                dueDate,
                now,
                now
        );
        taskRepository.save(task);

        auditService.recordProject(
                workspaceId,
                projectId,
                actor.userId(),
                "TASK_CREATED",
                "TASK",
                task.getId(),
                Map.of("taskKey", lockedProject.getCode() + "-" + taskNumber, "taskType", taskType.name())
        );

        return toTaskView(task, access, resolveMemberRefs(List.of(task)));
    }

    @Transactional(readOnly = true)
    public TaskView getTask(AuthenticatedUser actor, UUID workspaceId, UUID projectId, UUID taskId) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_VIEW
        );
        TaskEntity task = loadVisibleTask(workspaceId, projectId, taskId, access);
        return toTaskView(task, access, resolveMemberRefs(List.of(task)));
    }

    @Transactional
    public TaskView updateMetadata(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            long expectedVersion,
            String title,
            String description,
            TaskPriority priority,
            LocalDate dueDate
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_UPDATE_METADATA
        );
        TaskEntity task = loadTaskWithVersion(workspaceId, projectId, taskId, expectedVersion);
        if (task.getStatus() == TaskStatus.DONE) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Completed tasks cannot be modified.");
        }

        if (title != null) task.setTitle(title.trim());
        if (description != null) task.setDescription(description.trim());
        if (priority != null) task.setPriority(priority);
        if (dueDate != null) task.setDueDate(dueDate);
        task.setUpdatedAt(clock.instant());
        taskRepository.saveAndFlush(task);

        auditService.recordProject(
                workspaceId, projectId, actor.userId(), "TASK_METADATA_UPDATED", "TASK", task.getId(), Map.of()
        );
        return toTaskView(task, access, resolveMemberRefs(List.of(task)));
    }

    @Transactional
    public TaskView assignTask(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            long expectedVersion,
            UUID assigneeMemberId
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_ASSIGN
        );
        TaskEntity task = loadTaskWithVersion(workspaceId, projectId, taskId, expectedVersion);
        if (task.getStatus() != TaskStatus.TODO) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Tasks can only be assigned while in TODO status.");
        }

        if (assigneeMemberId != null) {
            ProjectMemberEntity target = projectMemberRepository
                    .findByIdAndWorkspaceIdAndProjectId(assigneeMemberId, workspaceId, projectId)
                    .filter(m -> m.getStatus() == ProjectMemberStatus.ACTIVE)
                    .orElseThrow(() -> ApiException.notFound("Target project member not found."));
            if (!authorizationService.canWork(target.getRole(), access.settings())) {
                throw ApiException.forbidden("Target member role is not allowed to execute tasks in this project.");
            }
        }

        task.setAssigneeMemberId(assigneeMemberId);
        task.setUpdatedAt(clock.instant());
        taskRepository.saveAndFlush(task);

        auditService.recordProject(
                workspaceId,
                projectId,
                actor.userId(),
                "TASK_ASSIGNED",
                "TASK",
                task.getId(),
                Map.of("assigneeMemberId", assigneeMemberId != null ? assigneeMemberId.toString() : "UNASSIGNED")
        );
        return toTaskView(task, access, resolveMemberRefs(List.of(task)));
    }

    @Transactional
    public TaskView claimTask(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            long expectedVersion
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_CLAIM
        );
        TaskEntity task = loadTaskWithVersion(workspaceId, projectId, taskId, expectedVersion);

        if (task.getStatus() != TaskStatus.TODO) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only TODO tasks can be claimed.");
        }
        if (task.getAssigneeMemberId() != null) {
            throw ApiException.conflict(ErrorCode.TASK_ALREADY_CLAIMED, "Task is already assigned.");
        }

        Instant now = clock.instant();
        task.setAssigneeMemberId(access.projectMember().getId());
        task.setStatus(TaskStatus.IN_PROGRESS);
        if (task.getStartedAt() == null) {
            task.setStartedAt(now);
        }
        task.setUpdatedAt(now);
        taskRepository.saveAndFlush(task);

        auditService.recordProject(
                workspaceId, projectId, actor.userId(), "TASK_CLAIMED", "TASK", task.getId(), Map.of()
        );
        return toTaskView(task, access, resolveMemberRefs(List.of(task)));
    }

    @Transactional
    public TaskView startTask(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            long expectedVersion
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_START
        );
        TaskEntity task = loadTaskWithVersion(workspaceId, projectId, taskId, expectedVersion);

        if (task.getStatus() != TaskStatus.TODO) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only TODO tasks can be started.");
        }
        if (!access.projectMember().getId().equals(task.getAssigneeMemberId())) {
            throw ApiException.forbidden("You can only start tasks assigned to you.");
        }

        Instant now = clock.instant();
        task.setStatus(TaskStatus.IN_PROGRESS);
        if (task.getStartedAt() == null) {
            task.setStartedAt(now);
        }
        task.setUpdatedAt(now);
        taskRepository.saveAndFlush(task);

        auditService.recordProject(
                workspaceId, projectId, actor.userId(), "TASK_STARTED", "TASK", task.getId(), Map.of()
        );
        return toTaskView(task, access, resolveMemberRefs(List.of(task)));
    }

    @Transactional
    public TaskView releaseTask(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            long expectedVersion
    ) {
        ProjectAccess access = authorizationService.requireProjectContentAccess(actor, workspaceId, projectId);
        TaskEntity task = loadTaskWithVersion(workspaceId, projectId, taskId, expectedVersion);

        if (task.getStatus() != TaskStatus.IN_PROGRESS) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only IN_PROGRESS tasks can be released.");
        }

        boolean isAssignee = access.projectMember().getId().equals(task.getAssigneeMemberId());
        boolean allowed = (isAssignee && authorizationService.hasProjectPermission(
                access.projectMember().getRole(), access.settings(), Permission.TASK_RELEASE_OWN))
                || authorizationService.hasProjectPermission(
                        access.projectMember().getRole(), access.settings(), Permission.TASK_RELEASE_MANAGED);

        if (!allowed) {
            throw ApiException.forbidden("You do not have permission to release this task.");
        }

        task.setStatus(TaskStatus.TODO);
        task.setAssigneeMemberId(null);
        task.setUpdatedAt(clock.instant());
        taskRepository.saveAndFlush(task);

        auditService.recordProject(
                workspaceId, projectId, actor.userId(), "TASK_RELEASED", "TASK", task.getId(), Map.of()
        );
        return toTaskView(task, access, resolveMemberRefs(List.of(task)));
    }

    @Transactional
    public TaskView updateTechnicalInfo(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            long expectedVersion,
            String sourceBranch,
            String targetBranch,
            String mergeRequestUrl
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_TECHNICAL_INFO
        );
        TaskEntity task = loadTaskWithVersion(workspaceId, projectId, taskId, expectedVersion);

        if (task.getTaskType() != TaskType.SOFTWARE) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Technical delivery fields apply only to SOFTWARE tasks.");
        }
        if (task.getStatus() != TaskStatus.IN_PROGRESS) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Technical info can only be edited while IN_PROGRESS.");
        }
        if (!access.projectMember().getId().equals(task.getAssigneeMemberId())) {
            throw ApiException.forbidden("Only the assignee can update technical delivery info.");
        }

        String normalizedMr = normalizeOptional(mergeRequestUrl);
        if (normalizedMr != null) {
            validateHttpUrl(normalizedMr);
        }

        task.setSourceBranch(normalizeOptional(sourceBranch));
        task.setTargetBranch(normalizeOptional(targetBranch));
        task.setMergeRequestUrl(normalizedMr);
        task.setUpdatedAt(clock.instant());
        taskRepository.saveAndFlush(task);

        auditService.recordProject(
                workspaceId, projectId, actor.userId(), "TASK_TECHNICAL_INFO_UPDATED", "TASK", task.getId(), Map.of()
        );
        return toTaskView(task, access, resolveMemberRefs(List.of(task)));
    }

    @Transactional
    public ProgressNoteResult addProgressNote(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            long expectedVersion,
            String body
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_PROGRESS_NOTE
        );
        TaskEntity task = loadTaskWithVersion(workspaceId, projectId, taskId, expectedVersion);

        if (task.getStatus() != TaskStatus.IN_PROGRESS) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Progress notes can only be added while IN_PROGRESS.");
        }
        if (!access.projectMember().getId().equals(task.getAssigneeMemberId())) {
            throw ApiException.forbidden("Only the assignee can add progress notes.");
        }

        Instant now = clock.instant();
        TaskProgressNoteEntity note = new TaskProgressNoteEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                taskId,
                access.projectMember().getId(),
                body.trim(),
                now
        );
        progressNoteRepository.save(note);

        // Touch task to bump optimistic lock version as required by API contract.
        task.setUpdatedAt(now);
        taskRepository.saveAndFlush(task);

        auditService.recordProject(
                workspaceId, projectId, actor.userId(), "TASK_PROGRESS_NOTE_ADDED", "TASK", task.getId(), Map.of()
        );

        Map<UUID, MemberRef> refs = resolveMemberRefs(List.of(task));
        return new ProgressNoteResult(
                toTaskView(task, access, refs),
                new ProgressNoteView(note, refs.get(note.getAuthorMemberId()))
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<ProgressNoteView> listProgressNotes(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            Pageable pageable
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_VIEW
        );
        loadVisibleTask(workspaceId, projectId, taskId, access);

        Page<TaskProgressNoteEntity> page = progressNoteRepository
                .findByWorkspaceIdAndProjectIdAndTaskIdOrderByCreatedAtAsc(workspaceId, projectId, taskId, pageable);

        Set<UUID> authorIds = page.getContent().stream()
                .map(TaskProgressNoteEntity::getAuthorMemberId)
                .collect(Collectors.toSet());
        Map<UUID, MemberRef> refs = resolveMemberRefsByIds(authorIds);

        List<ProgressNoteView> items = page.getContent().stream()
                .map(n -> new ProgressNoteView(n, refs.get(n.getAuthorMemberId())))
                .toList();

        return new PageResponse<>(items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    public TaskEntity loadTaskWithVersion(UUID workspaceId, UUID projectId, UUID taskId, long expectedVersion) {
        TaskEntity task = taskRepository.findByIdAndWorkspaceIdAndProjectId(taskId, workspaceId, projectId)
                .orElseThrow(() -> ApiException.notFound("Task not found."));
        if (task.getVersion() != expectedVersion) {
            throw ApiException.conflict(
                    ErrorCode.VERSION_CONFLICT,
                    "Task has been updated by another operation. Please refresh and try again."
            );
        }
        return task;
    }

    public TaskView buildTaskView(TaskEntity task, ProjectAccess access) {
        return toTaskView(task, access, resolveMemberRefs(List.of(task)));
    }

    public Map<UUID, MemberRef> resolveMemberRefsByIds(Set<UUID> projectMemberIds) {
        if (projectMemberIds.isEmpty()) {
            return Map.of();
        }
        List<ProjectMemberEntity> pms = projectMemberRepository.findAllById(projectMemberIds);
        Map<UUID, WorkspaceMemberEntity> wms = workspaceMemberRepository
                .findAllById(pms.stream().map(ProjectMemberEntity::getWorkspaceMemberId).toList())
                .stream()
                .collect(Collectors.toMap(WorkspaceMemberEntity::getId, Function.identity()));
        Map<UUID, UserEntity> users = userRepository
                .findAllById(wms.values().stream().map(WorkspaceMemberEntity::getUserId).toList())
                .stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));

        return pms.stream().collect(Collectors.toMap(
                ProjectMemberEntity::getId,
                pm -> {
                    WorkspaceMemberEntity wm = wms.get(pm.getWorkspaceMemberId());
                    UserEntity u = wm != null ? users.get(wm.getUserId()) : null;
                    return new MemberRef(pm.getId(), u != null ? u.getFullName() : "Unknown");
                }
        ));
    }

    private TaskEntity loadVisibleTask(UUID workspaceId, UUID projectId, UUID taskId, ProjectAccess access) {
        TaskEntity task = taskRepository.findByIdAndWorkspaceIdAndProjectId(taskId, workspaceId, projectId)
                .orElseThrow(() -> ApiException.notFound("Task not found."));

        boolean restricted = access.projectMember().getRole() == ProjectRole.DEVELOPER
                && !access.settings().isAllowDeveloperViewOthers();
        if (restricted && task.getAssigneeMemberId() != null
                && !task.getAssigneeMemberId().equals(access.projectMember().getId())) {
            throw ApiException.notFound("Task not found.");
        }
        return task;
    }

    private Map<UUID, MemberRef> resolveMemberRefs(List<TaskEntity> tasks) {
        Set<UUID> ids = tasks.stream()
                .flatMap(t -> t.getAssigneeMemberId() != null
                        ? java.util.stream.Stream.of(t.getCreatedByMemberId(), t.getAssigneeMemberId())
                        : java.util.stream.Stream.of(t.getCreatedByMemberId()))
                .collect(Collectors.toSet());
        return resolveMemberRefsByIds(ids);
    }

    private TaskView toTaskView(TaskEntity task, ProjectAccess access, Map<UUID, MemberRef> refs) {
        return new TaskView(
                task,
                access.project().getCode(),
                refs.get(task.getCreatedByMemberId()),
                task.getAssigneeMemberId() != null ? refs.get(task.getAssigneeMemberId()) : null,
                computeAllowedActions(task, access)
        );
    }

    private List<String> computeAllowedActions(TaskEntity task, ProjectAccess access) {
        List<String> actions = new ArrayList<>();
        ProjectRole role = access.projectMember().getRole();
        ProjectSettingsEntity settings = access.settings();
        boolean isAssignee = access.projectMember().getId().equals(task.getAssigneeMemberId());

        if (task.getStatus() != TaskStatus.DONE
                && authorizationService.hasProjectPermission(role, settings, Permission.TASK_UPDATE_METADATA)) {
            actions.add("TASK_UPDATE_METADATA");
        }
        if (task.getStatus() == TaskStatus.TODO) {
            if (authorizationService.hasProjectPermission(role, settings, Permission.TASK_ASSIGN)) {
                actions.add("TASK_ASSIGN");
            }
            if (task.getAssigneeMemberId() == null
                    && authorizationService.hasProjectPermission(role, settings, Permission.TASK_CLAIM)) {
                actions.add("TASK_CLAIM");
            }
            if (isAssignee && authorizationService.hasProjectPermission(role, settings, Permission.TASK_START)) {
                actions.add("TASK_START");
            }
        } else if (task.getStatus() == TaskStatus.IN_PROGRESS) {
            if (isAssignee && authorizationService.canWork(role, settings)) {
                if (task.getTaskType() == TaskType.SOFTWARE) {
                    actions.add("TASK_TECHNICAL_INFO");
                }
                actions.add("TASK_PROGRESS_NOTE");
                actions.add("TASK_SUBMIT");
                if (authorizationService.hasProjectPermission(role, settings, Permission.TASK_RELEASE_OWN)) {
                    actions.add("TASK_RELEASE_OWN");
                }
            } else if (authorizationService.hasProjectPermission(role, settings, Permission.TASK_RELEASE_MANAGED)) {
                actions.add("TASK_RELEASE_MANAGED");
            }
        }
        return actions;
    }

    private void validateHttpUrl(String url) {
        try {
            URI uri = URI.create(url);
            String scheme = uri.getScheme();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
                throw ApiException.validation("Merge request URL must use http or https.", List.of());
            }
        } catch (IllegalArgumentException ex) {
            throw ApiException.validation("Invalid merge request URL.", List.of());
        }
    }

    private String normalizeOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
