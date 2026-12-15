package com.mehmetatakankilic.taskmanagement.application.authorization;

import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceRepository;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Centralized Scoped RBAC and policy evaluation engine implementing
 * {@code docs/architecture/rbac-permission-matrix.md}.
 *
 * <p>Key security invariants:
 * <ul>
 *     <li>Default-deny on all protected operations</li>
 *     <li>404 on unknown/inaccessible tenants or private projects (prevents resource leakage)</li>
 *     <li>403 only when the actor is an active member of the known scope but lacks permission</li>
 *     <li>AD-01: Workspace OWNER/ADMIN has explicit membership/invitation management scope,
 *         never implicit access to private project tasks, submissions, settings, or audit logs</li>
 * </ul>
 */
@Service
@Transactional(readOnly = true)
public class AuthorizationService {

    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final ProjectRepository projectRepository;
    private final ProjectSettingsRepository projectSettingsRepository;
    private final ProjectMemberRepository projectMemberRepository;

    public AuthorizationService(
            WorkspaceRepository workspaceRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            ProjectRepository projectRepository,
            ProjectSettingsRepository projectSettingsRepository,
            ProjectMemberRepository projectMemberRepository
    ) {
        this.workspaceRepository = workspaceRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.projectRepository = projectRepository;
        this.projectSettingsRepository = projectSettingsRepository;
        this.projectMemberRepository = projectMemberRepository;
    }

    public void requirePlatformAdmin(AuthenticatedUser actor) {
        if (!actor.isPlatformAdmin()) {
            throw ApiException.forbidden("Platform administrator access is required.");
        }
    }

    public WorkspaceAccess requireWorkspaceMember(AuthenticatedUser actor, UUID workspaceId) {
        WorkspaceMemberEntity member = workspaceMemberRepository
                .findByWorkspaceIdAndUserIdAndStatus(workspaceId, actor.userId(), WorkspaceMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.notFound("Workspace not found."));

        WorkspaceEntity workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> ApiException.notFound("Workspace not found."));

