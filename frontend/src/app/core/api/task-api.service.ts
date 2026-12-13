import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse, TaskPriority, TaskStatus, TaskType } from '../models';

export interface MemberRefDto {
  id: string;
  fullName: string;
}

export interface TaskSummaryDto {
  id: string;
  workspaceId: string;
  projectId: string;
  taskKey: string;
  title: string;
  taskType: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: MemberRefDto | null;
  dueDate: string | null;
  version: number;
}

export interface TaskDetailDto extends TaskSummaryDto {
  description: string;
  sourceBranch: string | null;
  targetBranch: string | null;
  mergeRequestUrl: string | null;
  createdBy: MemberRefDto | null;
  createdAt: string;
  updatedAt: string;
  startedAt: string | null;
  completedAt: string | null;
  allowedActions: string[];
}

export interface ProgressNoteDto {
  id: string;
  taskId: string;
  author: MemberRefDto | null;
  body: string;
  createdAt: string;
}

export interface ProgressResultDto {
  task: TaskDetailDto;
  note: ProgressNoteDto;
}

export interface TaskCreateRequest {
  title: string;
  description: string;
  taskType: TaskType;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export interface TaskMetadataPatchRequest {
  expectedVersion: number;
  title?: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export interface TechnicalInfoUpdateRequest {
  expectedVersion: number;
  sourceBranch?: string | null;
  targetBranch?: string | null;
  mergeRequestUrl?: string | null;
}

@Injectable({ providedIn: 'root' })
export class TaskApiService {
  private readonly http = inject(HttpClient);

  private url(workspaceId: string, projectId: string): string {
    return `/api/v1/workspaces/${workspaceId}/projects/${projectId}/tasks`;
  }

  listProjectTasks(
    workspaceId: string,
    projectId: string,
    status?: TaskStatus,
    page = 0,
    size = 25
  ): Observable<PageResponse<TaskSummaryDto>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<PageResponse<TaskSummaryDto>>(this.url(workspaceId, projectId), {
      params,
    });
  }

  listMyTasks(page = 0, size = 25): Observable<PageResponse<TaskSummaryDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<TaskSummaryDto>>('/api/v1/me/tasks', { params });
  }

  create(
    workspaceId: string,
    projectId: string,
    body: TaskCreateRequest
  ): Observable<TaskDetailDto> {
    return this.http.post<TaskDetailDto>(this.url(workspaceId, projectId), body);
  }

  getById(workspaceId: string, projectId: string, taskId: string): Observable<TaskDetailDto> {
    return this.http.get<TaskDetailDto>(`${this.url(workspaceId, projectId)}/${taskId}`);
  }

  updateMetadata(
    workspaceId: string,
    projectId: string,
    taskId: string,
    body: TaskMetadataPatchRequest
  ): Observable<TaskDetailDto> {
    return this.http.patch<TaskDetailDto>(
      `${this.url(workspaceId, projectId)}/${taskId}/metadata`,
      body
    );
  }

  assign(
    workspaceId: string,
    projectId: string,
    taskId: string,
    expectedVersion: number,
    assigneeMemberId: string | null
  ): Observable<TaskDetailDto> {
    return this.http.put<TaskDetailDto>(`${this.url(workspaceId, projectId)}/${taskId}/assignee`, {
      expectedVersion,
      assigneeMemberId,
    });
  }

  claim(
    workspaceId: string,
    projectId: string,
    taskId: string,
    expectedVersion: number
  ): Observable<TaskDetailDto> {
    return this.http.post<TaskDetailDto>(`${this.url(workspaceId, projectId)}/${taskId}/claim`, {
      expectedVersion,
    });
  }

  start(
    workspaceId: string,
    projectId: string,
    taskId: string,
    expectedVersion: number
  ): Observable<TaskDetailDto> {
    return this.http.post<TaskDetailDto>(`${this.url(workspaceId, projectId)}/${taskId}/start`, {
      expectedVersion,
    });
  }

  release(
    workspaceId: string,
    projectId: string,
    taskId: string,
    expectedVersion: number
  ): Observable<TaskDetailDto> {
    return this.http.post<TaskDetailDto>(`${this.url(workspaceId, projectId)}/${taskId}/release`, {
      expectedVersion,
    });
  }

  updateTechnicalInfo(
    workspaceId: string,
    projectId: string,
    taskId: string,
    body: TechnicalInfoUpdateRequest
  ): Observable<TaskDetailDto> {
    return this.http.put<TaskDetailDto>(
      `${this.url(workspaceId, projectId)}/${taskId}/technical-info`,
      body
    );
  }

  addProgressNote(
    workspaceId: string,
    projectId: string,
    taskId: string,
    expectedVersion: number,
    body: string
  ): Observable<ProgressResultDto> {
    return this.http.post<ProgressResultDto>(
      `${this.url(workspaceId, projectId)}/${taskId}/progress-notes`,
      { expectedVersion, body }
    );
  }

  listProgressNotes(
    workspaceId: string,
    projectId: string,
    taskId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<ProgressNoteDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<ProgressNoteDto>>(
      `${this.url(workspaceId, projectId)}/${taskId}/progress-notes`,
      { params }
    );
  }
}
