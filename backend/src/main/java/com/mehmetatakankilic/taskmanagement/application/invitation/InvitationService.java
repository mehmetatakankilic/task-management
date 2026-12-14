package com.mehmetatakankilic.taskmanagement.application.invitation;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.authorization.Permission;
import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.application.authorization.WorkspaceAccess;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationDeliveryStatus;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationScope;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.invitation.InvitationEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.invitation.InvitationRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.security.TokenHashingService;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Application service for workspace and project invitations: create, list, revoke,
 * resend, public token validation, and atomic acceptance.
 */
@Service
public class InvitationService {

    private static final Duration INVITATION_TTL = Duration.ofDays(7);

    private final InvitationRepository invitationRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final WorkspaceSettingsRepository workspaceSettingsRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;
    private final AuthorizationService authorizationService;
    private final TokenHashingService tokenHashingService;
    private final InvitationMailPort invitationMailPort;
    private final AuditService auditService;
    private final Clock clock;

    public InvitationService(
            InvitationRepository invitationRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            WorkspaceSettingsRepository workspaceSettingsRepository,
            ProjectMemberRepository projectMemberRepository,
            UserRepository userRepository,
            AuthorizationService authorizationService,
            TokenHashingService tokenHashingService,
            InvitationMailPort invitationMailPort,
            AuditService auditService,
            Clock clock
    ) {
        this.invitationRepository = invitationRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.workspaceSettingsRepository = workspaceSettingsRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.userRepository = userRepository;
        this.authorizationService = authorizationService;
        this.tokenHashingService = tokenHashingService;
        this.invitationMailPort = invitationMailPort;
        this.auditService = auditService;
        this.clock = clock;
    }

    public record AcceptedInvitationResult(
            UUID workspaceId,
            UUID projectId,
            InvitationScope scope,
            WorkspaceRole workspaceRole,
            ProjectRole projectRole
    ) {
    }

