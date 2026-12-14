import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DeliveryStatus,
  InvitationScope,
  InvitationStatus,
  PageResponse,
  ProjectRole,
  WorkspaceRole,
} from '../models';

export interface InvitationViewDto {
  id: string;
  workspaceId: string;
  projectId: string | null;
  scope: InvitationScope;
  email: string;
  workspaceRole: WorkspaceRole | null;
  projectRole: ProjectRole | null;
  status: InvitationStatus;
  deliveryStatus: DeliveryStatus;
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
}

export interface InvitationAcceptedDto {
  workspaceId: string;
  projectId: string | null;
  scope: InvitationScope;
  workspaceRole: WorkspaceRole | null;
  projectRole: ProjectRole | null;
}

@Injectable({ providedIn: 'root' })
export class InvitationApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1';

  inviteToWorkspace(
    workspaceId: string,
    email: string,
    role: WorkspaceRole
  ): Observable<InvitationViewDto> {
    return this.http.post<InvitationViewDto>(
      `${this.base}/workspaces/${workspaceId}/invitations`,
      { email, role }
    );
  }

  listWorkspaceInvitations(
    workspaceId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<InvitationViewDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<InvitationViewDto>>(
      `${this.base}/workspaces/${workspaceId}/invitations`,
      { params }
    );
  }

  revokeWorkspaceInvitation(workspaceId: string, invitationId: string): Observable<void> {
    return this.http.post<void>(
      `${this.base}/workspaces/${workspaceId}/invitations/${invitationId}/revoke`,
      {}
    );
  }

  resendWorkspaceInvitation(
    workspaceId: string,
    invitationId: string
  ): Observable<InvitationViewDto> {
    return this.http.post<InvitationViewDto>(
      `${this.base}/workspaces/${workspaceId}/invitations/${invitationId}/resend`,
      {}
    );
  }

  inviteToProject(
    workspaceId: string,
    projectId: string,
    email: string,
    role: ProjectRole
  ): Observable<InvitationViewDto> {
    return this.http.post<InvitationViewDto>(
      `${this.base}/workspaces/${workspaceId}/projects/${projectId}/invitations`,
      { email, role }
    );
  }

  listProjectInvitations(
    workspaceId: string,
    projectId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<InvitationViewDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<InvitationViewDto>>(
      `${this.base}/workspaces/${workspaceId}/projects/${projectId}/invitations`,
      { params }
    );
  }

  revokeProjectInvitation(
    workspaceId: string,
    projectId: string,
    invitationId: string
  ): Observable<void> {
    return this.http.post<void>(
      `${this.base}/workspaces/${workspaceId}/projects/${projectId}/invitations/${invitationId}/revoke`,
      {}
    );
  }

  resendProjectInvitation(
    workspaceId: string,
    projectId: string,
    invitationId: string
  ): Observable<InvitationViewDto> {
    return this.http.post<InvitationViewDto>(
      `${this.base}/workspaces/${workspaceId}/projects/${projectId}/invitations/${invitationId}/resend`,
      {}
    );
  }

  validateToken(token: string): Observable<{ valid: boolean; email: string | null }> {
    return this.http.post<{ valid: boolean; email: string | null }>(
      `${this.base}/invitations/validate`,
      { token }
    );
  }

  acceptInvitation(token: string): Observable<InvitationAcceptedDto> {
    return this.http.post<InvitationAcceptedDto>(`${this.base}/invitations/accept`, { token });
  }
}
