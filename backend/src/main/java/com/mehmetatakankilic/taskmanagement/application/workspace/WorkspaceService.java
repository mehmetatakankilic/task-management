package com.mehmetatakankilic.taskmanagement.application.workspace;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.WorkspaceAccess;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task.TaskRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsRepository;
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
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Application service for workspace lifecycle, tenant settings, membership management,
 * and ownership transfer.
 */
@Service
public class WorkspaceService {

    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceSettingsRepository workspaceSettingsRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final AuthorizationService authorizationService;
    private final AuditService auditService;
    private final Clock clock;

    public WorkspaceService(
            WorkspaceRepository workspaceRepository,
            WorkspaceSettingsRepository workspaceSettingsRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            ProjectMemberRepository projectMemberRepository,
            TaskRepository taskRepository,
            UserRepository userRepository,
            AuthorizationService authorizationService,
            AuditService auditService,
            Clock clock
    ) {
        this.workspaceRepository = workspaceRepository;
        this.workspaceSettingsRepository = workspaceSettingsRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.authorizationService = authorizationService;
        this.auditService = auditService;
        this.clock = clock;
    }

    public record WorkspaceSummary(WorkspaceEntity workspace, WorkspaceRole myRole) {
    }

    public record WorkspaceMemberView(WorkspaceMemberEntity member, UserEntity user) {
    }

    @Transactional(readOnly = true)
    public PageResponse<WorkspaceSummary> listMyWorkspaces(AuthenticatedUser actor, Pageable pageable) {
        List<WorkspaceMemberEntity> memberships = workspaceMemberRepository
                .findByUserIdAndStatus(actor.userId(), WorkspaceMemberStatus.ACTIVE);

        List<UUID> workspaceIds = memberships.stream()
                .map(WorkspaceMemberEntity::getWorkspaceId)
                .toList();
        Map<UUID, WorkspaceEntity> workspacesById = workspaceRepository.findAllById(workspaceIds)
                .stream()
                .collect(Collectors.toMap(WorkspaceEntity::getId, Function.identity()));

        List<WorkspaceSummary> all = memberships.stream()
                .filter(m -> workspacesById.containsKey(m.getWorkspaceId()))
                .map(m -> new WorkspaceSummary(workspacesById.get(m.getWorkspaceId()), m.getRole()))
                .toList();

        int page = pageable.getPageNumber();
        int size = pageable.getPageSize();
        int start = Math.min(page * size, all.size());
        int end = Math.min(start + size, all.size());
        int totalPages = size == 0 ? 0 : (int) Math.ceil((double) all.size() / size);

        return new PageResponse<>(all.subList(start, end), page, size, all.size(), totalPages);
    }

    @Transactional
    public WorkspaceSummary createWorkspace(AuthenticatedUser actor, String name) {
        Instant now = clock.instant();
        UUID workspaceId = UUID.randomUUID();

        WorkspaceEntity workspace = new WorkspaceEntity(
                workspaceId,
                name.trim(),
                actor.userId(),
                now,
                now
        );
        workspaceRepository.save(workspace);

        WorkspaceSettingsEntity settings = new WorkspaceSettingsEntity(workspaceId, false, now);
        workspaceSettingsRepository.save(settings);

        WorkspaceMemberEntity ownerMember = new WorkspaceMemberEntity(
                UUID.randomUUID(),
                workspaceId,
                actor.userId(),
                WorkspaceRole.OWNER,
                WorkspaceMemberStatus.ACTIVE,
                now,
                null
        );
        workspaceMemberRepository.save(ownerMember);

        auditService.recordWorkspace(
                workspaceId,
                actor.userId(),
                "WORKSPACE_CREATED",
                "WORKSPACE",
                workspaceId,
                Map.of("name", workspace.getName())
        );

        return new WorkspaceSummary(workspace, WorkspaceRole.OWNER);
    }

    @Transactional(readOnly = true)
    public WorkspaceSummary getWorkspace(AuthenticatedUser actor, UUID workspaceId) {
        WorkspaceAccess access = authorizationService.requireWorkspaceMember(actor, workspaceId);
        return new WorkspaceSummary(access.workspace(), access.member().getRole());
    }

    @Transactional(readOnly = true)
    public WorkspaceSettingsEntity getSettings(AuthenticatedUser actor, UUID workspaceId) {
        authorizationService.requireWorkspacePermission(actor, workspaceId, Permission.WORKSPACE_SETTINGS_UPDATE);
        return workspaceSettingsRepository.findById(workspaceId)
                .orElseThrow(() -> ApiException.notFound("Workspace settings not found."));
    }

