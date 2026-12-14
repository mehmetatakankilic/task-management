package com.mehmetatakankilic.taskmanagement.api.invitation;

import com.mehmetatakankilic.taskmanagement.application.invitation.InvitationService.AcceptedInvitationResult;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationDeliveryStatus;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationScope;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.invitation.InvitationEntity;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

/**
 * Request and response DTOs for {@link InvitationController}.
 * Never exposes {@code tokenHash} or raw invitation tokens.
 */
public final class InvitationDtos {

    private InvitationDtos() {
    }

    public record WorkspaceInviteRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotNull WorkspaceRole role
    ) {
    }

    public record ProjectInviteRequest(
            @NotBlank @Email @Size(max = 254) String email,
            @NotNull ProjectRole role
    ) {
    }

    public record TokenRequest(
            @NotBlank @Size(max = 512) String token
    ) {
    }

    public record InvitationValidationResponse(boolean valid, String email) {
    }

    public record InvitationAcceptedResponse(
            UUID workspaceId,
            UUID projectId,
            InvitationScope scope,
            WorkspaceRole workspaceRole,
            ProjectRole projectRole
    ) {
        public static InvitationAcceptedResponse from(AcceptedInvitationResult r) {
            return new InvitationAcceptedResponse(
                    r.workspaceId(), r.projectId(), r.scope(), r.workspaceRole(), r.projectRole()
            );
        }
    }

    public record InvitationViewResponse(
            UUID id,
            UUID workspaceId,
            UUID projectId,
            InvitationScope scope,
            String email,
            WorkspaceRole workspaceRole,
            ProjectRole projectRole,
            InvitationStatus status,
            InvitationDeliveryStatus deliveryStatus,
            Instant createdAt,
            Instant expiresAt,
            Instant acceptedAt,
            Instant revokedAt
    ) {
        public static InvitationViewResponse from(InvitationEntity e) {
            return new InvitationViewResponse(
                    e.getId(),
                    e.getWorkspaceId(),
                    e.getProjectId(),
                    e.getScope(),
                    e.getEmail(),
                    e.getWorkspaceRole(),
                    e.getProjectRole(),
                    e.getStatus(),
                    e.getDeliveryStatus(),
                    e.getCreatedAt(),
                    e.getExpiresAt(),
                    e.getAcceptedAt(),
                    e.getRevokedAt()
            );
        }
    }
}
