package com.mehmetatakankilic.taskmanagement.unit;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthMailPort;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthService;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthService.LoginResult;
import com.mehmetatakankilic.taskmanagement.domain.identity.AuthTokenPurpose;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.domain.identity.UserStatus;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.AuthTokenEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.AuthTokenRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserSessionEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserSessionRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.security.AuthCookieProperties;
import com.mehmetatakankilic.taskmanagement.infrastructure.security.TokenHashingService;
import com.mehmetatakankilic.taskmanagement.shared.error.ApiException;
import com.mehmetatakankilic.taskmanagement.shared.error.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link AuthService}:
 * duplicate-email silent registration, email verification, login status checks,
 * and atomic session revocation on password reset.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AuthService — Registration, Verification, Login & Reset Unit Tests")
class AuthServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-15T20:00:00Z");

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuthTokenRepository authTokenRepository;

    @Mock
    private UserSessionRepository userSessionRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private TokenHashingService tokenHashingService;

    @Mock
    private AuthMailPort authMailPort;

    @Mock
    private AuditService auditService;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        AuthCookieProperties cookieProperties = new AuthCookieProperties();
        authService = new AuthService(
                userRepository,
                authTokenRepository,
                userSessionRepository,
                passwordEncoder,
                tokenHashingService,
                cookieProperties,
                authMailPort,
                auditService,
                Clock.fixed(NOW, ZoneOffset.UTC)
        );
    }

    private static UserEntity user(UserStatus status) {
        return new UserEntity(
                UUID.randomUUID(),
                "dev1@example.com",
                "Mert Sahin",
                "hashed-pw",
                status,
                PlatformRole.USER,
                status == UserStatus.UNVERIFIED ? null : NOW,
                NOW,
                NOW
        );
    }

    @Test
    @DisplayName("register silently no-ops when email already exists (anti-enumeration)")
    void registerSilentOnDuplicateEmail() {
        when(userRepository.existsByEmail("dev1@example.com")).thenReturn(true);

        authService.register("  DEV1@example.com ", "Duplicate User", "Testing12345.");

        verify(userRepository, never()).save(any());
        verify(authMailPort, never()).sendEmailVerification(any(), any(), any());
    }

    @Test
    @DisplayName("verifyEmail activates UNVERIFIED user and marks token consumed")
    void verifyEmailActivatesUser() {
        UserEntity unverified = user(UserStatus.UNVERIFIED);
        AuthTokenEntity token = new AuthTokenEntity(
                UUID.randomUUID(), unverified.getId(), AuthTokenPurpose.EMAIL_VERIFY,
                "token-hash", NOW.minus(1, ChronoUnit.HOURS), NOW.plus(1, ChronoUnit.HOURS)
        );

        when(tokenHashingService.sha256Hex("raw-verify")).thenReturn("token-hash");
        when(authTokenRepository.findByTokenHash("token-hash")).thenReturn(Optional.of(token));
        when(userRepository.findById(unverified.getId())).thenReturn(Optional.of(unverified));

        authService.verifyEmail("raw-verify");

        assertThat(unverified.getStatus()).isEqualTo(UserStatus.ACTIVE);
        assertThat(unverified.getEmailVerifiedAt()).isEqualTo(NOW);
        assertThat(token.getConsumedAt()).isEqualTo(NOW);
    }

    @Test
    @DisplayName("login rejects SUSPENDED or UNVERIFIED accounts with 401 INVALID_CREDENTIALS")
    void loginRejectsNonActiveUsers() {
        UserEntity suspended = user(UserStatus.SUSPENDED);
        when(userRepository.findByEmail("dev1@example.com")).thenReturn(Optional.of(suspended));

        assertThatThrownBy(() -> authService.login("dev1@example.com", "Testing12345."))
                .isInstanceOf(ApiException.class)
                .extracting("code")
                .isEqualTo(ErrorCode.INVALID_CREDENTIALS);
    }

    @Test
    @DisplayName("login creates hashed DB session for ACTIVE user with matching password")
    void loginCreatesSessionForActiveUser() {
        UserEntity active = user(UserStatus.ACTIVE);
        when(userRepository.findByEmail("dev1@example.com")).thenReturn(Optional.of(active));
        when(passwordEncoder.matches("Testing12345.", "hashed-pw")).thenReturn(true);
        when(tokenHashingService.generateOpaqueToken()).thenReturn("raw-session-token");
        when(tokenHashingService.sha256Hex("raw-session-token")).thenReturn("hashed-session");

        LoginResult result = authService.login("dev1@example.com", "Testing12345.");

        assertThat(result.rawSessionToken()).isEqualTo("raw-session-token");
        assertThat(result.user().getId()).isEqualTo(active.getId());
        verify(userSessionRepository).save(any(UserSessionEntity.class));
    }

    @Test
    @DisplayName("confirmPasswordReset updates password and revokes all active sessions atomically")
    void confirmPasswordResetRevokesAllActiveSessions() {
        UserEntity active = user(UserStatus.ACTIVE);
        AuthTokenEntity resetToken = new AuthTokenEntity(
                UUID.randomUUID(), active.getId(), AuthTokenPurpose.PASSWORD_RESET,
                "reset-hash", NOW.minus(10, ChronoUnit.MINUTES), NOW.plus(50, ChronoUnit.MINUTES)
        );
        UserSessionEntity activeSession = new UserSessionEntity(
                UUID.randomUUID(), active.getId(), "s-hash", NOW.minus(1, ChronoUnit.HOURS), NOW.plus(5, ChronoUnit.HOURS)
        );

        when(tokenHashingService.sha256Hex("raw-reset")).thenReturn("reset-hash");
        when(authTokenRepository.findByTokenHash("reset-hash")).thenReturn(Optional.of(resetToken));
        when(userRepository.findById(active.getId())).thenReturn(Optional.of(active));
        when(passwordEncoder.encode("NewSecurePass123!")).thenReturn("new-hashed-pw");
        when(userSessionRepository.findByUserIdAndRevokedAtIsNull(active.getId()))
                .thenReturn(List.of(activeSession));

        authService.confirmPasswordReset("raw-reset", "NewSecurePass123!");

        assertThat(active.getPasswordHash()).isEqualTo("new-hashed-pw");
        assertThat(resetToken.getConsumedAt()).isEqualTo(NOW);
        assertThat(activeSession.getRevokedAt()).isEqualTo(NOW);
        verify(userSessionRepository).saveAll(List.of(activeSession));
    }
}