    @Transactional
    public WorkspaceSettingsEntity updateSettings(
            AuthenticatedUser actor,
            UUID workspaceId,
            boolean allowExternalProjectInvitations
    ) {
        authorizationService.requireWorkspacePermission(actor, workspaceId, Permission.WORKSPACE_SETTINGS_UPDATE);
        WorkspaceSettingsEntity settings = workspaceSettingsRepository.findById(workspaceId)
                .orElseThrow(() -> ApiException.notFound("Workspace settings not found."));

        settings.setAllowExternalProjectInvitations(allowExternalProjectInvitations);
        settings.setUpdatedAt(clock.instant());
        workspaceSettingsRepository.save(settings);

        auditService.recordWorkspace(
                workspaceId,
                actor.userId(),
                "WORKSPACE_SETTINGS_UPDATED",
                "WORKSPACE_SETTINGS",
                workspaceId,
                Map.of("allowExternalProjectInvitations", allowExternalProjectInvitations)
        );
        return settings;
    }

    @Transactional(readOnly = true)
    public PageResponse<WorkspaceMemberView> listMembers(
            AuthenticatedUser actor,
            UUID workspaceId,
            Pageable pageable
    ) {
        authorizationService.requireWorkspacePermission(actor, workspaceId, Permission.WORKSPACE_MEMBERS_MANAGE);
        Page<WorkspaceMemberEntity> page = workspaceMemberRepository
                .findByWorkspaceIdAndStatus(workspaceId, WorkspaceMemberStatus.ACTIVE, pageable);

        List<UUID> userIds = page.getContent().stream().map(WorkspaceMemberEntity::getUserId).toList();
        Map<UUID, UserEntity> usersById = userRepository.findAllById(userIds)
                .stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));

        List<WorkspaceMemberView> items = page.getContent().stream()
                .map(m -> new WorkspaceMemberView(m, usersById.get(m.getUserId())))
                .toList();

        return new PageResponse<>(items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    @Transactional
    public WorkspaceMemberView changeMemberRole(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID workspaceMemberId,
            WorkspaceRole newRole
    ) {
        WorkspaceAccess access = authorizationService.requireWorkspacePermission(
                actor, workspaceId, Permission.WORKSPACE_MEMBERS_MANAGE
        );
        workspaceRepository.findByIdForUpdate(workspaceId)
                .orElseThrow(() -> ApiException.notFound("Workspace not found."));

        WorkspaceMemberEntity target = workspaceMemberRepository.findByIdAndWorkspaceId(workspaceMemberId, workspaceId)
                .filter(m -> m.getStatus() == WorkspaceMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Workspace member not found."));

        if (target.getId().equals(access.member().getId())) {
            throw ApiException.forbidden("You cannot change your own workspace role.");
        }
        if (target.getRole() == WorkspaceRole.OWNER) {
            throw ApiException.forbidden("Workspace OWNER role can only be changed via ownership transfer.");
        }
        if (access.member().getRole() == WorkspaceRole.ADMIN && target.getRole() == WorkspaceRole.ADMIN) {
            throw ApiException.forbidden("ADMIN cannot change another ADMIN's role.");
        }
        authorizationService.validateWorkspaceRoleGrant(access.member().getRole(), newRole);

        WorkspaceRole previousRole = target.getRole();
        target.setRole(newRole);
        workspaceMemberRepository.save(target);

        auditService.recordWorkspace(
                workspaceId,
                actor.userId(),
                "WORKSPACE_MEMBER_ROLE_CHANGED",
                "WORKSPACE_MEMBER",
                target.getId(),
                Map.of("previousRole", previousRole.name(), "newRole", newRole.name())
        );

        UserEntity user = userRepository.findById(target.getUserId()).orElse(null);
        return new WorkspaceMemberView(target, user);
    }

    @Transactional
    public void transferOwnership(AuthenticatedUser actor, UUID workspaceId, UUID targetWorkspaceMemberId) {
        WorkspaceAccess access = authorizationService.requireWorkspacePermission(
                actor, workspaceId, Permission.WORKSPACE_OWNERSHIP_TRANSFER
        );
        workspaceRepository.findByIdForUpdate(workspaceId)
                .orElseThrow(() -> ApiException.notFound("Workspace not found."));

        WorkspaceMemberEntity target = workspaceMemberRepository
                .findByIdAndWorkspaceId(targetWorkspaceMemberId, workspaceId)
                .filter(m -> m.getStatus() == WorkspaceMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Target workspace member not found."));

        if (target.getId().equals(access.member().getId())) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "You are already the workspace owner.");
        }

        WorkspaceMemberEntity currentOwner = access.member();
        currentOwner.setRole(WorkspaceRole.ADMIN);
        workspaceMemberRepository.saveAndFlush(currentOwner);

        target.setRole(WorkspaceRole.OWNER);
        workspaceMemberRepository.save(target);

        auditService.recordWorkspace(
                workspaceId,
                actor.userId(),
                "WORKSPACE_OWNERSHIP_TRANSFERRED",
                "WORKSPACE",
                workspaceId,
                Map.of("fromMemberId", currentOwner.getId().toString(), "toMemberId", target.getId().toString())
        );
    }

    @Transactional
    public void removeMember(AuthenticatedUser actor, UUID workspaceId, UUID workspaceMemberId) {
        WorkspaceAccess access = authorizationService.requireWorkspacePermission(
                actor, workspaceId, Permission.WORKSPACE_MEMBER_REMOVE
        );
        workspaceRepository.findByIdForUpdate(workspaceId)
                .orElseThrow(() -> ApiException.notFound("Workspace not found."));

        WorkspaceMemberEntity target = workspaceMemberRepository.findByIdAndWorkspaceId(workspaceMemberId, workspaceId)
                .filter(m -> m.getStatus() == WorkspaceMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Workspace member not found."));

        if (target.getId().equals(access.member().getId())) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Use the leave endpoint to leave the workspace.");
        }
        if (target.getRole() == WorkspaceRole.OWNER) {
            throw ApiException.forbidden("Cannot remove a workspace OWNER.");
        }
        if (access.member().getRole() == WorkspaceRole.ADMIN && target.getRole() == WorkspaceRole.ADMIN) {
            throw ApiException.forbidden("ADMIN cannot remove another ADMIN.");
        }

        softRemoveMemberAndProjectMemberships(target, actor.userId(), "WORKSPACE_MEMBER_REMOVED");
    }

    @Transactional
    public void leaveWorkspace(AuthenticatedUser actor, UUID workspaceId) {
        WorkspaceAccess access = authorizationService.requireWorkspaceMember(actor, workspaceId);
        workspaceRepository.findByIdForUpdate(workspaceId)
                .orElseThrow(() -> ApiException.notFound("Workspace not found."));

        WorkspaceMemberEntity self = access.member();
        if (self.getRole() == WorkspaceRole.OWNER) {
            long ownerCount = workspaceMemberRepository.countByWorkspaceIdAndRoleAndStatus(
                    workspaceId, WorkspaceRole.OWNER, WorkspaceMemberStatus.ACTIVE
            );
            if (ownerCount <= 1) {
                throw ApiException.conflict(
                        ErrorCode.INVALID_STATE,
                        "The last workspace OWNER cannot leave before transferring ownership."
                );
            }
        }

        softRemoveMemberAndProjectMemberships(self, actor.userId(), "WORKSPACE_MEMBER_LEFT");
    }

    private void softRemoveMemberAndProjectMemberships(
            WorkspaceMemberEntity member,
            UUID actorUserId,
            String auditAction
    ) {
        List<ProjectMemberEntity> activeProjectMemberships = projectMemberRepository
                .findByWorkspaceMemberIdAndStatus(member.getId(), ProjectMemberStatus.ACTIVE);

        for (ProjectMemberEntity pm : activeProjectMemberships) {
            if (pm.getRole() == ProjectRole.PROJECT_ADMIN) {
                long adminCount = projectMemberRepository.countByProjectIdAndRoleAndStatus(
                        pm.getProjectId(), ProjectRole.PROJECT_ADMIN, ProjectMemberStatus.ACTIVE
                );
                if (adminCount <= 1) {
                    throw ApiException.conflict(
                            ErrorCode.INVALID_STATE,
                            "Member is the last active PROJECT_ADMIN of a project. Assign another admin first."
                    );
                }
            }
            boolean hasActiveWork = taskRepository.existsByAssigneeMemberIdAndStatusIn(
                    pm.getId(), List.of(TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW)
            );
            if (hasActiveWork) {
                throw ApiException.conflict(
                        ErrorCode.INVALID_STATE,
                        "Member has IN_PROGRESS or IN_REVIEW tasks. Complete, review, or release them before removing membership."
                );
            }
        }

        Instant now = clock.instant();
        for (ProjectMemberEntity pm : activeProjectMemberships) {
            List<TaskEntity> assignedTodoTasks = taskRepository.findByAssigneeMemberIdAndStatus(
                    pm.getId(), TaskStatus.TODO
            );
            if (!assignedTodoTasks.isEmpty()) {
                for (TaskEntity todo : assignedTodoTasks) {
                    todo.setAssigneeMemberId(null);
                    todo.setUpdatedAt(now);
                }
                taskRepository.saveAll(assignedTodoTasks);
            }
            pm.setStatus(ProjectMemberStatus.REMOVED);
            pm.setRemovedAt(now);
        }
        projectMemberRepository.saveAll(activeProjectMemberships);

        member.setStatus(WorkspaceMemberStatus.REMOVED);
        member.setRemovedAt(now);
        workspaceMemberRepository.save(member);

        auditService.recordWorkspace(
                member.getWorkspaceId(),
                actorUserId,
                auditAction,
                "WORKSPACE_MEMBER",
                member.getId(),
                Map.of("userId", member.getUserId().toString())
        );
    }
}
