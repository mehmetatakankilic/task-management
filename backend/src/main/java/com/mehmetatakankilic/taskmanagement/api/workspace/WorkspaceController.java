package com.mehmetatakankilic.taskmanagement.api.workspace;

import com.mehmetatakankilic.taskmanagement.api.workspace.WorkspaceDtos.OwnershipTransferRequest;
import com.mehmetatakankilic.taskmanagement.api.workspace.WorkspaceDtos.WorkspaceCreateRequest;
import com.mehmetatakankilic.taskmanagement.api.workspace.WorkspaceDtos.WorkspaceMemberResponse;
import com.mehmetatakankilic.taskmanagement.api.workspace.WorkspaceDtos.WorkspaceRoleChangeRequest;
import com.mehmetatakankilic.taskmanagement.api.workspace.WorkspaceDtos.WorkspaceSettingsPatchRequest;
import com.mehmetatakankilic.taskmanagement.api.workspace.WorkspaceDtos.WorkspaceSettingsResponse;
import com.mehmetatakankilic.taskmanagement.api.workspace.WorkspaceDtos.WorkspaceViewResponse;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.workspace.WorkspaceService;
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
 * REST endpoints for workspace creation, settings, membership management, and ownership transfer.
 */
@RestController
@RequestMapping("/api/v1/workspaces")
public class WorkspaceController {

    private final WorkspaceService workspaceService;

    public WorkspaceController(WorkspaceService workspaceService) {
        this.workspaceService = workspaceService;
    }

    @GetMapping
    public PageResponse<WorkspaceViewResponse> listWorkspaces(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = workspaceService.listMyWorkspaces(actor, PageRequest.of(Math.max(page, 0), safeSize));
        return new PageResponse<>(
                result.items().stream().map(WorkspaceViewResponse::from).toList(),
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WorkspaceViewResponse createWorkspace(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @Valid @RequestBody WorkspaceCreateRequest request
    ) {
        return WorkspaceViewResponse.from(workspaceService.createWorkspace(actor, request.name()));
    }

    @GetMapping("/{workspaceId}")
    public WorkspaceViewResponse getWorkspace(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId
    ) {
        return WorkspaceViewResponse.from(workspaceService.getWorkspace(actor, workspaceId));
    }

    @GetMapping("/{workspaceId}/settings")
    public WorkspaceSettingsResponse getSettings(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId
    ) {
        return WorkspaceSettingsResponse.from(workspaceService.getSettings(actor, workspaceId));
    }

    @PatchMapping("/{workspaceId}/settings")
    public WorkspaceSettingsResponse updateSettings(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @Valid @RequestBody WorkspaceSettingsPatchRequest request
    ) {
        return WorkspaceSettingsResponse.from(
                workspaceService.updateSettings(actor, workspaceId, request.allowExternalProjectInvitations())
        );
    }

    @GetMapping("/{workspaceId}/members")
    public PageResponse<WorkspaceMemberResponse> listMembers(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = workspaceService.listMembers(actor, workspaceId, PageRequest.of(Math.max(page, 0), safeSize));
        return new PageResponse<>(
                result.items().stream().map(WorkspaceMemberResponse::from).toList(),
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }

    @PatchMapping("/{workspaceId}/members/{workspaceMemberId}/role")
    public WorkspaceMemberResponse changeMemberRole(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID workspaceMemberId,
            @Valid @RequestBody WorkspaceRoleChangeRequest request
    ) {
        return WorkspaceMemberResponse.from(
                workspaceService.changeMemberRole(actor, workspaceId, workspaceMemberId, request.role())
        );
    }

    @PostMapping("/{workspaceId}/ownership-transfer")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void transferOwnership(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @Valid @RequestBody OwnershipTransferRequest request
    ) {
        workspaceService.transferOwnership(actor, workspaceId, request.targetWorkspaceMemberId());
    }

    @DeleteMapping("/{workspaceId}/members/{workspaceMemberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID workspaceMemberId
    ) {
        workspaceService.removeMember(actor, workspaceId, workspaceMemberId);
    }

    @PostMapping("/{workspaceId}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leaveWorkspace(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId
    ) {
        workspaceService.leaveWorkspace(actor, workspaceId);
    }
}
