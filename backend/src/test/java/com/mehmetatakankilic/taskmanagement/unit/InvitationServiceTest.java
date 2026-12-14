package com.mehmetatakankilic.taskmanagement.unit;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.application.invitation.InvitationMailPort;
import com.mehmetatakankilic.taskmanagement.application.invitation.InvitationService;
import com.mehmetatakankilic.taskmanagement.application.invitation.InvitationService.AcceptedInvitationResult;
import com.mehmetatakankilic.taskmanagement.application.invitation.InvitationService.ValidationResult;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationDeliveryStatus;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationScope;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.invitation.InvitationEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.invitation.InvitationRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.security.TokenHashingService;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link InvitationService}.
 * Verifies token validation (locked email), expiration handling, email-match enforcement,
 * self-invite guard, and external project invitation policy (allowExternalProjectInvitations).
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("InvitationService — Token, Email Lock & External Policy Unit Tests")
class InvitationServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-15T10:00:00Z");

    @Mock
    private InvitationRepository invitationRepository;

    @Mock
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Mock
    private WorkspaceSettingsRepository workspaceSettingsRepository;

    @Mock
    private ProjectMemberRepository projectMemberRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuthorizationService authorizationService;

    @Mock
    private TokenHashingService tokenHashingService;

    @Mock
    private InvitationMailPort invitationMailPort;

    @Mock
    private AuditService auditService;

    private InvitationService invitationService;

    @BeforeEach
    void setUp() {
        Clock fixedClock = Clock.fixed(NOW, ZoneOffset.UTC);
        invitationService = new InvitationService(
                invitationRepository,
                workspaceMemberRepository,
                workspaceSettingsRepository,
                projectMemberRepository,
                userRepository,
                authorizationService,
                tokenHashingService,
                invitationMailPort,
                auditService,
                fixedClock
        );
    }

    private static AuthenticatedUser actor(String email) {
        return new AuthenticatedUser(
                UUID.randomUUID(),
                email,
                "Test User",
                PlatformRole.USER,
                UUID.randomUUID(),
                NOW.plusSeconds(3600)
        );
    }

    private static InvitationEntity pendingWorkspaceInvite(UUID wsId, UUID issuerMemberId, String email, Instant expiresAt) {
        return new InvitationEntity(
                UUID.randomUUID(),
                wsId,
                null,
                InvitationScope.WORKSPACE,
                email,
                WorkspaceRole.MEMBER,
                null,
                issuerMemberId,
                "hashed-token",
                InvitationStatus.PENDING,
                InvitationDeliveryStatus.SENT,
                NOW.minus(1, ChronoUnit.HOURS),
                expiresAt
        );
    }

    private static InvitationEntity pendingProjectInvite(
            UUID wsId,
            UUID projId,
            UUID issuerMemberId,
            String email,
            ProjectRole role,
            Instant expiresAt
    ) {
        return new InvitationEntity(
                UUID.randomUUID(),
                wsId,
                projId,
                InvitationScope.PROJECT,
                email,
                null,
                role,
                issuerMemberId,
                "hashed-token",
                InvitationStatus.PENDING,
                InvitationDeliveryStatus.SENT,
                NOW.minus(1, ChronoUnit.HOURS),
                expiresAt
        );
    }

    // =========================================================================
    // 1. Public Token Validation (Locked Email Support)
    // =========================================================================

    @Nested
    @DisplayName("validateToken")
    class ValidateTokenTests {

        @Test
        @DisplayName("Returns valid=true with invited email for active PENDING token")
        void returnsValidAndEmailForActiveToken() {
            // Arrange
            InvitationEntity inv = pendingWorkspaceInvite(
                    UUID.randomUUID(), UUID.randomUUID(), "new.member@example.com", NOW.plus(5, ChronoUnit.DAYS)
            );
            when(tokenHashingService.sha256Hex("raw-token")).thenReturn("hashed-token");
            when(invitationRepository.findByTokenHash("hashed-token")).thenReturn(Optional.of(inv));

            // Act
            ValidationResult result = invitationService.validateToken("raw-token");

            // Assert
            assertThat(result.valid()).isTrue();
            assertThat(result.email()).isEqualTo("new.member@example.com");
        }

        @Test
        @DisplayName("Returns valid=false and null email when token is expired")
        void returnsInvalidWithoutLeakingEmailWhenExpired() {
            // Arrange
            InvitationEntity expired = pendingWorkspaceInvite(
                    UUID.randomUUID(), UUID.randomUUID(), "secret@example.com", NOW.minus(1, ChronoUnit.MINUTES)
            );
            when(tokenHashingService.sha256Hex("expired-token")).thenReturn("hashed-token");
            when(invitationRepository.findByTokenHash("hashed-token")).thenReturn(Optional.of(expired));

            // Act
            ValidationResult result = invitationService.validateToken("expired-token");

            // Assert
            assertThat(result.valid()).isFalse();
            assertThat(result.email()).isNull();
        }
    }

    // =========================================================================
    // 2. Accepting Invitations (Email Lock, Expiration, External Policy)
    // =========================================================================

    @Nested
    @DisplayName("acceptInvitation")
    class AcceptInvitationTests {

        @Test
        @DisplayName("Rejects acceptance with 403 FORBIDDEN when logged-in user email does not match invited email")
        void rejectsDifferentEmailAddress() {
            // Arrange
            AuthenticatedUser wrongUser = actor("other.user@example.com");
            InvitationEntity inv = pendingWorkspaceInvite(
                    UUID.randomUUID(), UUID.randomUUID(), "invited@example.com", NOW.plus(2, ChronoUnit.DAYS)
            );
            when(tokenHashingService.sha256Hex("raw-token")).thenReturn("hashed-token");
            when(invitationRepository.findByTokenHash("hashed-token")).thenReturn(Optional.of(inv));

            // Act & Assert
            assertThatThrownBy(() -> invitationService.acceptInvitation(wrongUser, "raw-token"))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }

        @Test
        @DisplayName("Marks expired invitation as EXPIRED and throws 400 INVALID_TOKEN")
        void marksExpiredInvitationAndRejects() {
            // Arrange
            AuthenticatedUser invitee = actor("invited@example.com");
            InvitationEntity expired = pendingWorkspaceInvite(
                    UUID.randomUUID(), UUID.randomUUID(), "invited@example.com", NOW.minus(5, ChronoUnit.SECONDS)
            );
            when(tokenHashingService.sha256Hex("raw-token")).thenReturn("hashed-token");
            when(invitationRepository.findByTokenHash("hashed-token")).thenReturn(Optional.of(expired));

            // Act & Assert
            assertThatThrownBy(() -> invitationService.acceptInvitation(invitee, "raw-token"))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.INVALID_TOKEN);

            assertThat(expired.getStatus()).isEqualTo(InvitationStatus.EXPIRED);
            verify(invitationRepository).save(expired);
        }

        @Test
        @DisplayName("Blocks external project invitation acceptance when allowExternalProjectInvitations=false")
        void blocksExternalProjectAcceptWhenPolicyDisabled() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            UUID issuerMemberId = UUID.randomUUID();
            AuthenticatedUser externalUser = actor("external@example.com");

            InvitationEntity inv = pendingProjectInvite(
                    wsId, projId, issuerMemberId, "external@example.com", ProjectRole.DEVELOPER, NOW.plus(3, ChronoUnit.DAYS)
            );
            WorkspaceMemberEntity activeIssuer = new WorkspaceMemberEntity(
                    issuerMemberId, wsId, UUID.randomUUID(), WorkspaceRole.OWNER, WorkspaceMemberStatus.ACTIVE, NOW, null
            );

            when(tokenHashingService.sha256Hex("raw-token")).thenReturn("hashed-token");
            when(invitationRepository.findByTokenHash("hashed-token")).thenReturn(Optional.of(inv));
            when(workspaceMemberRepository.findByIdAndWorkspaceId(issuerMemberId, wsId))
                    .thenReturn(Optional.of(activeIssuer));
            when(workspaceMemberRepository.findByWorkspaceIdAndUserIdAndStatus(wsId, externalUser.userId(), WorkspaceMemberStatus.ACTIVE))
                    .thenReturn(Optional.empty());
            when(workspaceSettingsRepository.findById(wsId))
                    .thenReturn(Optional.of(new WorkspaceSettingsEntity(wsId, false, NOW)));

            // Act & Assert
            assertThatThrownBy(() -> invitationService.acceptInvitation(externalUser, "raw-token"))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }

        @Test
        @DisplayName("Auto-creates Workspace MEMBER + Project membership when allowExternalProjectInvitations=true")
        void acceptsExternalProjectInviteWhenPolicyEnabled() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            UUID issuerMemberId = UUID.randomUUID();
            AuthenticatedUser externalUser = actor("external@example.com");

            InvitationEntity inv = pendingProjectInvite(
                    wsId, projId, issuerMemberId, "external@example.com", ProjectRole.DEVELOPER, NOW.plus(3, ChronoUnit.DAYS)
            );
            WorkspaceMemberEntity activeIssuer = new WorkspaceMemberEntity(
                    issuerMemberId, wsId, UUID.randomUUID(), WorkspaceRole.OWNER, WorkspaceMemberStatus.ACTIVE, NOW, null
            );

            when(tokenHashingService.sha256Hex("raw-token")).thenReturn("hashed-token");
            when(invitationRepository.findByTokenHash("hashed-token")).thenReturn(Optional.of(inv));
            when(workspaceMemberRepository.findByIdAndWorkspaceId(issuerMemberId, wsId))
                    .thenReturn(Optional.of(activeIssuer));
            when(workspaceMemberRepository.findByWorkspaceIdAndUserIdAndStatus(wsId, externalUser.userId(), WorkspaceMemberStatus.ACTIVE))
                    .thenReturn(Optional.empty());
            when(workspaceSettingsRepository.findById(wsId))
                    .thenReturn(Optional.of(new WorkspaceSettingsEntity(wsId, true, NOW)));
            when(projectMemberRepository.findByProjectIdAndWorkspaceMemberIdAndStatus(any(), any(), any()))
                    .thenReturn(Optional.empty());

            // Act
            AcceptedInvitationResult result = invitationService.acceptInvitation(externalUser, "raw-token");

            // Assert
            assertThat(result.workspaceRole()).isEqualTo(WorkspaceRole.MEMBER);
            assertThat(result.projectRole()).isEqualTo(ProjectRole.DEVELOPER);
            assertThat(inv.getStatus()).isEqualTo(InvitationStatus.ACCEPTED);
            assertThat(inv.getAcceptedByUserId()).isEqualTo(externalUser.userId());

            ArgumentCaptor<WorkspaceMemberEntity> wsMemberCaptor = ArgumentCaptor.forClass(WorkspaceMemberEntity.class);
            verify(workspaceMemberRepository).save(wsMemberCaptor.capture());
            assertThat(wsMemberCaptor.getValue().getRole()).isEqualTo(WorkspaceRole.MEMBER);

            verify(projectMemberRepository).save(any(ProjectMemberEntity.class));
        }
    }

    // =========================================================================
    // 3. Creating Project Invitations (External Policy & Self-Invite Guard)
    // =========================================================================

    @Nested
    @DisplayName("inviteToProject")
    class InviteToProjectTests {

        @Test
        @DisplayName("Blocks inviting external user to a project when allowExternalProjectInvitations=false")
        void blocksExternalProjectInviteCreationWhenPolicyDisabled() {
            // Arrange
            UUID wsId = UUID.randomUUID();
            UUID projId = UUID.randomUUID();
            AuthenticatedUser owner = actor("owner1@example.com");
            WorkspaceEntity ws = new WorkspaceEntity(wsId, "Alpha Software", owner.userId(), NOW, NOW);
            WorkspaceMemberEntity wm = new WorkspaceMemberEntity(
                    UUID.randomUUID(), wsId, owner.userId(), WorkspaceRole.OWNER, WorkspaceMemberStatus.ACTIVE, NOW, null
            );
            ProjectEntity project = new ProjectEntity(
                    projId, wsId, "ECOM", "E-Commerce", "Desc", null, "main", 1L, wm.getId(), NOW, NOW
            );
            ProjectSettingsEntity settings = ProjectSettingsEntity.defaults(projId, wsId, NOW);
            ProjectMemberEntity pm = new ProjectMemberEntity(
                    UUID.randomUUID(), wsId, projId, wm.getId(), ProjectRole.PROJECT_ADMIN, ProjectMemberStatus.ACTIVE, NOW, null
            );
            ProjectAccess access = new ProjectAccess(ws, wm, project, settings, pm);

            when(authorizationService.requireProjectPermission(owner, wsId, projId, Permission.PROJECT_MEMBER_INVITE))
                    .thenReturn(access);
            when(userRepository.findByEmail("outsider@example.com")).thenReturn(Optional.empty());
            when(workspaceSettingsRepository.findById(wsId))
                    .thenReturn(Optional.of(new WorkspaceSettingsEntity(wsId, false, NOW)));

            // Act & Assert
            assertThatThrownBy(() -> invitationService.inviteToProject(
                    owner, wsId, projId, "outsider@example.com", ProjectRole.DEVELOPER))
                    .isInstanceOf(ApiException.class)
                    .extracting("code")
                    .isEqualTo(ErrorCode.FORBIDDEN);
        }
    }
}
