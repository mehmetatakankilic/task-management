package com.mehmetatakankilic.taskmanagement.application.auth;

import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;

import java.time.Instant;
import java.util.UUID;

/**
 * Immutable authenticated actor context attached to the current security context.
 */
public record AuthenticatedUser(
        UUID userId,
        String email,
        String fullName,
        PlatformRole platformRole,
        UUID sessionId,
        Instant sessionExpiresAt
) {

    public boolean isPlatformAdmin() {
        return platformRole == PlatformRole.PLATFORM_ADMIN;
    }
}