        return new WorkspaceAccess(workspace, member);
    }

    public WorkspaceAccess requireWorkspacePermission(
            AuthenticatedUser actor,
            UUID workspaceId,
            Permission permission
    ) {
        WorkspaceAccess access = requireWorkspaceMember(actor, workspaceId);
        if (!hasWorkspacePermission(access.member().getRole(), permission)) {
            throw ApiException.forbidden("You do not have permission for this workspace operation.");
        }
        return access;
    }

    public ProjectAccess requireProjectContentAccess(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId
    ) {
        WorkspaceAccess wsAccess = requireWorkspaceMember(actor, workspaceId);

        ProjectEntity project = projectRepository.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project not found."));

        // AD-01: Private project content requires an active project membership.
        ProjectMemberEntity projectMember = projectMemberRepository
                .findByProjectIdAndWorkspaceMemberIdAndStatus(
                        projectId,
                        wsAccess.member().getId(),
                        ProjectMemberStatus.ACTIVE
                )
                .orElseThrow(() -> ApiException.notFound("Project not found."));

        ProjectSettingsEntity settings = projectSettingsRepository
                .findByProjectIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project settings not found."));

        return new ProjectAccess(wsAccess.workspace(), wsAccess.member(), project, settings, projectMember);
    }

    public ProjectAccess requireProjectPermission(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            Permission permission
    ) {
        if (isWorkspaceDelegatedProjectManagement(permission)) {
            return requireProjectManagementPermission(actor, workspaceId, projectId, permission);
        }

        ProjectAccess access = requireProjectContentAccess(actor, workspaceId, projectId);
        if (!hasProjectPermission(access.projectMember().getRole(), access.settings(), permission)) {
            throw ApiException.forbidden("You do not have permission for this project operation.");
        }
        return access;
    }

    /**
     * Allows reading the project member roster for any active project member
     * as well as workspace OWNER/ADMIN (management scope), while hiding private
     * projects from non-member workspace MEMBERs with 404.
     */
    public ProjectAccess requireProjectMembersView(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId
    ) {
        WorkspaceAccess wsAccess = requireWorkspaceMember(actor, workspaceId);

        ProjectEntity project = projectRepository.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project not found."));

        ProjectSettingsEntity settings = projectSettingsRepository
                .findByProjectIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project settings not found."));

        ProjectMemberEntity projectMember = projectMemberRepository
                .findByProjectIdAndWorkspaceMemberIdAndStatus(
                        projectId,
                        wsAccess.member().getId(),
                        ProjectMemberStatus.ACTIVE
                )
                .orElse(null);

        boolean wsAdminScope = wsAccess.member().getRole() == WorkspaceRole.OWNER
                || wsAccess.member().getRole() == WorkspaceRole.ADMIN;

        if (!wsAdminScope && projectMember == null) {
            throw ApiException.notFound("Project not found.");
        }

        return new ProjectAccess(wsAccess.workspace(), wsAccess.member(), project, settings, projectMember);
    }

    private ProjectAccess requireProjectManagementPermission(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            Permission permission
    ) {
        WorkspaceAccess wsAccess = requireWorkspaceMember(actor, workspaceId);

        ProjectEntity project = projectRepository.findByIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project not found."));

        ProjectSettingsEntity settings = projectSettingsRepository
                .findByProjectIdAndWorkspaceId(projectId, workspaceId)
                .orElseThrow(() -> ApiException.notFound("Project settings not found."));

        ProjectMemberEntity projectMember = projectMemberRepository
                .findByProjectIdAndWorkspaceMemberIdAndStatus(
                        projectId,
                        wsAccess.member().getId(),
                        ProjectMemberStatus.ACTIVE
                )
                .orElse(null);

        boolean wsAdminScope = wsAccess.member().getRole() == WorkspaceRole.OWNER
                || wsAccess.member().getRole() == WorkspaceRole.ADMIN;

        if (!wsAdminScope && projectMember == null) {
            throw ApiException.notFound("Project not found.");
        }

        boolean allowed = wsAdminScope
                || hasProjectPermission(projectMember.getRole(), settings, permission);

        if (!allowed) {
            throw ApiException.forbidden("You do not have permission for this project management operation.");
        }

        return new ProjectAccess(wsAccess.workspace(), wsAccess.member(), project, settings, projectMember);
    }

    public boolean hasWorkspacePermission(WorkspaceRole role, Permission permission) {
        return switch (permission) {
            case WORKSPACE_VIEW -> true;
            case WORKSPACE_OWNERSHIP_TRANSFER -> role == WorkspaceRole.OWNER;
            case WORKSPACE_SETTINGS_UPDATE,
                 WORKSPACE_MEMBERS_MANAGE,
                 WORKSPACE_MEMBER_REMOVE,
                 WORKSPACE_INVITE,
                 WORKSPACE_INVITATION_MANAGE,
                 PROJECT_CREATE,
                 PROJECT_METADATA_LIST,
                 WORKSPACE_AUDIT_VIEW -> role == WorkspaceRole.OWNER || role == WorkspaceRole.ADMIN;
            default -> false;
        };
    }

    public boolean hasProjectPermission(
            ProjectRole role,
            ProjectSettingsEntity settings,
            Permission permission
    ) {
        return switch (permission) {
            case PROJECT_VIEW, TASK_VIEW, SUBMISSION_HISTORY_VIEW -> true;
            case PROJECT_SETTINGS_UPDATE,
                 PROJECT_PERMISSIONS_UPDATE,
                 PROJECT_MEMBER_ROLE_UPDATE,
                 PROJECT_MEMBER_REMOVE -> role == ProjectRole.PROJECT_ADMIN;
            case PROJECT_MEMBER_ADD -> role == ProjectRole.PROJECT_ADMIN
                    || (role == ProjectRole.PROJECT_MANAGER && settings.isAllowManagerAddMember())
                    || (role == ProjectRole.TECH_LEAD && settings.isAllowTechLeadAddMember());
            case PROJECT_MEMBER_INVITE, PROJECT_INVITATION_MANAGE -> role == ProjectRole.PROJECT_ADMIN
                    || (role == ProjectRole.PROJECT_MANAGER && settings.isAllowManagerInvite())
                    || (role == ProjectRole.TECH_LEAD && settings.isAllowTechLeadInvite());
            case TASK_CREATE -> role == ProjectRole.PROJECT_ADMIN
                    || role == ProjectRole.PROJECT_MANAGER
                    || role == ProjectRole.TECH_LEAD
                    || (role == ProjectRole.DEVELOPER && settings.isAllowDeveloperCreateTask());
            case TASK_ASSIGN, TASK_UPDATE_METADATA, TASK_RELEASE_MANAGED -> role == ProjectRole.PROJECT_ADMIN
                    || role == ProjectRole.PROJECT_MANAGER
                    || role == ProjectRole.TECH_LEAD;
            case TASK_CLAIM -> canWork(role, settings)
                    && (role != ProjectRole.DEVELOPER || settings.isAllowDeveloperClaim());
            case TASK_START, TASK_PROGRESS_NOTE, TASK_TECHNICAL_INFO, TASK_SUBMIT -> canWork(role, settings);
            case TASK_RELEASE_OWN -> canWork(role, settings)
                    && (role != ProjectRole.DEVELOPER || settings.isAllowDeveloperRelease());
            case REVIEW_QUEUE_VIEW, TASK_APPROVE, TASK_REQUEST_REVISION -> canReview(role, settings);
            case PROJECT_AUDIT_VIEW -> role == ProjectRole.PROJECT_ADMIN
                    || role == ProjectRole.PROJECT_MANAGER
                    || (role == ProjectRole.TECH_LEAD && settings.isAllowTechLeadAuditView());
            default -> false;
        };
    }

    public boolean canWork(ProjectRole role, ProjectSettingsEntity settings) {
        return switch (role) {
            case DEVELOPER -> true;
            case PROJECT_ADMIN -> settings.isAllowAdminWork();
            case PROJECT_MANAGER -> settings.isAllowManagerWork();
            case TECH_LEAD -> settings.isAllowTechLeadWork();
            case VIEWER -> false;
        };
    }

    public boolean canReview(ProjectRole role, ProjectSettingsEntity settings) {
        return role == ProjectRole.PROJECT_ADMIN
                || role == ProjectRole.PROJECT_MANAGER
                || (role == ProjectRole.TECH_LEAD && settings.isAllowTechLeadReview());
    }

    public void validateWorkspaceRoleGrant(WorkspaceRole actorRole, WorkspaceRole targetRole) {
        if (targetRole == WorkspaceRole.OWNER) {
            throw ApiException.forbidden("OWNER role can only be assigned via ownership transfer.");
        }
        if (actorRole == WorkspaceRole.OWNER) {
            return;
        }
        if (actorRole == WorkspaceRole.ADMIN && targetRole == WorkspaceRole.MEMBER) {
            return;
        }
        throw ApiException.forbidden("You cannot grant the workspace role " + targetRole + ".");
    }

    public void validateProjectRoleGrant(
            WorkspaceRole workspaceRole,
            ProjectRole projectRole,
            ProjectSettingsEntity settings,
            ProjectRole targetRole
    ) {
        if (workspaceRole == WorkspaceRole.OWNER || workspaceRole == WorkspaceRole.ADMIN) {
            return;
        }
        if (projectRole == ProjectRole.PROJECT_ADMIN && targetRole != ProjectRole.PROJECT_ADMIN) {
            return;
        }
        boolean delegatedPmOrTl = (projectRole == ProjectRole.PROJECT_MANAGER
                && (settings.isAllowManagerAddMember() || settings.isAllowManagerInvite()))
                || (projectRole == ProjectRole.TECH_LEAD
                && (settings.isAllowTechLeadAddMember() || settings.isAllowTechLeadInvite()));

        if (delegatedPmOrTl && (targetRole == ProjectRole.DEVELOPER || targetRole == ProjectRole.VIEWER)) {
            return;
        }
        throw ApiException.forbidden("You cannot grant the project role " + targetRole + ".");
    }

    private boolean isWorkspaceDelegatedProjectManagement(Permission permission) {
        return permission == Permission.PROJECT_MEMBER_ADD
                || permission == Permission.PROJECT_MEMBER_ROLE_UPDATE
                || permission == Permission.PROJECT_MEMBER_REMOVE
                || permission == Permission.PROJECT_MEMBER_INVITE
                || permission == Permission.PROJECT_INVITATION_MANAGE;
    }
}
