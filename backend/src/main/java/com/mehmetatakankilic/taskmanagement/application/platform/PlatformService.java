package com.mehmetatakankilic.taskmanagement.application.platform;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.domain.identity.UserStatus;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserSessionEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserSessionRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceRepository;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class PlatformService {

    private final UserRepository userRepository;
    private final UserSessionRepository userSessionRepository;
    private final WorkspaceRepository workspaceRepository;
    private final ProjectRepository projectRepository;
    private final AuthorizationService authorizationService;
    private final AuditService auditService;
    private final Clock clock;

    public PlatformService(
            UserRepository userRepository,
            UserSessionRepository userSessionRepository,
            WorkspaceRepository workspaceRepository,
            ProjectRepository projectRepository,
            AuthorizationService authorizationService,
            AuditService auditService,
            Clock clock
    ) {
        this.userRepository = userRepository;
        this.userSessionRepository = userSessionRepository;
        this.workspaceRepository = workspaceRepository;
        this.projectRepository = projectRepository;
        this.authorizationService = authorizationService;
        this.auditService = auditService;
        this.clock = clock;
    }

    public record PlatformOverview(long totalUsers, long totalWorkspaces, long totalProjects) {
    }

    @Transactional(readOnly = true)
    public PlatformOverview getOverview(AuthenticatedUser actor) {
        authorizationService.requirePlatformAdmin(actor);
        return new PlatformOverview(
                userRepository.count(),
                workspaceRepository.count(),
                projectRepository.count()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<UserEntity> listAccounts(AuthenticatedUser actor, Pageable pageable) {
        authorizationService.requirePlatformAdmin(actor);
        return PageResponse.from(userRepository.findAll(pageable));
    }

    @Transactional
    public UserEntity suspendAccount(AuthenticatedUser actor, UUID targetUserId, String reason) {
        authorizationService.requirePlatformAdmin(actor);
        if (actor.userId().equals(targetUserId)) {
            throw ApiException.forbidden("You cannot suspend your own platform admin account.");
        }

        UserEntity user = userRepository.findById(targetUserId)
                .orElseThrow(() -> ApiException.notFound("Account not found."));
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only ACTIVE accounts can be suspended.");
        }

        Instant now = clock.instant();
        user.setStatus(UserStatus.SUSPENDED);
        user.setUpdatedAt(now);
        userRepository.save(user);

        List<UserSessionEntity> activeSessions = userSessionRepository.findByUserIdAndRevokedAtIsNull(targetUserId);
        for (UserSessionEntity s : activeSessions) {
            s.setRevokedAt(now);
        }
        userSessionRepository.saveAll(activeSessions);

        auditService.recordPlatform(
                actor.userId(),
                "PLATFORM_ACCOUNT_SUSPENDED",
                "USER",
                targetUserId,
                Map.of("reason", reason != null ? reason.trim() : "")
        );
        return user;
    }

    @Transactional
    public UserEntity restoreAccount(AuthenticatedUser actor, UUID targetUserId) {
        authorizationService.requirePlatformAdmin(actor);

        UserEntity user = userRepository.findById(targetUserId)
                .orElseThrow(() -> ApiException.notFound("Account not found."));
        if (user.getStatus() != UserStatus.SUSPENDED) {
            throw ApiException.conflict(ErrorCode.INVALID_STATE, "Only SUSPENDED accounts can be restored.");
        }

        Instant now = clock.instant();
        user.setStatus(UserStatus.ACTIVE);
        user.setUpdatedAt(now);
        userRepository.save(user);

        auditService.recordPlatform(
                actor.userId(),
                "PLATFORM_ACCOUNT_RESTORED",
                "USER",
                targetUserId,
                Map.of()
        );
        return user;
    }
}