    @Transactional
    public InvitationEntity inviteToWorkspace(
            AuthenticatedUser actor,
            UUID workspaceId,
            String email,
            WorkspaceRole role
    ) {
        WorkspaceAccess access = authorizationService.requireWorkspacePermission(
                actor, workspaceId, Permission.WORKSPACE_INVITE
        );
        authorizationService.validateWorkspaceRoleGrant(access.member().getRole(), role);

        String normalizedEmail = normalizeEmail(email);
        if (actor.email().equalsIgnoreCase(normalizedEmail)) {
            throw ApiException.forbidden("You cannot invite yourself.");
        }
        if (invitationRepository.existsByWorkspaceIdAndEmailAndScopeAndStatus(
                workspaceId, normalizedEmail, InvitationScope.WORKSPACE, InvitationStatus.PENDING)) {
            throw ApiException.conflict(ErrorCode.DUPLICATE_RESOURCE, "A pending workspace invitation already exists for this email.");
        }

        Optional<UserEntity> existingUser = userRepository.findByEmail(normalizedEmail);
        if (existingUser.isPresent() && workspaceMemberRepository.findByWorkspaceIdAndUserIdAndStatus(
                workspaceId, existingUser.get().getId(), WorkspaceMemberStatus.ACTIVE).isPresent()) {
            throw ApiException.conflict(ErrorCode.DUPLICATE_MEMBER, "User is already an active workspace member.");
        }

        return persistAndDeliver(
                workspaceId,
                null,
                InvitationScope.WORKSPACE,
                normalizedEmail,
                role,
                null,
                access.member().getId(),
                actor.userId()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<InvitationEntity> listWorkspaceInvitations(
            AuthenticatedUser actor,
            UUID workspaceId,
            Pageable pageable
    ) {
        authorizationService.requireWorkspacePermission(actor, workspaceId, Permission.WORKSPACE_INVITATION_MANAGE);
        Page<InvitationEntity> page = invitationRepository.findByWorkspaceIdAndScope(
                workspaceId, InvitationScope.WORKSPACE, pageable
        );
        return PageResponse.from(page);
    }

    @Transactional
    public void revokeWorkspaceInvitation(AuthenticatedUser actor, UUID workspaceId, UUID invitationId) {
        authorizationService.requireWorkspacePermission(actor, workspaceId, Permission.WORKSPACE_INVITATION_MANAGE);
        InvitationEntity invitation = invitationRepository.findByIdAndWorkspaceId(invitationId, workspaceId)
                .filter(inv -> inv.getScope() == InvitationScope.WORKSPACE)
                .orElseThrow(() -> ApiException.notFound("Invitation not found."));
        revokePending(invitation, actor.userId());
    }

    @Transactional
    public InvitationEntity resendWorkspaceInvitation(AuthenticatedUser actor, UUID workspaceId, UUID invitationId) {
        WorkspaceAccess access = authorizationService.requireWorkspacePermission(
                actor, workspaceId, Permission.WORKSPACE_INVITATION_MANAGE
        );
        InvitationEntity old = invitationRepository.findByIdAndWorkspaceId(invitationId, workspaceId)
                .filter(inv -> inv.getScope() == InvitationScope.WORKSPACE)
                .orElseThrow(() -> ApiException.notFound("Invitation not found."));

        if (old.getStatus() != InvitationStatus.PENDING) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only PENDING invitations can be resent.");
        }
        authorizationService.validateWorkspaceRoleGrant(access.member().getRole(), old.getWorkspaceRole());
        revokePending(old, actor.userId());

        return persistAndDeliver(
                workspaceId,
                null,
                InvitationScope.WORKSPACE,
                old.getEmail(),
                old.getWorkspaceRole(),
                null,
                access.member().getId(),
                actor.userId()
        );
    }

    @Transactional
    public InvitationEntity inviteToProject(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            String email,
            ProjectRole role
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.PROJECT_MEMBER_INVITE
        );
        authorizationService.validateProjectRoleGrant(
                access.workspaceMember().getRole(),
                access.projectMember() != null ? access.projectMember().getRole() : null,
                access.settings(),
                role
        );

        String normalizedEmail = normalizeEmail(email);
        if (actor.email().equalsIgnoreCase(normalizedEmail)) {
            throw ApiException.forbidden("You cannot invite yourself.");
        }

        Optional<UserEntity> existingUser = userRepository.findByEmail(normalizedEmail);
        Optional<WorkspaceMemberEntity> existingWsMember = existingUser.flatMap(u ->
                workspaceMemberRepository.findByWorkspaceIdAndUserIdAndStatus(
                        workspaceId, u.getId(), WorkspaceMemberStatus.ACTIVE));

        if (existingWsMember.isEmpty()) {
            WorkspaceSettingsEntity wsSettings = workspaceSettingsRepository.findById(workspaceId)
                    .orElseThrow(() -> ApiException.notFound("Workspace settings not found."));
            if (!wsSettings.isAllowExternalProjectInvitations()) {
                throw ApiException.forbidden("External project invitations are disabled in workspace settings.");
            }
        } else if (projectMemberRepository.findByProjectIdAndWorkspaceMemberIdAndStatus(
                projectId, existingWsMember.get().getId(), ProjectMemberStatus.ACTIVE).isPresent()) {
            throw ApiException.conflict(ErrorCode.DUPLICATE_MEMBER, "User is already an active project member.");
        }

        if (invitationRepository.existsByProjectIdAndEmailAndScopeAndStatus(
                projectId, normalizedEmail, InvitationScope.PROJECT, InvitationStatus.PENDING)) {
            throw ApiException.conflict(ErrorCode.DUPLICATE_RESOURCE, "A pending project invitation already exists for this email.");
        }

        return persistAndDeliver(
                workspaceId,
                projectId,
                InvitationScope.PROJECT,
                normalizedEmail,
                null,
                role,
                access.workspaceMember().getId(),
                actor.userId()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<InvitationEntity> listProjectInvitations(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            Pageable pageable
    ) {
        authorizationService.requireProjectPermission(actor, workspaceId, projectId, Permission.PROJECT_INVITATION_MANAGE);
        Page<InvitationEntity> page = invitationRepository.findByWorkspaceIdAndProjectIdAndScope(
                workspaceId, projectId, InvitationScope.PROJECT, pageable
        );
        return PageResponse.from(page);
    }

    @Transactional
    public void revokeProjectInvitation(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID invitationId
    ) {
        authorizationService.requireProjectPermission(actor, workspaceId, projectId, Permission.PROJECT_INVITATION_MANAGE);
        InvitationEntity invitation = invitationRepository
                .findByIdAndWorkspaceIdAndProjectId(invitationId, workspaceId, projectId)
                .filter(inv -> inv.getScope() == InvitationScope.PROJECT)
                .orElseThrow(() -> ApiException.notFound("Invitation not found."));
        revokePending(invitation, actor.userId());
    }

    @Transactional
    public InvitationEntity resendProjectInvitation(
            AuthenticatedUser actor,
            UUID workspaceId,
            UUID projectId,
            UUID invitationId
    ) {
        ProjectAccess access = authorizationService.requireProjectPermission(
                actor, workspaceId, projectId, Permission.PROJECT_INVITATION_MANAGE
        );
        InvitationEntity old = invitationRepository
                .findByIdAndWorkspaceIdAndProjectId(invitationId, workspaceId, projectId)
                .filter(inv -> inv.getScope() == InvitationScope.PROJECT)
                .orElseThrow(() -> ApiException.notFound("Invitation not found."));

        if (old.getStatus() != InvitationStatus.PENDING) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only PENDING invitations can be resent.");
        }
        authorizationService.validateProjectRoleGrant(
                access.workspaceMember().getRole(),
                access.projectMember() != null ? access.projectMember().getRole() : null,
                access.settings(),
                old.getProjectRole()
        );
        revokePending(old, actor.userId());

        return persistAndDeliver(
                workspaceId,
                projectId,
                InvitationScope.PROJECT,
                old.getEmail(),
                null,
                old.getProjectRole(),
                access.workspaceMember().getId(),
                actor.userId()
        );
    }

    public record ValidationResult(boolean valid, String email) {
    }

    @Transactional(readOnly = true)
    public ValidationResult validateToken(String rawToken) {
        String hash = tokenHashingService.sha256Hex(rawToken);
        Instant now = clock.instant();
        return invitationRepository.findByTokenHash(hash)
                .filter(inv -> inv.getStatus() == InvitationStatus.PENDING && inv.getExpiresAt().isAfter(now))
                .map(inv -> new ValidationResult(true, inv.getEmail()))
                .orElse(new ValidationResult(false, null));
    }

    @Transactional
    public AcceptedInvitationResult acceptInvitation(AuthenticatedUser actor, String rawToken) {
        String hash = tokenHashingService.sha256Hex(rawToken);
        Instant now = clock.instant();

        InvitationEntity invitation = invitationRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_TOKEN, "Invitation token is invalid or expired."));

        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new ApiException(ErrorCode.INVALID_TOKEN, "Invitation token is invalid or expired.");
        }
        if (!invitation.getExpiresAt().isAfter(now)) {
            invitation.setStatus(InvitationStatus.EXPIRED);
            invitationRepository.save(invitation);
            throw new ApiException(ErrorCode.INVALID_TOKEN, "Invitation token is invalid or expired.");
        }
        if (!actor.email().equalsIgnoreCase(invitation.getEmail())) {
            throw ApiException.forbidden("This invitation belongs to a different email address.");
        }

        // Verify issuer is still an active workspace member
        workspaceMemberRepository.findByIdAndWorkspaceId(invitation.getInvitedByMemberId(), invitation.getWorkspaceId())
                .filter(m -> m.getStatus() == WorkspaceMemberStatus.ACTIVE)
                .orElseThrow(() -> ApiException.conflict(ErrorCode.INVALID_STATE, "Invitation issuer is no longer active."));

        WorkspaceMemberEntity wsMember = workspaceMemberRepository
                .findByWorkspaceIdAndUserIdAndStatus(invitation.getWorkspaceId(), actor.userId(), WorkspaceMemberStatus.ACTIVE)
                .orElse(null);

        if (invitation.getScope() == InvitationScope.WORKSPACE) {
            if (wsMember != null) {
                throw ApiException.conflict(ErrorCode.DUPLICATE_MEMBER, "You are already an active member of this workspace.");
            }
            wsMember = new WorkspaceMemberEntity(
                    UUID.randomUUID(),
                    invitation.getWorkspaceId(),
                    actor.userId(),
                    invitation.getWorkspaceRole(),
                    WorkspaceMemberStatus.ACTIVE,
                    now,
                    null
            );
            workspaceMemberRepository.save(wsMember);
        } else {
            if (wsMember == null) {
                WorkspaceSettingsEntity wsSettings = workspaceSettingsRepository.findById(invitation.getWorkspaceId())
                        .orElseThrow(() -> ApiException.notFound("Workspace settings not found."));
                if (!wsSettings.isAllowExternalProjectInvitations()) {
                    throw ApiException.forbidden("External project invitations are no longer allowed in this workspace.");
                }
                wsMember = new WorkspaceMemberEntity(
                        UUID.randomUUID(),
                        invitation.getWorkspaceId(),
                        actor.userId(),
                        WorkspaceRole.MEMBER,
                        WorkspaceMemberStatus.ACTIVE,
                        now,
                        null
                );
                workspaceMemberRepository.save(wsMember);
            }

            boolean alreadyProjectMember = projectMemberRepository.findByProjectIdAndWorkspaceMemberIdAndStatus(
                    invitation.getProjectId(), wsMember.getId(), ProjectMemberStatus.ACTIVE
            ).isPresent();
            if (alreadyProjectMember) {
                throw ApiException.conflict(ErrorCode.DUPLICATE_MEMBER, "You are already an active member of this project.");
            }

            ProjectMemberEntity projectMember = new ProjectMemberEntity(
                    UUID.randomUUID(),
                    invitation.getWorkspaceId(),
                    invitation.getProjectId(),
                    wsMember.getId(),
                    invitation.getProjectRole(),
                    ProjectMemberStatus.ACTIVE,
                    now,
                    null
            );
            projectMemberRepository.save(projectMember);
        }

        invitation.setStatus(InvitationStatus.ACCEPTED);
        invitation.setAcceptedAt(now);
        invitation.setAcceptedByUserId(actor.userId());
        invitationRepository.save(invitation);

        if (invitation.getScope() == InvitationScope.WORKSPACE) {
            auditService.recordWorkspace(
                    invitation.getWorkspaceId(),
                    actor.userId(),
                    "INVITATION_ACCEPTED",
                    "INVITATION",
                    invitation.getId(),
                    Map.of("role", invitation.getWorkspaceRole().name())
            );
        } else {
            auditService.recordProject(
                    invitation.getWorkspaceId(),
                    invitation.getProjectId(),
                    actor.userId(),
                    "INVITATION_ACCEPTED",
                    "INVITATION",
                    invitation.getId(),
                    Map.of("role", invitation.getProjectRole().name())
            );
        }

        return new AcceptedInvitationResult(
                invitation.getWorkspaceId(),
                invitation.getProjectId(),
                invitation.getScope(),
                wsMember.getRole(),
                invitation.getProjectRole()
        );
    }

    private InvitationEntity persistAndDeliver(
            UUID workspaceId,
            UUID projectId,
            InvitationScope scope,
            String normalizedEmail,
            WorkspaceRole workspaceRole,
            ProjectRole projectRole,
            UUID invitedByMemberId,
            UUID actorUserId
    ) {
        Instant now = clock.instant();
        String rawToken = tokenHashingService.generateOpaqueToken();

        InvitationEntity entity = new InvitationEntity(
                UUID.randomUUID(),
                workspaceId,
                projectId,
                scope,
                normalizedEmail,
                workspaceRole,
                projectRole,
                invitedByMemberId,
                tokenHashingService.sha256Hex(rawToken),
                InvitationStatus.PENDING,
                InvitationDeliveryStatus.PENDING,
                now,
                now.plus(INVITATION_TTL)
        );
        invitationRepository.save(entity);

        boolean delivered = invitationMailPort.sendInvitation(normalizedEmail, scope, rawToken);
        entity.setDeliveryStatus(delivered ? InvitationDeliveryStatus.SENT : InvitationDeliveryStatus.FAILED);
        invitationRepository.save(entity);

        if (scope == InvitationScope.WORKSPACE) {
            auditService.recordWorkspace(
                    workspaceId,
                    actorUserId,
                    "INVITATION_CREATED",
                    "INVITATION",
                    entity.getId(),
                    Map.of("email", normalizedEmail, "role", workspaceRole.name())
            );
        } else {
            auditService.recordProject(
                    workspaceId,
                    projectId,
                    actorUserId,
                    "INVITATION_CREATED",
                    "INVITATION",
                    entity.getId(),
                    Map.of("email", normalizedEmail, "role", projectRole.name())
            );
        }
        return entity;
    }

    private void revokePending(InvitationEntity invitation, UUID actorUserId) {
        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only PENDING invitations can be revoked.");
        }
        invitation.setStatus(InvitationStatus.REVOKED);
        invitation.setRevokedAt(clock.instant());
        invitationRepository.save(invitation);

        if (invitation.getScope() == InvitationScope.WORKSPACE) {
            auditService.recordWorkspace(
                    invitation.getWorkspaceId(),
                    actorUserId,
                    "INVITATION_REVOKED",
                    "INVITATION",
                    invitation.getId(),
                    Map.of()
            );
        } else {
            auditService.recordProject(
                    invitation.getWorkspaceId(),
                    invitation.getProjectId(),
                    actorUserId,
                    "INVITATION_REVOKED",
                    "INVITATION",
                    invitation.getId(),
                    Map.of()
            );
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
