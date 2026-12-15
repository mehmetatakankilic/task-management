package com.mehmetatakankilic.taskmanagement.unit;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.authorization.AuthorizationService;
import com.mehmetatakankilic.taskmanagement.application.platform.PlatformService;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.domain.identity.UserStatus;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserSessionEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserSessionRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceRepository;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link PlatformService}:
 * self-suspend guard, session revocation on account suspension, and restore rules.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("PlatformService — Account Suspension & Restore Unit Tests")
class PlatformServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-15T20:00:00Z");

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserSessionRepository userSessionRepository;

    @Mock
    private WorkspaceRepository workspaceRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private AuthorizationService authorizationService;

    @Mock
    private AuditService auditService;

    private PlatformService platformService;

    @BeforeEach
    void setUp() {
        platformService = new PlatformService(
                userRepository,
                userSessionRepository,
                workspaceRepository,
                projectRepository,
                authorizationService,
                auditService,
                Clock.fixed(NOW, ZoneOffset.UTC)
        );
    }

    private static AuthenticatedUser adminActor() {
        return new AuthenticatedUser(
                UUID.randomUUID(), "admin@example.com", "System Admin",
                PlatformRole.PLATFORM_ADMIN, UUID.randomUUID(), NOW.plusSeconds(3600)
        );
    }

    @Test
    @DisplayName("suspendAccount blocks PLATFORM_ADMIN from suspending themselves (403 FORBIDDEN)")
    void blocksSelfSuspend() {
        AuthenticatedUser admin = adminActor();

        assertThatThrownBy(() -> platformService.suspendAccount(admin, admin.userId(), "mistake"))
                .isInstanceOf(ApiException.class)
                .extracting("code")
                .isEqualTo(ErrorCode.FORBIDDEN);
    }

    @Test
    @DisplayName("suspendAccount marks ACTIVE user SUSPENDED and revokes all active sessions")
    void suspendRevokesAllSessions() {
        AuthenticatedUser admin = adminActor();
        UserEntity target = new UserEntity(
                UUID.randomUUID(), "dev1@example.com", "Mert", "hash",
                UserStatus.ACTIVE, PlatformRole.USER, NOW, NOW, NOW
        );
        UserSessionEntity session = new UserSessionEntity(
                UUID.randomUUID(), target.getId(), "s-hash", NOW, NOW.plusSeconds(3600)
        );

        when(userRepository.findById(target.getId())).thenReturn(Optional.of(target));
        when(userSessionRepository.findByUserIdAndRevokedAtIsNull(target.getId())).thenReturn(List.of(session));

        UserEntity updated = platformService.suspendAccount(admin, target.getId(), "Policy violation");

        assertThat(updated.getStatus()).isEqualTo(UserStatus.SUSPENDED);
        assertThat(session.getRevokedAt()).isEqualTo(NOW);
        verify(userSessionRepository).saveAll(List.of(session));
    }

    @Test
    @DisplayName("restoreAccount activates SUSPENDED user and rejects already ACTIVE user")
    void restoreAccountValidatesSuspendedState() {
        AuthenticatedUser admin = adminActor();
        UserEntity suspended = new UserEntity(
                UUID.randomUUID(), "dev1@example.com", "Mert", "hash",
                UserStatus.SUSPENDED, PlatformRole.USER, NOW, NOW, NOW
        );

        when(userRepository.findById(suspended.getId())).thenReturn(Optional.of(suspended));

        UserEntity restored = platformService.restoreAccount(admin, suspended.getId());
        assertThat(restored.getStatus()).isEqualTo(UserStatus.ACTIVE);

        assertThatThrownBy(() -> platformService.restoreAccount(admin, suspended.getId()))
                .isInstanceOf(ApiException.class)
                .extracting("code")
                .isEqualTo(ErrorCode.INVALID_STATE);
    }
}
