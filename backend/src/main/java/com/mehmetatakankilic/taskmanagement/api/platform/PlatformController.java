package com.mehmetatakankilic.taskmanagement.api.platform;

import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.platform.PlatformService;
import com.mehmetatakankilic.taskmanagement.application.platform.PlatformService.PlatformOverview;
import com.mehmetatakankilic.taskmanagement.domain.identity.PlatformRole;
import com.mehmetatakankilic.taskmanagement.domain.identity.UserStatus;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/platform")
public class PlatformController {

    private final PlatformService platformService;

    public PlatformController(PlatformService platformService) {
        this.platformService = platformService;
    }

    public record SuspendAccountRequest(@Size(max = 1000) String reason) {
    }

    public record PlatformAccountResponse(
            UUID id,
            String email,
            String fullName,
            UserStatus status,
            PlatformRole platformRole,
            Instant emailVerifiedAt,
            Instant createdAt
    ) {
        public static PlatformAccountResponse from(UserEntity u) {
            return new PlatformAccountResponse(
                    u.getId(), u.getEmail(), u.getFullName(), u.getStatus(),
                    u.getPlatformRole(), u.getEmailVerifiedAt(), u.getCreatedAt()
            );
        }
    }

    @GetMapping("/overview")
    public PlatformOverview getOverview(@AuthenticationPrincipal AuthenticatedUser actor) {
        return platformService.getOverview(actor);
    }

    @GetMapping("/accounts")
    public PageResponse<PlatformAccountResponse> listAccounts(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = platformService.listAccounts(actor, PageRequest.of(Math.max(page, 0), safeSize));
        return new PageResponse<>(
                result.items().stream().map(PlatformAccountResponse::from).toList(),
                result.page(), result.size(), result.totalElements(), result.totalPages()
        );
    }

    @PostMapping("/accounts/{userId}/suspend")
    public PlatformAccountResponse suspendAccount(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID userId,
            @Valid @RequestBody(required = false) SuspendAccountRequest body
    ) {
        String reason = body != null ? body.reason() : null;
        return PlatformAccountResponse.from(platformService.suspendAccount(actor, userId, reason));
    }

    @PostMapping("/accounts/{userId}/restore")
    public PlatformAccountResponse restoreAccount(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID userId
    ) {
        return PlatformAccountResponse.from(platformService.restoreAccount(actor, userId));
    }
}
