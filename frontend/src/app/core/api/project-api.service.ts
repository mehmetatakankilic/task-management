import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MembershipStatus, PageResponse, ProjectRole } from '../models';

export interface ProjectSummaryDto {
  id: string;
  workspaceId: string;
  code: string;
  name: string;
  myRole: ProjectRole | null;
  contentAccessible: boolean;
}

export interface ProjectDetailDto {
  id: string;
  workspaceId: string;
  code: string;
  name: string;
  description: string;
  repositoryUrl: string | null;
  defaultTargetBranch: string | null;
  myRole: ProjectRole | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSettingsDto {
  projectId: string;
  allowManagerInvite: boolean;
  allowTechLeadInvite: boolean;
  allowManagerAddMember: boolean;
  allowTechLeadAddMember: boolean;
  allowDeveloperCreateTask: boolean;
  allowAdminWork: boolean;
  allowManagerWork: boolean;
  allowTechLeadWork: boolean;
  allowTechLeadReview: boolean;
  allowTechLeadAuditView: boolean;
  requireBranch: boolean;
  requireMergeRequest: boolean;
  reviewRequired: boolean;
  submissionNotesRequired: boolean;
  allowDeveloperClaim: boolean;
  allowDeveloperRelease: boolean;
  allowDeveloperViewOthers: boolean;
  updatedAt: string;
}

export interface ProjectMemberDto {
  id: string;
  workspaceMemberId: string;
  userId: string | null;
  email: string | null;
  fullName: string | null;
  role: ProjectRole;
  status: MembershipStatus;
  joinedAt: string;
}

export interface AssignableMemberDto {
  id: string;
  fullName: string | null;
  role: ProjectRole;
}

export interface EligibleWorkspaceMemberDto {
  workspaceMemberId: string;
  fullName: string | null;
  email: string | null;
}

export interface ProjectCreateRequest {
  code: string;
  name: string;
  description?: string;
  repositoryUrl?: string | null;
  defaultTargetBranch?: string | null;
  initialAdminWorkspaceMemberId?: string | null;
  personalProfile?: boolean;
}

export interface ProjectMetadataPatchRequest {
  name?: string;
  description?: string;
  repositoryUrl?: string | null;
  defaultTargetBranch?: string | null;
}

@Injectable({ providedIn: 'root' })
export class ProjectApiService {
  private readonly http = inject(HttpClient);

  private url(workspaceId: string): string {
    return `/api/v1/workspaces/${workspaceId}/projects`;
  }

  list(workspaceId: string, page = 0, size = 25): Observable<PageResponse<ProjectSummaryDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<ProjectSummaryDto>>(this.url(workspaceId), { params });
  }

  create(workspaceId: string, body: ProjectCreateRequest): Observable<ProjectSummaryDto> {
    return this.http.post<ProjectSummaryDto>(this.url(workspaceId), body);
  }

  getById(workspaceId: string, projectId: string): Observable<ProjectDetailDto> {
    return this.http.get<ProjectDetailDto>(`${this.url(workspaceId)}/${projectId}`);
  }

  updateMetadata(
    workspaceId: string,
    projectId: string,
    body: ProjectMetadataPatchRequest
  ): Observable<ProjectDetailDto> {
    return this.http.patch<ProjectDetailDto>(`${this.url(workspaceId)}/${projectId}`, body);
  }

  getSettings(workspaceId: string, projectId: string): Observable<ProjectSettingsDto> {
    return this.http.get<ProjectSettingsDto>(`${this.url(workspaceId)}/${projectId}/settings`);
  }

  updateWorkflowSettings(
    workspaceId: string,
    projectId: string,
    body: Partial<
      Pick<
        ProjectSettingsDto,
        | 'requireBranch'
        | 'requireMergeRequest'
        | 'reviewRequired'
        | 'submissionNotesRequired'
        | 'allowDeveloperClaim'
        | 'allowDeveloperRelease'
        | 'allowDeveloperViewOthers'
      >
    >
  ): Observable<ProjectSettingsDto> {
    return this.http.patch<ProjectSettingsDto>(
      `${this.url(workspaceId)}/${projectId}/settings/workflow`,
      body
    );
  }

  updatePermissionSettings(
    workspaceId: string,
    projectId: string,
    body: Partial<
      Pick<
        ProjectSettingsDto,
        | 'allowManagerInvite'
        | 'allowTechLeadInvite'
        | 'allowManagerAddMember'
        | 'allowTechLeadAddMember'
        | 'allowDeveloperCreateTask'
        | 'allowAdminWork'
        | 'allowManagerWork'
        | 'allowTechLeadWork'
        | 'allowTechLeadReview'
        | 'allowTechLeadAuditView'
      >
    >
  ): Observable<ProjectSettingsDto> {
    return this.http.patch<ProjectSettingsDto>(
      `${this.url(workspaceId)}/${projectId}/settings/permissions`,
      body
    );
  }

  listMembers(
    workspaceId: string,
    projectId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<ProjectMemberDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<ProjectMemberDto>>(
      `${this.url(workspaceId)}/${projectId}/members`,
      { params }
    );
  }

  listAssignableMembers(
    workspaceId: string,
    projectId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<AssignableMemberDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<AssignableMemberDto>>(
      `${this.url(workspaceId)}/${projectId}/assignable-members`,
      { params }
    );
  }

  listEligibleWorkspaceMembers(
    workspaceId: string,
    projectId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<EligibleWorkspaceMemberDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<EligibleWorkspaceMemberDto>>(
      `${this.url(workspaceId)}/${projectId}/eligible-workspace-members`,
      { params }
    );
  }

  addMember(
    workspaceId: string,
    projectId: string,
    workspaceMemberId: string,
    role: ProjectRole
  ): Observable<ProjectMemberDto> {
    return this.http.post<ProjectMemberDto>(`${this.url(workspaceId)}/${projectId}/members`, {
      workspaceMemberId,
      role,
    });
  }

  changeMemberRole(
    workspaceId: string,
    projectId: string,
    projectMemberId: string,
    role: ProjectRole
  ): Observable<ProjectMemberDto> {
    return this.http.patch<ProjectMemberDto>(
      `${this.url(workspaceId)}/${projectId}/members/${projectMemberId}/role`,
      { role }
    );
  }

  removeMember(workspaceId: string, projectId: string, projectMemberId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.url(workspaceId)}/${projectId}/members/${projectMemberId}`
    );
  }

  leave(workspaceId: string, projectId: string): Observable<void> {
    return this.http.post<void>(`${this.url(workspaceId)}/${projectId}/leave`, {});
  }
}
