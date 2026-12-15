package com.mehmetatakankilic.taskmanagement.api.project;

import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.AssignableMemberResponse;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.EligibleWorkspaceMemberResponse;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectCreateRequest;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectDetailResponse;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectMemberAddRequest;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectMemberResponse;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectMetadataPatchRequest;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectPermissionsPatchRequest;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectRoleChangeRequest;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectSettingsResponse;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectSummaryResponse;
import com.mehmetatakankilic.taskmanagement.api.project.ProjectDtos.ProjectWorkflowPatchRequest;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.project.ProjectService;
import com.mehmetatakankilic.taskmanagement.application.project.ProjectService.PermissionSettingsPatch;
import com.mehmetatakankilic.taskmanagement.application.project.ProjectService.WorkflowSettingsPatch;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * REST endpoints for project CRUD, 17-toggle project settings, and project membership management.
 */
@RestController
@RequestMapping("/api/v1/workspaces/{workspaceId}/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public PageResponse<ProjectSummaryResponse> listProjects(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = projectService.listProjects(actor, workspaceId, PageRequest.of(Math.max(page, 0), safeSize));
        return new PageResponse<>(
                result.items().stream().map(ProjectSummaryResponse::from).toList(),
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectSummaryResponse createProject(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @Valid @RequestBody ProjectCreateRequest request
    ) {
        var created = projectService.createProject(
                actor,
                workspaceId,
                request.code(),
                request.name(),
                request.description(),
                request.repositoryUrl(),
                request.defaultTargetBranch(),
                request.initialAdminWorkspaceMemberId(),
                Boolean.TRUE.equals(request.personalProfile())
        );
        return ProjectSummaryResponse.from(created);
    }

    @GetMapping("/{projectId}")
    public ProjectDetailResponse getProject(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId
    ) {
        return ProjectDetailResponse.from(projectService.getProject(actor, workspaceId, projectId));
    }

    @PatchMapping("/{projectId}")
    public ProjectDetailResponse updateMetadata(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @Valid @RequestBody ProjectMetadataPatchRequest request
    ) {
        return ProjectDetailResponse.from(projectService.updateMetadata(
                actor, workspaceId, projectId,
                request.name(), request.description(), request.repositoryUrl(), request.defaultTargetBranch()
        ));
    }

    @GetMapping("/{projectId}/settings")
    public ProjectSettingsResponse getSettings(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId
    ) {
        return ProjectSettingsResponse.from(projectService.getSettings(actor, workspaceId, projectId));
    }

    @PatchMapping("/{projectId}/settings/workflow")
    public ProjectSettingsResponse updateWorkflowSettings(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @Valid @RequestBody ProjectWorkflowPatchRequest request
    ) {
        return ProjectSettingsResponse.from(projectService.updateWorkflowSettings(
                actor,
                workspaceId,
                projectId,
                new WorkflowSettingsPatch(
                        request.requireBranch(),
                        request.requireMergeRequest(),
                        request.reviewRequired(),
                        request.submissionNotesRequired(),
                        request.allowDeveloperClaim(),
                        request.allowDeveloperRelease(),
                        request.allowDeveloperViewOthers()
                )
        ));
    }

    @PatchMapping("/{projectId}/settings/permissions")
    public ProjectSettingsResponse updatePermissionSettings(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @Valid @RequestBody ProjectPermissionsPatchRequest request
    ) {
        return ProjectSettingsResponse.from(projectService.updatePermissionSettings(
                actor,
                workspaceId,
                projectId,
                new PermissionSettingsPatch(
                        request.allowManagerInvite(),
                        request.allowTechLeadInvite(),
                        request.allowManagerAddMember(),
                        request.allowTechLeadAddMember(),
                        request.allowDeveloperCreateTask(),
                        request.allowAdminWork(),
                        request.allowManagerWork(),
                        request.allowTechLeadWork(),
                        request.allowTechLeadReview(),
                        request.allowTechLeadAuditView()
                )
        ));
    }

    @GetMapping("/{projectId}/members")
    public PageResponse<ProjectMemberResponse> listMembers(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = projectService.listMembers(actor, workspaceId, projectId, PageRequest.of(Math.max(page, 0), safeSize));
        return new PageResponse<>(
                result.items().stream().map(ProjectMemberResponse::from).toList(),
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }

    @GetMapping("/{projectId}/assignable-members")
    public PageResponse<AssignableMemberResponse> listAssignableMembers(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = projectService.listAssignableMembers(
                actor, workspaceId, projectId, PageRequest.of(Math.max(page, 0), safeSize)
        );
        return new PageResponse<>(
                result.items().stream().map(AssignableMemberResponse::from).toList(),
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }

    @GetMapping("/{projectId}/eligible-workspace-members")
    public PageResponse<EligibleWorkspaceMemberResponse> listEligibleWorkspaceMembers(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = projectService.listEligibleWorkspaceMembers(
                actor, workspaceId, projectId, PageRequest.of(Math.max(page, 0), safeSize)
        );
        return new PageResponse<>(
                result.items().stream().map(EligibleWorkspaceMemberResponse::from).toList(),
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }

    @PostMapping("/{projectId}/members")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectMemberResponse addMember(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @Valid @RequestBody ProjectMemberAddRequest request
    ) {
        return ProjectMemberResponse.from(projectService.addMember(
                actor, workspaceId, projectId, request.workspaceMemberId(), request.role()
        ));
    }

    @PatchMapping("/{projectId}/members/{projectMemberId}/role")
    public ProjectMemberResponse changeMemberRole(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID projectMemberId,
            @Valid @RequestBody ProjectRoleChangeRequest request
    ) {
        return ProjectMemberResponse.from(projectService.changeMemberRole(
                actor, workspaceId, projectId, projectMemberId, request.role()
        ));
    }

    @DeleteMapping("/{projectId}/members/{projectMemberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID projectMemberId
    ) {
        projectService.removeMember(actor, workspaceId, projectId, projectMemberId);
    }

    @PostMapping("/{projectId}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leaveProject(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId
    ) {
        projectService.leaveProject(actor, workspaceId, projectId);
    }
}
