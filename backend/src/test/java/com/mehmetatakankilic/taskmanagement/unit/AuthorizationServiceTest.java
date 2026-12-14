package com.mehmetatakankilic.taskmanagement.unit;

import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.application.authorization.WorkspaceAccess;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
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
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link AuthorizationService}.
 * Covers RB-01 (platform admin), tenant isolation (404 vs 403), AD-01 (private project isolation),
 * 17 configurable project toggles, and role-grant boundaries without requiring a database.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AuthorizationService — Scoped RBAC & Policy Unit Tests")
class AuthorizationServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-15T10:00:00Z");

    @Mock
    private WorkspaceRepository workspaceRepository;

    @Mock
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private ProjectSettingsRepository projectSettingsRepository;

    @Mock
    private ProjectMemberRepository projectMemberRepository;

    @InjectMocks
    private AuthorizationService authorizationService;

    private static AuthenticatedUser actor(PlatformRole role) {
        return new AuthenticatedUser(
                UUID.randomUUID(),
                "user@example.com",
                "Test User",
                role,
                UUID.randomUUID(),
                NOW.plusSeconds(3600)
        );
    }

    private static WorkspaceEntity workspace(UUID workspaceId, UUID ownerId) {
        return new WorkspaceEntity(workspaceId, "Alpha Software", ownerId, NOW, NOW);
    }

    private static WorkspaceMemberEntity workspaceMember(UUID workspaceId, UUID userId, WorkspaceRole role) {
        return new WorkspaceMemberEntity(
                UUID.randomUUID(),
                workspaceId,
                userId,
                role,
                WorkspaceMemberStatus.ACTIVE,
                NOW,
                null
        );
    }

    private static ProjectEntity project(UUID workspaceId, UUID projectId, UUID createdByMemberId) {
        return new ProjectEntity(
                projectId,
                workspaceId,
                "ECOM",
                "E-Commerce Platform",
                "Test project",
                null,
                "main",
                1L,
                createdByMemberId,
                NOW,
                NOW
        );
    }

    private static ProjectMemberEntity projectMember(
            UUID workspaceId,
            UUID projectId,
            UUID workspaceMemberId,
            ProjectRole role
    ) {
        return new ProjectMemberEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                workspaceMemberId,
                role,
                ProjectMemberStatus.ACTIVE,
                NOW,
                null
        );
    }

    // =========================================================================
    // 1. Platform Scope (RB-01)
    // =========================================================================

    @Nested
    @DisplayName("Platform Scope (RB-01)")
    class PlatformScopeTests {

        @Test
        @DisplayName("PLATFORM_ADMIN passes platform admin check")
        void allowsPlatformAdmin() {
            AuthenticatedUser admin = actor(PlatformRole.PLATFORM_ADMIN);

            assertThatCode(() -> authorizationService.requirePlatformAdmin(admin))
                    .doesNotThrowAnyException();
        }

        @Test
        @DisplayName("Standard USER receives 403 FORBIDDEN on platform admin check")
        void rejectsStandardUser() {
            AuthenticatedUser user = actor(PlatformRole.USER);

            assertThatThrownBy(() -> authorizationService.requirePlatformAdmin(user))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }
    }

    // =========================================================================
    // 2. Workspace Scope & Tenant Isolation
    // =========================================================================

    @Nested
    @DisplayName("Workspace Scope & Tenant Isolation")
    class WorkspaceScopeTests {

        @Test
        @DisplayName("Non-member receives 404 RESOURCE_NOT_FOUND to prevent tenant leakage")
        void nonMemberGets404Not403() {
            // Arrange
            AuthenticatedUser outsider = actor(PlatformRole.USER);
            UUID workspaceId = UUID.randomUUID();
            when(workspaceMemberRepository.findByWorkspaceIdAndUserIdAndStatus(
                    workspaceId, outsider.userId(), WorkspaceMemberStatus.ACTIVE))
                    .thenReturn(Optional.empty());

            // Act & Assert
            assertThatThrownBy(() -> authorizationService.requireWorkspaceMember(outsider, workspaceId))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.RESOURCE_NOT_FOUND);
        }

        @Test
        @DisplayName("Workspace MEMBER receives 403 FORBIDDEN when trying to create a project")
        void memberCannotCreateProject() {
            // Arrange
            AuthenticatedUser memberUser = actor(PlatformRole.USER);
            UUID workspaceId = UUID.randomUUID();
            WorkspaceMemberEntity wsMember = workspaceMember(workspaceId, memberUser.userId(), WorkspaceRole.MEMBER);
            WorkspaceEntity ws = workspace(workspaceId, UUID.randomUUID());

            when(workspaceMemberRepository.findByWorkspaceIdAndUserIdAndStatus(
                    workspaceId, memberUser.userId(), WorkspaceMemberStatus.ACTIVE))
                    .thenReturn(Optional.of(wsMember));
            when(workspaceRepository.findById(workspaceId)).thenReturn(Optional.of(ws));

            // Act & Assert
            assertThatThrownBy(() -> authorizationService.requireWorkspacePermission(
                    memberUser, workspaceId, Permission.PROJECT_CREATE))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }

        @Test
        @DisplayName("Workspace ADMIN can create a project but cannot transfer ownership")
        void adminCanCreateProjectButCannotTransferOwnership() {
            // Arrange
            AuthenticatedUser adminUser = actor(PlatformRole.USER);
            UUID workspaceId = UUID.randomUUID();
            WorkspaceMemberEntity wsAdmin = workspaceMember(workspaceId, adminUser.userId(), WorkspaceRole.ADMIN);
            WorkspaceEntity ws = workspace(workspaceId, UUID.randomUUID());

            when(workspaceMemberRepository.findByWorkspaceIdAndUserIdAndStatus(
                    workspaceId, adminUser.userId(), WorkspaceMemberStatus.ACTIVE))
                    .thenReturn(Optional.of(wsAdmin));
            when(workspaceRepository.findById(workspaceId)).thenReturn(Optional.of(ws));

            // Act
            WorkspaceAccess access = authorizationService.requireWorkspacePermission(
                    adminUser, workspaceId, Permission.PROJECT_CREATE);

            // Assert
            assertThat(access.member().getRole()).isEqualTo(WorkspaceRole.ADMIN);
            assertThatThrownBy(() -> authorizationService.requireWorkspacePermission(
                    adminUser, workspaceId, Permission.WORKSPACE_OWNERSHIP_TRANSFER))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }
    }

    // =========================================================================
    // 3. AD-01 Private Project Content Isolation
    // =========================================================================

    @Nested
    @DisplayName("AD-01 Private Project Isolation")
    class Ad01IsolationTests {

        @Test
        @DisplayName("Workspace OWNER who is NOT a project member gets 404 on private project task content")
        void workspaceOwnerWithoutProjectMembershipCannotViewTasks() {
            // Arrange
            AuthenticatedUser ownerUser = actor(PlatformRole.USER);
            UUID workspaceId = UUID.randomUUID();
            UUID projectId = UUID.randomUUID();
            WorkspaceMemberEntity wsOwner = workspaceMember(workspaceId, ownerUser.userId(), WorkspaceRole.OWNER);
            WorkspaceEntity ws = workspace(workspaceId, ownerUser.userId());
            ProjectEntity privateProject = project(workspaceId, projectId, UUID.randomUUID());

            when(workspaceMemberRepository.findByWorkspaceIdAndUserIdAndStatus(
                    workspaceId, ownerUser.userId(), WorkspaceMemberStatus.ACTIVE))
                    .thenReturn(Optional.of(wsOwner));
            when(workspaceRepository.findById(workspaceId)).thenReturn(Optional.of(ws));
            when(projectRepository.findByIdAndWorkspaceId(projectId, workspaceId))
                    .thenReturn(Optional.of(privateProject));
            when(projectMemberRepository.findByProjectIdAndWorkspaceMemberIdAndStatus(
                    projectId, wsOwner.getId(), ProjectMemberStatus.ACTIVE))
                    .thenReturn(Optional.empty());

            // Act & Assert
            assertThatThrownBy(() -> authorizationService.requireProjectPermission(
                    ownerUser, workspaceId, projectId, Permission.TASK_VIEW))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.RESOURCE_NOT_FOUND);
        }

        @Test
        @DisplayName("Workspace OWNER who is NOT a project member CAN add members via explicit management scope")
        void workspaceOwnerCanManageMembersOfUnjoinedProject() {
            // Arrange
            AuthenticatedUser ownerUser = actor(PlatformRole.USER);
            UUID workspaceId = UUID.randomUUID();
            UUID projectId = UUID.randomUUID();
            WorkspaceMemberEntity wsOwner = workspaceMember(workspaceId, ownerUser.userId(), WorkspaceRole.OWNER);
            WorkspaceEntity ws = workspace(workspaceId, ownerUser.userId());
            ProjectEntity privateProject = project(workspaceId, projectId, UUID.randomUUID());
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projectId, workspaceId, NOW);

            when(workspaceMemberRepository.findByWorkspaceIdAndUserIdAndStatus(
                    workspaceId, ownerUser.userId(), WorkspaceMemberStatus.ACTIVE))
                    .thenReturn(Optional.of(wsOwner));
            when(workspaceRepository.findById(workspaceId)).thenReturn(Optional.of(ws));
            when(projectRepository.findByIdAndWorkspaceId(projectId, workspaceId))
                    .thenReturn(Optional.of(privateProject));
            when(projectSettingsRepository.findByProjectIdAndWorkspaceId(projectId, workspaceId))
                    .thenReturn(Optional.of(settings));
            when(projectMemberRepository.findByProjectIdAndWorkspaceMemberIdAndStatus(
                    projectId, wsOwner.getId(), ProjectMemberStatus.ACTIVE))
                    .thenReturn(Optional.empty());

            // Act
            ProjectAccess access = authorizationService.requireProjectPermission(
                    ownerUser, workspaceId, projectId, Permission.PROJECT_MEMBER_ADD);

            // Assert
            assertThat(access.project().getId()).isEqualTo(projectId);
            assertThat(access.projectMember()).isNull();
        }
    }

    // =========================================================================
    // 4. Configurable Project Settings (17 Toggles)
    // =========================================================================

    @Nested
    @DisplayName("Project Settings Policy Toggles")
    class ProjectPolicyToggleTests {

        @Test
        @DisplayName("DEVELOPER task create, claim, and release follow project toggle flags")
        void developerPermissionsRespectToggles() {
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(UUID.randomUUID(), UUID.randomUUID(), NOW);

            // Defaults: create=false, claim=true, release=true
            assertThat(authorizationService.hasProjectPermission(ProjectRole.DEVELOPER, settings, Permission.TASK_CREATE)).isFalse();
            assertThat(authorizationService.hasProjectPermission(ProjectRole.DEVELOPER, settings, Permission.TASK_CLAIM)).isTrue();
            assertThat(authorizationService.hasProjectPermission(ProjectRole.DEVELOPER, settings, Permission.TASK_RELEASE_OWN)).isTrue();

            // Flip toggles
            settings.setAllowDeveloperCreateTask(true);
            settings.setAllowDeveloperClaim(false);
            settings.setAllowDeveloperRelease(false);

            assertThat(authorizationService.hasProjectPermission(ProjectRole.DEVELOPER, settings, Permission.TASK_CREATE)).isTrue();
            assertThat(authorizationService.hasProjectPermission(ProjectRole.DEVELOPER, settings, Permission.TASK_CLAIM)).isFalse();
            assertThat(authorizationService.hasProjectPermission(ProjectRole.DEVELOPER, settings, Permission.TASK_RELEASE_OWN)).isFalse();
        }

        @Test
        @DisplayName("TECH_LEAD review and audit view are denied by default and granted when toggles are enabled")
        void techLeadReviewAndAuditRespectToggles() {
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(UUID.randomUUID(), UUID.randomUUID(), NOW);

            assertThat(authorizationService.hasProjectPermission(ProjectRole.TECH_LEAD, settings, Permission.TASK_APPROVE)).isFalse();
            assertThat(authorizationService.hasProjectPermission(ProjectRole.TECH_LEAD, settings, Permission.PROJECT_AUDIT_VIEW)).isFalse();

            settings.setAllowTechLeadReview(true);
            settings.setAllowTechLeadAuditView(true);

            assertThat(authorizationService.hasProjectPermission(ProjectRole.TECH_LEAD, settings, Permission.TASK_APPROVE)).isTrue();
            assertThat(authorizationService.hasProjectPermission(ProjectRole.TECH_LEAD, settings, Permission.PROJECT_AUDIT_VIEW)).isTrue();
        }

        @Test
        @DisplayName("canWork respects allowAdminWork/allowManagerWork/allowTechLeadWork and always denies VIEWER")
        void canWorkRespectsRoleToggles() {
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(UUID.randomUUID(), UUID.randomUUID(), NOW);

            assertThat(authorizationService.canWork(ProjectRole.DEVELOPER, settings)).isTrue();
            assertThat(authorizationService.canWork(ProjectRole.VIEWER, settings)).isFalse();
            assertThat(authorizationService.canWork(ProjectRole.PROJECT_ADMIN, settings)).isFalse();
            assertThat(authorizationService.canWork(ProjectRole.PROJECT_MANAGER, settings)).isFalse();
            assertThat(authorizationService.canWork(ProjectRole.TECH_LEAD, settings)).isFalse();

            settings.setAllowAdminWork(true);
            settings.setAllowManagerWork(true);
            settings.setAllowTechLeadWork(true);

            assertThat(authorizationService.canWork(ProjectRole.PROJECT_ADMIN, settings)).isTrue();
            assertThat(authorizationService.canWork(ProjectRole.PROJECT_MANAGER, settings)).isTrue();
            assertThat(authorizationService.canWork(ProjectRole.TECH_LEAD, settings)).isTrue();
            assertThat(authorizationService.canWork(ProjectRole.VIEWER, settings)).isFalse();
        }
    }

    // =========================================================================
    // 5. Role-Grant Boundary Guards
    // =========================================================================

    @Nested
    @DisplayName("Role-Grant Boundaries")
    class RoleGrantTests {

        @Test
        @DisplayName("Workspace OWNER cannot be granted directly; ADMIN can only grant MEMBER")
        void workspaceRoleGrantRules() {
            assertThatThrownBy(() -> authorizationService.validateWorkspaceRoleGrant(
                    WorkspaceRole.OWNER, WorkspaceRole.OWNER))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);

            assertThatCode(() -> authorizationService.validateWorkspaceRoleGrant(
                    WorkspaceRole.OWNER, WorkspaceRole.ADMIN))
                    .doesNotThrowAnyException();

            assertThatCode(() -> authorizationService.validateWorkspaceRoleGrant(
                    WorkspaceRole.ADMIN, WorkspaceRole.MEMBER))
                    .doesNotThrowAnyException();

            assertThatThrownBy(() -> authorizationService.validateWorkspaceRoleGrant(
                    WorkspaceRole.ADMIN, WorkspaceRole.ADMIN))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }

        @Test
        @DisplayName("Delegated PROJECT_MANAGER can grant DEVELOPER/VIEWER only, never TECH_LEAD or PROJECT_ADMIN")
        void projectRoleGrantRules() {
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(UUID.randomUUID(), UUID.randomUUID(), NOW);
            settings.setAllowManagerAddMember(true);

            // Delegated PM -> DEVELOPER & VIEWER allowed
            assertThatCode(() -> authorizationService.validateProjectRoleGrant(
                    WorkspaceRole.MEMBER, ProjectRole.PROJECT_MANAGER, settings, ProjectRole.DEVELOPER))
                    .doesNotThrowAnyException();
            assertThatCode(() -> authorizationService.validateProjectRoleGrant(
                    WorkspaceRole.MEMBER, ProjectRole.PROJECT_MANAGER, settings, ProjectRole.VIEWER))
                    .doesNotThrowAnyException();

            // Delegated PM -> TECH_LEAD forbidden
            assertThatThrownBy(() -> authorizationService.validateProjectRoleGrant(
                    WorkspaceRole.MEMBER, ProjectRole.PROJECT_MANAGER, settings, ProjectRole.TECH_LEAD))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);

            // PROJECT_ADMIN (workspace MEMBER) cannot grant PROJECT_ADMIN
            assertThatThrownBy(() -> authorizationService.validateProjectRoleGrant(
                    WorkspaceRole.MEMBER, ProjectRole.PROJECT_ADMIN, settings, ProjectRole.PROJECT_ADMIN))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }
    }
}
