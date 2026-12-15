package com.mehmetatakankilic.taskmanagement.application.project;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.application.authorization.WorkspaceAccess;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskEntity;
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

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Application service for project lifecycle, 17-toggle per-project settings,
 * and project membership management.
 */
@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectSettingsRepository projectSettingsRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final AuthorizationService authorizationService;
    private final AuditService auditService;
    private final Clock clock;

    public ProjectService(
            ProjectRepository projectRepository,
            ProjectSettingsRepository projectSettingsRepository,
            ProjectMemberRepository projectMemberRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            TaskRepository taskRepository,
            UserRepository userRepository,
            AuthorizationService authorizationService,
            AuditService auditService,
            Clock clock
    ) {
        this.projectRepository = projectRepository;
        this.projectSettingsRepository = projectSettingsRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.authorizationService = authorizationService;
        this.auditService = auditService;
        this.clock = clock;
    }

    public record ProjectSummary(
            ProjectEntity project,
            ProjectRole myRole,
            boolean contentAccessible
    ) {
    }

    public record ProjectMemberView(
            ProjectMemberEntity member,
            WorkspaceMemberEntity workspaceMember,
            UserEntity user
    ) {
    }

    public record EligibleWorkspaceMemberView(
            WorkspaceMemberEntity workspaceMember,
            UserEntity user
    ) {
    }

    public record WorkflowSettingsPatch(
            Boolean requireBranch,
            Boolean requireMergeRequest,
            Boolean reviewRequired,
            Boolean submissionNotesRequired,
            Boolean allowDeveloperClaim,
            Boolean allowDeveloperRelease,
            Boolean allowDeveloperViewOthers
    ) {
    }

    public record PermissionSettingsPatch(
            Boolean allowManagerInvite,
            Boolean allowTechLeadInvite,
            Boolean allowManagerAddMember,
            Boolean allowTechLeadAddMember,
            Boolean allowDeveloperCreateTask,
            Boolean allowAdminWork,
            Boolean allowManagerWork,
            Boolean allowTechLeadWork,
            Boolean allowTechLeadReview,
            Boolean allowTechLeadAuditView
    ) {
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectSummary> listProjects(
            AuthenticatedUser actor,
            UUID workspaceId,
            Pageable pageable
    ) {
        WorkspaceAccess wsAccess = authorizationService.requireWorkspaceMember(actor, workspaceId);

        Map<UUID, ProjectRole> myRolesByProjectId = projectMemberRepository
                .findByWorkspaceMemberIdAndStatus(wsAccess.member().getId(), ProjectMemberStatus.ACTIVE)
                .stream()
                .collect(Collectors.toMap(ProjectMemberEntity::getProjectId, ProjectMemberEntity::getRole));

        boolean wsAdmin = wsAccess.member().getRole() == WorkspaceRole.OWNER
                || wsAccess.member().getRole() == WorkspaceRole.ADMIN;

        if (wsAdmin) {
            Page<ProjectEntity> page = projectRepository.findByWorkspaceId(workspaceId, pageable);
            List<ProjectSummary> items = page.getContent().stream()
                    .map(p -> {
                        ProjectRole role = myRolesByProjectId.get(p.getId());
                        return new ProjectSummary(p, role, role != null);
                    })
                    .toList();
            return new PageResponse<>(items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
        }

        List<ProjectEntity> myProjects = projectRepository.findAllById(myRolesByProjectId.keySet())
                .stream()
                .filter(p -> p.getWorkspaceId().equals(workspaceId))
                .toList();

        List<ProjectSummary> all = myProjects.stream()
                .map(p -> new ProjectSummary(p, myRolesByProjectId.get(p.getId()), true))
                .toList();

        int page = pageable.getPageNumber();
        int size = pageable.getPageSize();
        int start = Math.min(page * size, all.size());
        int end = Math.min(start + size, all.size());
        int totalPages = size == 0 ? 0 : (int) Math.ceil((double) all.size() / size);
        return new PageResponse<>(all.subList(start, end), page, size, all.size(), totalPages);
    }

    @Transactional
    public ProjectSummary createProject(
            AuthenticatedUser actor,
            UUID workspaceId,
            String code,
            String name,
            String description,
            String repositoryUrl,
            String defaultTargetBranch,
            UUID initialAdminWorkspaceMemberId,
            boolean personalProfile
    ) {
        WorkspaceAccess wsAccess = authorizationService.requireWorkspacePermission(
                actor, workspaceId, Permission.PROJECT_CREATE
        );

        String normalizedCode = code.trim().toUpperCase(Locale.ROOT);
        if (projectRepository.existsByWorkspaceIdAndCode(workspaceId, normalizedCode)) {
            throw ApiException.conflict(ErrorCode.DUPLICATE_RESOURCE, "Project code already exists in this workspace.");
        }

        UUID adminWsMemberId = initialAdminWorkspaceMemberId != null
                ? initialAdminWorkspaceMemberId
                : wsAccess.member().getId();

        WorkspaceMemberEntity initialAdminWsMember = workspaceMemberRepository
                .findByIdAndWorkspaceId(adminWsMemberId, workspaceId)
                .filter(m -> m.getStatus() == WorkspaceMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Initial project admin must be an active workspace member."));

        Instant now = clock.instant();
        UUID projectId = UUID.randomUUID();

        ProjectEntity project = new ProjectEntity(
                projectId,
                workspaceId,
                normalizedCode,
                name.trim(),
                description == null ? "" : description.trim(),
                normalizeOptional(repositoryUrl),
                normalizeOptional(defaultTargetBranch),
                1L,
                wsAccess.member().getId(),
                now,
                now
        );
        projectRepository.save(project);

        ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projectId, workspaceId, now);
        boolean creatorIsInitialAdmin = initialAdminWsMember.getId().equals(wsAccess.member().getId());
        if (personalProfile && creatorIsInitialAdmin) {
            settings.setAllowAdminWork(true);
            settings.setReviewRequired(false);
        }
        projectSettingsRepository.save(settings);

        ProjectMemberEntity initialAdmin = new ProjectMemberEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                initialAdminWsMember.getId(),
                ProjectRole.PROJECT_ADMIN,
                ProjectMemberStatus.ACTIVE,
                now,
                null
        );
        projectMemberRepository.save(initialAdmin);

        auditService.recordWorkspace(
                workspaceId,
                actor.userId(),
                "PROJECT_CREATED",
                "PROJECT",
                projectId,
                Map.of("code", normalizedCode, "name", project.getName())
        );

        ProjectRole creatorRole = creatorIsInitialAdmin ? ProjectRole.PROJECT_ADMIN : null;
        return new ProjectSummary(project, creatorRole, creatorIsInitialAdmin);
    }

    @Transactional(readOnly = true)
    public ProjectAccess getProject(AuthenticatedUser actor, UUID workspaceId, UUID projectId) {
        return authorizationService.requireProjectPermission(actor, workspaceId, projectId, Permission.PROJECT_VIEW);
    }

    @Transactional
    public ProjectAccess updateMetadata(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            String name,
            String description,
            String repositoryUrl,
            String defaultTargetBranch
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.PROJECT_SETTINGS_UPDATE
        );
        ProjectEntity project = access.project();
        if (name != null) {
            project.setName(name.trim());
        }
        if (description != null) {
            project.setDescription(description.trim());
        }
        if (repositoryUrl != null) {
            project.setRepositoryUrl(normalizeOptional(repositoryUrl));
        }
        if (defaultTargetBranch != null) {
            project.setDefaultTargetBranch(normalizeOptional(defaultTargetBranch));
        }
        project.setUpdatedAt(clock.instant());
        projectRepository.save(project);

        auditService.recordProject(
                workspaceId,
                projectId,
                actor.userId(),
                "PROJECT_METADATA_UPDATED",
                "PROJECT",
                projectId,
                Map.of("name", project.getName())
        );
        return access;
    }

    @Transactional(readOnly = true)
    public ProjectSettingsEntity getSettings(AuthenticatedUser actor, UUID workspaceId, UUID projectId) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.PROJECT_SETTINGS_UPDATE
        );
        return access.settings();
    }

    @Transactional
    public ProjectSettingsEntity updateWorkflowSettings(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            WorkflowSettingsPatch patch
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.PROJECT_SETTINGS_UPDATE
        );
        ProjectSettingsEntity s = access.settings();
        if (patch.requireBranch() != null) s.setRequireBranch(patch.requireBranch());
        if (patch.requireMergeRequest() != null) s.setRequireMergeRequest(patch.requireMergeRequest());
        if (patch.reviewRequired() != null) s.setReviewRequired(patch.reviewRequired());
        if (patch.submissionNotesRequired() != null) s.setSubmissionNotesRequired(patch.submissionNotesRequired());
        if (patch.allowDeveloperClaim() != null) s.setAllowDeveloperClaim(patch.allowDeveloperClaim());
        if (patch.allowDeveloperRelease() != null) s.setAllowDeveloperRelease(patch.allowDeveloperRelease());
        if (patch.allowDeveloperViewOthers() != null) s.setAllowDeveloperViewOthers(patch.allowDeveloperViewOthers());
        s.setUpdatedAt(clock.instant());
        projectSettingsRepository.save(s);

        auditService.recordProject(
                workspaceId,
                projectId,
                actor.userId(),
                "PROJECT_WORKFLOW_SETTINGS_UPDATED",
                "PROJECT_SETTINGS",
                projectId,
                Map.of("reviewRequired", s.isReviewRequired())
        );
        return s;
    }

    @Transactional
    public ProjectSettingsEntity updatePermissionSettings(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            PermissionSettingsPatch patch
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.PROJECT_PERMISSIONS_UPDATE
        );
        ProjectSettingsEntity s = access.settings();
        if (patch.allowManagerInvite() != null) s.setAllowManagerInvite(patch.allowManagerInvite());
        if (patch.allowTechLeadInvite() != null) s.setAllowTechLeadInvite(patch.allowTechLeadInvite());
        if (patch.allowManagerAddMember() != null) s.setAllowManagerAddMember(patch.allowManagerAddMember());
        if (patch.allowTechLeadAddMember() != null) s.setAllowTechLeadAddMember(patch.allowTechLeadAddMember());
        if (patch.allowDeveloperCreateTask() != null) s.setAllowDeveloperCreateTask(patch.allowDeveloperCreateTask());
        if (patch.allowAdminWork() != null) s.setAllowAdminWork(patch.allowAdminWork());
        if (patch.allowManagerWork() != null) s.setAllowManagerWork(patch.allowManagerWork());
        if (patch.allowTechLeadWork() != null) s.setAllowTechLeadWork(patch.allowTechLeadWork());
        if (patch.allowTechLeadReview() != null) s.setAllowTechLeadReview(patch.allowTechLeadReview());
        if (patch.allowTechLeadAuditView() != null) s.setAllowTechLeadAuditView(patch.allowTechLeadAuditView());
        s.setUpdatedAt(clock.instant());
        projectSettingsRepository.save(s);

        auditService.recordProject(
                workspaceId,
                projectId,
                actor.userId(),
                "PROJECT_PERMISSION_SETTINGS_UPDATED",
                "PROJECT_SETTINGS",
                projectId,
                Map.of()
        );
        return s;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectMemberView> listMembers(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            Pageable pageable
    ) {
        authorizationService.requireProjectMembersView(actor, workspaceId, projectId);
        return loadActiveMembersPage(workspaceId, projectId, pageable, false, null);
    }

    @Transactional(readOnly = true)
    public PageResponse<ProjectMemberView> listAssignableMembers(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            Pageable pageable
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.TASK_ASSIGN
        );
        return loadActiveMembersPage(workspaceId, projectId, pageable, true, access.settings());
    }

    @Transactional(readOnly = true)
    public PageResponse<EligibleWorkspaceMemberView> listEligibleWorkspaceMembers(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            Pageable pageable
    ) {
        authorizationService.requireProjectPermission(actor, workspaceId, projectId, Permission.PROJECT_MEMBER_ADD);

        Page<WorkspaceMemberEntity> wsMembers = workspaceMemberRepository
                .findByWorkspaceIdAndStatus(workspaceId, WorkspaceMemberStatus.ACTIVE, Pageable.unpaged());
        Set<UUID> existingWsMemberIds = projectMemberRepository
                .findByWorkspaceIdAndProjectIdAndStatus(workspaceId, projectId, ProjectMemberStatus.ACTIVE, Pageable.unpaged())
                .getContent()
                .stream()
                .map(ProjectMemberEntity::getWorkspaceMemberId)
                .collect(Collectors.toSet());

        List<WorkspaceMemberEntity> eligible = wsMembers.getContent().stream()
                .filter(m -> !existingWsMemberIds.contains(m.getId()))
                .toList();

        List<UUID> userIds = eligible.stream().map(WorkspaceMemberEntity::getUserId).toList();
        Map<UUID, UserEntity> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));

        List<EligibleWorkspaceMemberView> all = eligible.stream()
                .map(m -> new EligibleWorkspaceMemberView(m, usersById.get(m.getUserId())))
                .toList();

        int page = pageable.getPageNumber();
        int size = pageable.getPageSize();
        int start = Math.min(page * size, all.size());
        int end = Math.min(start + size, all.size());
        int totalPages = size == 0 ? 0 : (int) Math.ceil((double) all.size() / size);
        return new PageResponse<>(all.subList(start, end), page, size, all.size(), totalPages);
    }

    @Transactional
    public ProjectMemberView addMember(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID workspaceMemberId,
            ProjectRole role
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.PROJECT_MEMBER_ADD
        );
        authorizationService.validateProjectRoleGrant(
                access.workspaceMember().getRole(),
                access.projectMember() != null ? access.projectMember().getRole() : null,
                access.settings(),
                role
        );

        WorkspaceMemberEntity wsMember = workspaceMemberRepository
                .findByIdAndWorkspaceId(workspaceMemberId, workspaceId)
                .filter(m -> m.getStatus() == WorkspaceMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Active workspace member not found."));

        boolean alreadyActive = projectMemberRepository
                .findByProjectIdAndWorkspaceMemberIdAndStatus(projectId, workspaceMemberId, ProjectMemberStatus.ACTIVE)
                .isPresent();
        if (alreadyActive) {
            throw ApiException.conflict(ErrorCode.DUPLICATE_MEMBER, "User is already an active member of this project.");
        }

        ProjectMemberEntity member = new ProjectMemberEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                workspaceMemberId,
                role,
                ProjectMemberStatus.ACTIVE,
                clock.instant(),
                null
        );
        projectMemberRepository.save(member);

        auditService.recordProject(
                workspaceId,
                projectId,
                actor.userId(),
                "PROJECT_MEMBER_ADDED",
                "PROJECT_MEMBER",
                member.getId(),
                Map.of("role", role.name(), "workspaceMemberId", workspaceMemberId.toString())
        );

        UserEntity user = userRepository.findById(wsMember.getUserId()).orElse(null);
        return new ProjectMemberView(member, wsMember, user);
    }

    @Transactional
    public ProjectMemberView changeMemberRole(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID projectMemberId,
            ProjectRole newRole
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.PROJECT_MEMBER_ROLE_UPDATE
        );
        projectRepository.findByIdAndWorkspaceIdForUpdate(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project not found."));

        ProjectMemberEntity target = projectMemberRepository
                .findByIdAndWorkspaceIdAndProjectId(projectMemberId, workspaceId, projectId)
                .filter(m -> m.getStatus() == ProjectMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Project member not found."));

        if (access.projectMember() != null && target.getId().equals(access.projectMember().getId())) {
            throw ApiException.forbidden("You cannot change your own project role.");
        }

        boolean wsAdmin = access.workspaceMember().getRole() == WorkspaceRole.OWNER
                || access.workspaceMember().getRole() == WorkspaceRole.ADMIN;
        if (!wsAdmin && target.getRole() == ProjectRole.PROJECT_ADMIN) {
            throw ApiException.forbidden("PROJECT_ADMIN cannot modify another PROJECT_ADMIN.");
        }

        authorizationService.validateProjectRoleGrant(
                access.workspaceMember().getRole(),
                access.projectMember() != null ? access.projectMember().getRole() : null,
                access.settings(),
                newRole
        );

        if (target.getRole() == ProjectRole.PROJECT_ADMIN && newRole != ProjectRole.PROJECT_ADMIN) {
            long adminCount = projectMemberRepository.countByProjectIdAndRoleAndStatus(
                    projectId, ProjectRole.PROJECT_ADMIN, ProjectMemberStatus.ACTIVE
            );
            if (adminCount <= 1) {
                throw ApiException.conflict(ErrorCode.INVALID_STATE, "Cannot demote the last active PROJECT_ADMIN.");
            }
        }

        ProjectRole previousRole = target.getRole();
        target.setRole(newRole);
        projectMemberRepository.save(target);

        auditService.recordProject(
                workspaceId,
                projectId,
                actor.userId(),
                "PROJECT_MEMBER_ROLE_CHANGED",
                "PROJECT_MEMBER",
                target.getId(),
                Map.of("previousRole", previousRole.name(), "newRole", newRole.name())
        );

        WorkspaceMemberEntity wsMember = workspaceMemberRepository.findById(target.getWorkspaceMemberId()).orElse(null);
        UserEntity user = wsMember != null ? userRepository.findById(wsMember.getUserId()).orElse(null) : null;
        return new ProjectMemberView(target, wsMember, user);
    }

    @Transactional
    public void removeMember(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID projectMemberId
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.PROJECT_MEMBER_REMOVE
        );
        projectRepository.findByIdAndWorkspaceIdForUpdate(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project not found."));

        ProjectMemberEntity target = projectMemberRepository
                .findByIdAndWorkspaceIdAndProjectId(projectMemberId, workspaceId, projectId)
                .filter(m -> m.getStatus() == ProjectMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Project member not found."));

        if (access.projectMember() != null && target.getId().equals(access.projectMember().getId())) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Use the leave endpoint to leave the project.");
        }

        boolean wsAdmin = access.workspaceMember().getRole() == WorkspaceRole.OWNER
                || access.workspaceMember().getRole() == WorkspaceRole.ADMIN;
        if (!wsAdmin && target.getRole() == ProjectRole.PROJECT_ADMIN) {
            throw ApiException.forbidden("PROJECT_ADMIN cannot remove another PROJECT_ADMIN.");
        }

        softRemoveProjectMember(target, actor.userId(), "PROJECT_MEMBER_REMOVED");
    }

    @Transactional
    public void leaveProject(AuthenticatedUser actor, UUID workspaceId, UUID projectId) {
        ProjectAccess access = authorizationService.requireProjectContentAccess(actor, workspaceId, projectId);
        projectRepository.findByIdAndWorkspaceIdForUpdate(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project not found."));
        softRemoveProjectMember(access.projectMember(), actor.userId(), "PROJECT_MEMBER_LEFT");
    }

    private void softRemoveProjectMember(ProjectMemberEntity target, UUID actorUserId, String auditAction) {
        if (target.getRole() == ProjectRole.PROJECT_ADMIN) {
            long adminCount = projectMemberRepository.countByProjectIdAndRoleAndStatus(
                    target.getProjectId(), ProjectRole.PROJECT_ADMIN, ProjectMemberStatus.ACTIVE
            );
            if (adminCount <= 1) {
                throw ApiException.conflict(ErrorCode.INVALID_STATE, "The last active PROJECT_ADMIN cannot be removed.");
            }
        }
        boolean hasActiveWork = taskRepository.existsByAssigneeMemberIdAndStatusIn(
                target.getId(), List.of(TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW)
        );
        if (hasActiveWork) {
            throw ApiException.conflict(
                    ErrorCode.INVALID_STATE,
                    "Member has IN_PROGRESS or IN_REVIEW tasks. Complete, review, or release them first."
            );
        }

        Instant now = clock.instant();
        List<TaskEntity> assignedTodoTasks = taskRepository.findByAssigneeMemberIdAndStatus(
                target.getId(), TaskStatus.TODO
        );
        if (!assignedTodoTasks.isEmpty()) {
            for (TaskEntity todo : assignedTodoTasks) {
                todo.setAssigneeMemberId(null);
                todo.setUpdatedAt(now);
            }
            taskRepository.saveAll(assignedTodoTasks);
        }

        target.setStatus(ProjectMemberStatus.REMOVED);
        target.setRemovedAt(now);
        projectMemberRepository.save(target);

        auditService.recordProject(
                target.getWorkspaceId(),
                target.getProjectId(),
                actorUserId,
                auditAction,
                "PROJECT_MEMBER",
                target.getId(),
                Map.of()
        );
    }

    private PageResponse<ProjectMemberView> loadActiveMembersPage(
            UUID workspaceId,
            UUID projectId,
            Pageable pageable,
            boolean assignableOnly,
            ProjectSettingsEntity settings
    ) {
        Page<ProjectMemberEntity> page = projectMemberRepository.findByWorkspaceIdAndProjectIdAndStatus(
                workspaceId, projectId, ProjectMemberStatus.ACTIVE, pageable
        );
        List<ProjectMemberEntity> members = page.getContent();
        if (assignableOnly && settings != null) {
            members = members.stream()
                    .filter(m -> authorizationService.canWork(m.getRole(), settings))
                    .toList();
        }

        List<UUID> wsMemberIds = members.stream().map(ProjectMemberEntity::getWorkspaceMemberId).toList();
        Map<UUID, WorkspaceMemberEntity> wsMembersById = workspaceMemberRepository.findAllById(wsMemberIds).stream()
                .collect(Collectors.toMap(WorkspaceMemberEntity::getId, Function.identity()));

        List<UUID> userIds = wsMembersById.values().stream().map(WorkspaceMemberEntity::getUserId).toList();
        Map<UUID, UserEntity> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));

        List<ProjectMemberView> items = members.stream()
                .map(m -> {
                    WorkspaceMemberEntity wm = wsMembersById.get(m.getWorkspaceMemberId());
                    UserEntity u = wm != null ? usersById.get(wm.getUserId()) : null;
                    return new ProjectMemberView(m, wm, u);
                })
                .toList();

        return new PageResponse<>(items, page.getNumber(), page.getSize(),
                assignableOnly ? items.size() : page.getTotalElements(),
                page.getTotalPages());
    }

    private String normalizeOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
