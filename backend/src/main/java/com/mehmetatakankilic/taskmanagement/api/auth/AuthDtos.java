package com.mehmetatakankilic.taskmanagement.api.auth;

import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.domain.identity.UserStatus;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

/**
 * Request and response DTOs for {@link AuthController} and {@link ProfileController}.
 * Never exposes password hashes, token hashes, or raw session tokens.
 */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record CsrfTokenResponse(String token, String headerName) {
    }

    public record MessageResponse(String message) {
    }

    public record RegisterRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 2, max = 160) String fullName,
            @NotBlank @Size(min = 12, max = 128) String password
    ) {
    }

    public record TokenRequest(
            @NotBlank @Size(max = 512) String token
    ) {
    }

    public record EmailRequest(
            @NotBlank @Email @Size(max = 254) String email
    ) {
    }

    public record LoginRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 128) String password
    ) {
    }

    public record ResetPasswordRequest(
            @NotBlank @Size(max = 512) String token,
            @NotBlank @Size(min = 12, max = 128) String newPassword
    ) {
    }

    public record ProfileUpdateRequest(
            @NotBlank @Size(min = 2, max = 160) String fullName
    ) {
    }

    public record UserProfileResponse(
            UUID id,
            String email,
            String fullName,
            UserStatus status,
            PlatformRole platformRole,
            Instant emailVerifiedAt,
            Instant createdAt
    ) {
        public static UserProfileResponse from(UserEntity user) {
            return new UserProfileResponse(
                    user.getId(),
                    user.getEmail(),
                    user.getFullName(),
                    user.getStatus(),
                    user.getPlatformRole(),
                    user.getEmailVerifiedAt(),
                    user.getCreatedAt()
            );
        }
    }

    public record SessionViewResponse(
            UserProfileResponse user,
            Instant expiresAt
    ) {
    }
}
