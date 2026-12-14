package com.mehmetatakankilic.taskmanagement.api.invitation;

import com.mehmetatakankilic.taskmanagement.api.invitation.InvitationDtos.InvitationAcceptedResponse;
import com.mehmetatakankilic.taskmanagement.api.invitation.InvitationDtos.InvitationValidationResponse;
import com.mehmetatakankilic.taskmanagement.api.invitation.InvitationDtos.InvitationViewResponse;
import com.mehmetatakankilic.taskmanagement.api.invitation.InvitationDtos.ProjectInviteRequest;
import com.mehmetatakankilic.taskmanagement.api.invitation.InvitationDtos.TokenRequest;
import com.mehmetatakankilic.taskmanagement.api.invitation.InvitationDtos.WorkspaceInviteRequest;
import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.application.invitation.InvitationService;
import com.mehmetatakankilic.taskmanagement.shared.paging.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * REST endpoints for workspace invitations, project invitations, token validation, and acceptance.
 */
@RestController
@RequestMapping("/api/v1")
public class InvitationController {

    private final InvitationService invitationService;

    public InvitationController(InvitationService invitationService) {
        this.invitationService = invitationService;
    }

    @PostMapping("/workspaces/{workspaceId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationViewResponse inviteToWorkspace(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @Valid @RequestBody WorkspaceInviteRequest request
    ) {
        return InvitationViewResponse.from(
                invitationService.inviteToWorkspace(actor, workspaceId, request.email(), request.role())
        );
    }

    @GetMapping("/workspaces/{workspaceId}/invitations")
    public PageResponse<InvitationViewResponse> listWorkspaceInvitations(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = invitationService.listWorkspaceInvitations(
                actor, workspaceId, PageRequest.of(Math.max(page, 0), safeSize)
        );
        return new PageResponse<>(
                result.items().stream().map(InvitationViewResponse::from).toList(),
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }

    @PostMapping("/workspaces/{workspaceId}/invitations/{invitationId}/revoke")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revokeWorkspaceInvitation(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID invitationId
    ) {
        invitationService.revokeWorkspaceInvitation(actor, workspaceId, invitationId);
    }

    @PostMapping("/workspaces/{workspaceId}/invitations/{invitationId}/resend")
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationViewResponse resendWorkspaceInvitation(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID invitationId
    ) {
        return InvitationViewResponse.from(
                invitationService.resendWorkspaceInvitation(actor, workspaceId, invitationId)
        );
    }

    @PostMapping("/workspaces/{workspaceId}/projects/{projectId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationViewResponse inviteToProject(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @Valid @RequestBody ProjectInviteRequest request
    ) {
        return InvitationViewResponse.from(
                invitationService.inviteToProject(actor, workspaceId, projectId, request.email(), request.role())
        );
    }

    @GetMapping("/workspaces/{workspaceId}/projects/{projectId}/invitations")
    public PageResponse<InvitationViewResponse> listProjectInvitations(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        var result = invitationService.listProjectInvitations(
                actor, workspaceId, projectId, PageRequest.of(Math.max(page, 0), safeSize)
        );
        return new PageResponse<>(
                result.items().stream().map(InvitationViewResponse::from).toList(),
                result.page(),
                result.size(),
                result.totalElements(),
                result.totalPages()
        );
    }

    @PostMapping("/workspaces/{workspaceId}/projects/{projectId}/invitations/{invitationId}/revoke")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revokeProjectInvitation(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID invitationId
    ) {
        invitationService.revokeProjectInvitation(actor, workspaceId, projectId, invitationId);
    }

    @PostMapping("/workspaces/{workspaceId}/projects/{projectId}/invitations/{invitationId}/resend")
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationViewResponse resendProjectInvitation(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @PathVariable UUID workspaceId,
            @PathVariable UUID projectId,
            @PathVariable UUID invitationId
    ) {
        return InvitationViewResponse.from(
                invitationService.resendProjectInvitation(actor, workspaceId, projectId, invitationId)
        );
    }

    @PostMapping("/invitations/validate")
    public InvitationValidationResponse validateInvitation(@Valid @RequestBody TokenRequest request) {
        var result = invitationService.validateToken(request.token());
        return new InvitationValidationResponse(result.valid(), result.email());
    }

    @PostMapping("/invitations/accept")
    public InvitationAcceptedResponse acceptInvitation(
            @AuthenticationPrincipal AuthenticatedUser actor,
            @Valid @RequestBody TokenRequest request
    ) {
        return InvitationAcceptedResponse.from(invitationService.acceptInvitation(actor, request.token()));
    }
}
