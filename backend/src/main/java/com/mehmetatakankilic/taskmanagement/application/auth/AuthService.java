package com.mehmetatakankilic.taskmanagement.application.auth;

import com.mehmetatakankilic.taskmanagement.application.audit.AuditService;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Application service for registration, email verification, opaque session login/logout,
 * password reset, and user profile management.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final AuthTokenRepository authTokenRepository;
    private final UserSessionRepository userSessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenHashingService tokenHashingService;
    private final AuthCookieProperties cookieProperties;
    private final AuthMailPort authMailPort;
    private final AuditService auditService;
    private final Clock clock;

    public AuthService(
            UserRepository userRepository,
            AuthTokenRepository authTokenRepository,
            UserSessionRepository userSessionRepository,
            PasswordEncoder passwordEncoder,
            TokenHashingService tokenHashingService,
            AuthCookieProperties cookieProperties,
            AuthMailPort authMailPort,
            AuditService auditService,
            Clock clock
    ) {
        this.userRepository = userRepository;
        this.authTokenRepository = authTokenRepository;
        this.userSessionRepository = userSessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenHashingService = tokenHashingService;
        this.cookieProperties = cookieProperties;
        this.authMailPort = authMailPort;
        this.auditService = auditService;
        this.clock = clock;
    }

    public record LoginResult(String rawSessionToken, UserEntity user, Instant expiresAt) {
    }

    @Transactional
    public void register(String email, String fullName, String rawPassword) {
        String normalizedEmail = normalizeEmail(email);
        String trimmedName = fullName.trim();

        // Generic response contract: do not leak whether an account already exists.
        if (userRepository.existsByEmail(normalizedEmail)) {
            return;
        }

        Instant now = clock.instant();
        UserEntity user = new UserEntity(
                UUID.randomUUID(),
                normalizedEmail,
                trimmedName,
                passwordEncoder.encode(rawPassword),
                UserStatus.UNVERIFIED,
                PlatformRole.USER,
                null,
                now,
                now
        );
        userRepository.save(user);

        String rawToken = issueAuthToken(user.getId(), AuthTokenPurpose.EMAIL_VERIFY, now);
        auditService.recordPlatform(user.getId(), "USER_REGISTERED", "USER", user.getId(), Map.of());
        authMailPort.sendEmailVerification(user.getEmail(), user.getFullName(), rawToken);
    }

    @Transactional
    public void verifyEmail(String rawToken) {
        Instant now = clock.instant();
        AuthTokenEntity token = findValidToken(rawToken, AuthTokenPurpose.EMAIL_VERIFY, now);

        UserEntity user = userRepository.findById(token.getUserId())
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_TOKEN, "Verification token is invalid or expired."));

        if (user.getStatus() == UserStatus.SUSPENDED) {
            throw new ApiException(ErrorCode.INVALID_TOKEN, "Verification token is invalid or expired.");
        }

        token.setConsumedAt(now);
        authTokenRepository.save(token);

        user.setStatus(UserStatus.ACTIVE);
        user.setEmailVerifiedAt(now);
        user.setUpdatedAt(now);
        userRepository.save(user);

        auditService.recordPlatform(user.getId(), "USER_EMAIL_VERIFIED", "USER", user.getId(), Map.of());
    }

    @Transactional
    public void resendVerification(String email) {
        String normalizedEmail = normalizeEmail(email);
        Optional<UserEntity> userOpt = userRepository.findByEmail(normalizedEmail);
        if (userOpt.isEmpty() || userOpt.get().getStatus() != UserStatus.UNVERIFIED) {
            return;
        }

        UserEntity user = userOpt.get();
        Instant now = clock.instant();
        revokeActiveTokens(user.getId(), AuthTokenPurpose.EMAIL_VERIFY, now);
        String rawToken = issueAuthToken(user.getId(), AuthTokenPurpose.EMAIL_VERIFY, now);
        authMailPort.sendEmailVerification(user.getEmail(), user.getFullName(), rawToken);
    }

    @Transactional
    public LoginResult login(String email, String rawPassword) {
        String normalizedEmail = normalizeEmail(email);
        UserEntity user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(this::invalidCredentials);

        if (user.getStatus() != UserStatus.ACTIVE || !passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            throw invalidCredentials();
        }

        Instant now = clock.instant();
        Instant expiresAt = now.plus(cookieProperties.sessionTtl());
        String rawSessionToken = tokenHashingService.generateOpaqueToken();

        UserSessionEntity session = new UserSessionEntity(
                UUID.randomUUID(),
                user.getId(),
                tokenHashingService.sha256Hex(rawSessionToken),
                now,
                expiresAt
        );
        userSessionRepository.save(session);

        auditService.recordPlatform(user.getId(), "USER_LOGGED_IN", "USER_SESSION", session.getId(), Map.of());
        return new LoginResult(rawSessionToken, user, expiresAt);
    }

    @Transactional
    public void logout(AuthenticatedUser actor) {
        Instant now = clock.instant();
        userSessionRepository.findById(actor.sessionId()).ifPresent(session -> {
            if (session.getRevokedAt() == null) {
                session.setRevokedAt(now);
                userSessionRepository.save(session);
            }
        });
        auditService.recordPlatform(actor.userId(), "USER_LOGGED_OUT", "USER_SESSION", actor.sessionId(), Map.of());
    }

    @Transactional
    public void requestPasswordReset(String email) {
        String normalizedEmail = normalizeEmail(email);
        Optional<UserEntity> userOpt = userRepository.findByEmail(normalizedEmail);
        if (userOpt.isEmpty() || userOpt.get().getStatus() != UserStatus.ACTIVE) {
            return;
        }

        UserEntity user = userOpt.get();
        Instant now = clock.instant();
        revokeActiveTokens(user.getId(), AuthTokenPurpose.PASSWORD_RESET, now);
        String rawToken = issueAuthToken(user.getId(), AuthTokenPurpose.PASSWORD_RESET, now);
        authMailPort.sendPasswordReset(user.getEmail(), user.getFullName(), rawToken);
    }

    @Transactional
    public void confirmPasswordReset(String rawToken, String newRawPassword) {
        Instant now = clock.instant();
        AuthTokenEntity token = findValidToken(rawToken, AuthTokenPurpose.PASSWORD_RESET, now);

        UserEntity user = userRepository.findById(token.getUserId())
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_TOKEN, "Reset token is invalid or expired."));

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new ApiException(ErrorCode.INVALID_TOKEN, "Reset token is invalid or expired.");
        }

        token.setConsumedAt(now);
        authTokenRepository.save(token);

        user.setPasswordHash(passwordEncoder.encode(newRawPassword));
        user.setUpdatedAt(now);
        userRepository.save(user);

        // Revoke all active sessions atomically on password change.
        List<UserSessionEntity> activeSessions = userSessionRepository.findByUserIdAndRevokedAtIsNull(user.getId());
        for (UserSessionEntity session : activeSessions) {
            session.setRevokedAt(now);
        }
        userSessionRepository.saveAll(activeSessions);

        auditService.recordPlatform(user.getId(), "USER_PASSWORD_RESET", "USER", user.getId(), Map.of());
    }

    @Transactional(readOnly = true)
    public UserEntity getProfile(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found."));
    }

    @Transactional
    public UserEntity updateProfile(UUID userId, String fullName) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found."));
        Instant now = clock.instant();
        user.setFullName(fullName.trim());
        user.setUpdatedAt(now);
        userRepository.save(user);

        auditService.recordPlatform(userId, "USER_PROFILE_UPDATED", "USER", userId, Map.of());
        return user;
    }

    private String issueAuthToken(UUID userId, AuthTokenPurpose purpose, Instant now) {
        String rawToken = tokenHashingService.generateOpaqueToken();
        Instant expiresAt = (purpose == AuthTokenPurpose.EMAIL_VERIFY)
                ? now.plus(cookieProperties.emailVerifyTtl())
                : now.plus(cookieProperties.passwordResetTtl());

        AuthTokenEntity entity = new AuthTokenEntity(
                UUID.randomUUID(),
                userId,
                purpose,
                tokenHashingService.sha256Hex(rawToken),
                now,
                expiresAt
        );
        authTokenRepository.save(entity);
        return rawToken;
    }

    private void revokeActiveTokens(UUID userId, AuthTokenPurpose purpose, Instant now) {
        List<AuthTokenEntity> active = authTokenRepository
                .findByUserIdAndPurposeAndConsumedAtIsNullAndRevokedAtIsNull(userId, purpose);
        for (AuthTokenEntity token : active) {
            token.setRevokedAt(now);
        }
        authTokenRepository.saveAll(active);
    }

    private AuthTokenEntity findValidToken(String rawToken, AuthTokenPurpose expectedPurpose, Instant now) {
        String hash = tokenHashingService.sha256Hex(rawToken);
        AuthTokenEntity token = authTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new ApiException(ErrorCode.INVALID_TOKEN, "Token is invalid or expired."));

        if (token.getPurpose() != expectedPurpose
                || token.getConsumedAt() != null
                || token.getRevokedAt() != null
                || !token.getExpiresAt().isAfter(now)) {
            throw new ApiException(ErrorCode.INVALID_TOKEN, "Token is invalid or expired.");
        }
        return token;
    }

    private ApiException invalidCredentials() {
        return new ApiException(ErrorCode.INVALID_CREDENTIALS, "Invalid email or password.");
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
