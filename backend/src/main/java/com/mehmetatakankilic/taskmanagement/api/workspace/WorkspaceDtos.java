package com.mehmetatakankilic.taskmanagement.api.workspace;

import com.mehmetatakankilic.taskmanagement.application.workspace.WorkspaceService.WorkspaceMemberView;
import com.mehmetatakankilic.taskmanagement.application.workspace.WorkspaceService.WorkspaceSummary;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceSettingsEntity;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

/**
 * Request and response DTOs for {@link WorkspaceController}.
 */
public final class WorkspaceDtos {

    private WorkspaceDtos() {
    }

    public record WorkspaceCreateRequest(
            @NotBlank @Size(min = 2, max = 160) String name
    ) {
    }

    public record WorkspaceSettingsPatchRequest(
            @NotNull Boolean allowExternalProjectInvitations
    ) {
    }

    public record WorkspaceRoleChangeRequest(
            @NotNull WorkspaceRole role
    ) {
    }

    public record OwnershipTransferRequest(
            @NotNull UUID targetWorkspaceMemberId
    ) {
    }

    public record WorkspaceViewResponse(
            UUID id,
            String name,
            WorkspaceRole myRole,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static WorkspaceViewResponse from(WorkspaceSummary summary) {
            var w = summary.workspace();
            return new WorkspaceViewResponse(
                    w.getId(),
                    w.getName(),
                    summary.myRole(),
                    w.getCreatedAt(),
                    w.getUpdatedAt()
            );
        }
    }

    public record WorkspaceSettingsResponse(
            UUID workspaceId,
            boolean allowExternalProjectInvitations,
            Instant updatedAt
    ) {
        public static WorkspaceSettingsResponse from(WorkspaceSettingsEntity entity) {
            return new WorkspaceSettingsResponse(
                    entity.getWorkspaceId(),
                    entity.isAllowExternalProjectInvitations(),
                    entity.getUpdatedAt()
            );
        }
    }

    public record WorkspaceMemberResponse(
            UUID id,
            UUID workspaceId,
            UUID userId,
            String email,
            String fullName,
            WorkspaceRole role,
            WorkspaceMemberStatus status,
            Instant joinedAt
    ) {
        public static WorkspaceMemberResponse from(WorkspaceMemberView view) {
            var m = view.member();
            var u = view.user();
            return new WorkspaceMemberResponse(
                    m.getId(),
                    m.getWorkspaceId(),
                    m.getUserId(),
                    u != null ? u.getEmail() : null,
                    u != null ? u.getFullName() : null,
                    m.getRole(),
                    m.getStatus(),
                    m.getJoinedAt()
            );
        }
    }
}
