package com.mehmetatakankilic.taskmanagement.api.project;

import com.mehmetatakankilic.taskmanagement.application.authorization.ProjectAccess;
import com.mehmetatakankilic.taskmanagement.application.project.ProjectService.EligibleWorkspaceMemberView;
import com.mehmetatakankilic.taskmanagement.application.project.ProjectService.ProjectMemberView;
import com.mehmetatakankilic.taskmanagement.application.project.ProjectService.ProjectSummary;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

/**
 * Request and response DTOs for {@link ProjectController}.
 */
public final class ProjectDtos {

    private ProjectDtos() {
    }

    public record ProjectCreateRequest(
            @NotBlank @Pattern(regexp = "^[A-Za-z][A-Za-z0-9]{1,15}$") String code,
            @NotBlank @Size(min = 2, max = 160) String name,
            @Size(max = 10000) String description,
            @Size(max = 2048) String repositoryUrl,
            @Size(max = 255) String defaultTargetBranch,
            UUID initialAdminWorkspaceMemberId,
            Boolean personalProfile
    ) {
    }

    public record ProjectMetadataPatchRequest(
            @Size(min = 2, max = 160) String name,
            @Size(max = 10000) String description,
            @Size(max = 2048) String repositoryUrl,
            @Size(max = 255) String defaultTargetBranch
    ) {
    }

    public record ProjectWorkflowPatchRequest(
            Boolean requireBranch,
            Boolean requireMergeRequest,
            Boolean reviewRequired,
            Boolean submissionNotesRequired,
            Boolean allowDeveloperClaim,
            Boolean allowDeveloperRelease,
            Boolean allowDeveloperViewOthers
    ) {
    }

    public record ProjectPermissionsPatchRequest(
            Boolean allowManagerInvite,
            Boolean allowTechLeadInvite,
            Boolean allowManagerAddMember,
            Boolean allowTechLeadAddMember,
            Boolean allowDeveloperCreateTask,
            Boolean allowAdminWork,
            Boolean allowManagerWork,
            Boolean allowTechLeadWork,
            Boolean allowTechLeadReview,
            Boolean allowTechLeadAuditView
    ) {
    }

    public record ProjectMemberAddRequest(
            @NotNull UUID workspaceMemberId,
            @NotNull ProjectRole role
    ) {
    }

    public record ProjectRoleChangeRequest(
            @NotNull ProjectRole role
    ) {
    }

    public record ProjectSummaryResponse(
            UUID id,
            UUID workspaceId,
            String code,
            String name,
            ProjectRole myRole,
            boolean contentAccessible
    ) {
        public static ProjectSummaryResponse from(ProjectSummary summary) {
            var p = summary.project();
            return new ProjectSummaryResponse(
                    p.getId(),
                    p.getWorkspaceId(),
                    p.getCode(),
                    p.getName(),
                    summary.myRole(),
                    summary.contentAccessible()
            );
        }
    }

    public record ProjectDetailResponse(
            UUID id,
            UUID workspaceId,
            String code,
            String name,
            String description,
            String repositoryUrl,
            String defaultTargetBranch,
            ProjectRole myRole,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static ProjectDetailResponse from(ProjectAccess access) {
            var p = access.project();
            return new ProjectDetailResponse(
                    p.getId(),
                    p.getWorkspaceId(),
                    p.getCode(),
                    p.getName(),
                    p.getDescription(),
                    p.getRepositoryUrl(),
                    p.getDefaultTargetBranch(),
                    access.projectMember() != null ? access.projectMember().getRole() : null,
                    p.getCreatedAt(),
                    p.getUpdatedAt()
            );
        }
    }

    public record ProjectSettingsResponse(
            UUID projectId,
            boolean allowManagerInvite,
            boolean allowTechLeadInvite,
            boolean allowManagerAddMember,
            boolean allowTechLeadAddMember,
            boolean allowDeveloperCreateTask,
            boolean allowAdminWork,
            boolean allowManagerWork,
            boolean allowTechLeadWork,
            boolean allowTechLeadReview,
            boolean allowTechLeadAuditView,
            boolean requireBranch,
            boolean requireMergeRequest,
            boolean reviewRequired,
            boolean submissionNotesRequired,
            boolean allowDeveloperClaim,
            boolean allowDeveloperRelease,
            boolean allowDeveloperViewOthers,
            Instant updatedAt
    ) {
        public static ProjectSettingsResponse from(ProjectSettingsEntity s) {
            return new ProjectSettingsResponse(
                    s.getProjectId(),
                    s.isAllowManagerInvite(),
                    s.isAllowTechLeadInvite(),
                    s.isAllowManagerAddMember(),
                    s.isAllowTechLeadAddMember(),
                    s.isAllowDeveloperCreateTask(),
                    s.isAllowAdminWork(),
                    s.isAllowManagerWork(),
                    s.isAllowTechLeadWork(),
                    s.isAllowTechLeadReview(),
                    s.isAllowTechLeadAuditView(),
                    s.isRequireBranch(),
                    s.isRequireMergeRequest(),
                    s.isReviewRequired(),
                    s.isSubmissionNotesRequired(),
                    s.isAllowDeveloperClaim(),
                    s.isAllowDeveloperRelease(),
                    s.isAllowDeveloperViewOthers(),
                    s.getUpdatedAt()
            );
        }
    }

    public record ProjectMemberResponse(
            UUID id,
            UUID workspaceMemberId,
            UUID userId,
            String email,
            String fullName,
            ProjectRole role,
            ProjectMemberStatus status,
            Instant joinedAt
    ) {
        public static ProjectMemberResponse from(ProjectMemberView view) {
            var m = view.member();
            var u = view.user();
            return new ProjectMemberResponse(
                    m.getId(),
                    m.getWorkspaceMemberId(),
                    u != null ? u.getId() : null,
                    u != null ? u.getEmail() : null,
                    u != null ? u.getFullName() : null,
                    m.getRole(),
                    m.getStatus(),
                    m.getJoinedAt()
            );
        }
    }

    public record AssignableMemberResponse(
            UUID id,
            String fullName,
            ProjectRole role
    ) {
        public static AssignableMemberResponse from(ProjectMemberView view) {
            return new AssignableMemberResponse(
                    view.member().getId(),
                    view.user() != null ? view.user().getFullName() : null,
                    view.member().getRole()
            );
        }
    }

    public record EligibleWorkspaceMemberResponse(
            UUID workspaceMemberId,
            String fullName,
            String email
    ) {
        public static EligibleWorkspaceMemberResponse from(EligibleWorkspaceMemberView view) {
            return new EligibleWorkspaceMemberResponse(
                    view.workspaceMember().getId(),
                    view.user() != null ? view.user().getFullName() : null,
                    view.user() != null ? view.user().getEmail() : null
            );
        }
    }
}
