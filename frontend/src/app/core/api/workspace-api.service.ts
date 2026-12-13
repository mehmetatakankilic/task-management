import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MembershipStatus, PageResponse, WorkspaceRole } from '../models';

export interface WorkspaceViewDto {
  id: string;
  name: string;
  myRole: WorkspaceRole;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceSettingsDto {
  workspaceId: string;
  allowExternalProjectInvitations: boolean;
  updatedAt: string;
}

export interface WorkspaceMemberDto {
  id: string;
  workspaceId: string;
  userId: string;
  email: string | null;
  fullName: string | null;
  role: WorkspaceRole;
  status: MembershipStatus;
  joinedAt: string;
}

@Injectable({ providedIn: 'root' })
export class WorkspaceApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1/workspaces';

  list(page = 0, size = 25): Observable<PageResponse<WorkspaceViewDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<WorkspaceViewDto>>(this.base, { params });
  }

  create(name: string): Observable<WorkspaceViewDto> {
    return this.http.post<WorkspaceViewDto>(this.base, { name });
  }

  getById(workspaceId: string): Observable<WorkspaceViewDto> {
    return this.http.get<WorkspaceViewDto>(`${this.base}/${workspaceId}`);
  }

  getSettings(workspaceId: string): Observable<WorkspaceSettingsDto> {
    return this.http.get<WorkspaceSettingsDto>(`${this.base}/${workspaceId}/settings`);
  }

  updateSettings(
    workspaceId: string,
    allowExternalProjectInvitations: boolean
  ): Observable<WorkspaceSettingsDto> {
    return this.http.patch<WorkspaceSettingsDto>(`${this.base}/${workspaceId}/settings`, {
      allowExternalProjectInvitations,
    });
  }

  listMembers(
    workspaceId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<WorkspaceMemberDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<WorkspaceMemberDto>>(`${this.base}/${workspaceId}/members`, {
      params,
    });
  }

  changeMemberRole(
    workspaceId: string,
    workspaceMemberId: string,
    role: WorkspaceRole
  ): Observable<WorkspaceMemberDto> {
    return this.http.patch<WorkspaceMemberDto>(
      `${this.base}/${workspaceId}/members/${workspaceMemberId}/role`,
      { role }
    );
  }

  transferOwnership(workspaceId: string, targetWorkspaceMemberId: string): Observable<void> {
    return this.http.post<void>(`${this.base}/${workspaceId}/ownership-transfer`, {
      targetWorkspaceMemberId,
    });
  }

  removeMember(workspaceId: string, workspaceMemberId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${workspaceId}/members/${workspaceMemberId}`);
  }

  leave(workspaceId: string): Observable<void> {
    return this.http.post<void>(`${this.base}/${workspaceId}/leave`, {});
  }
}
