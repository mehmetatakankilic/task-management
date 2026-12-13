import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse, ReviewDecision, SubmissionStatus } from '../models';
import { MemberRefDto, TaskDetailDto } from './task-api.service';

export interface ReviewDto {
  id: string;
  submissionId: string;
  reviewer: MemberRefDto | null;
  decision: ReviewDecision;
  feedback: string | null;
  reviewedAt: string;
}

export interface SubmissionDto {
  id: string;
  taskId: string;
  attemptNumber: number;
  submittedBy: MemberRefDto | null;
  submissionNote: string | null;
  sourceBranch: string | null;
  targetBranch: string | null;
  mergeRequestUrl: string | null;
  reviewRequired: boolean;
  status: SubmissionStatus;
  submittedAt: string;
  review: ReviewDto | null;
}

export interface SubmissionResultDto {
  task: TaskDetailDto;
  submission: SubmissionDto;
}

export interface ReviewQueueItemDto {
  taskId: string;
  taskKey: string;
  taskTitle: string;
  taskVersion: number;
  submissionId: string;
  attemptNumber: number;
  submittedBy: MemberRefDto | null;
  submissionNote: string | null;
  submittedAt: string;
  canDecide: boolean;
}

@Injectable({ providedIn: 'root' })
export class ReviewApiService {
  private readonly http = inject(HttpClient);

  private projectUrl(workspaceId: string, projectId: string): string {
    return `/api/v1/workspaces/${workspaceId}/projects/${projectId}`;
  }

  submitTask(
    workspaceId: string,
    projectId: string,
    taskId: string,
    expectedVersion: number,
    submissionNote?: string | null
  ): Observable<SubmissionResultDto> {
    return this.http.post<SubmissionResultDto>(
      `${this.projectUrl(workspaceId, projectId)}/tasks/${taskId}/submissions`,
      { expectedVersion, submissionNote }
    );
  }

  listSubmissions(
    workspaceId: string,
    projectId: string,
    taskId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<SubmissionDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<SubmissionDto>>(
      `${this.projectUrl(workspaceId, projectId)}/tasks/${taskId}/submissions`,
      { params }
    );
  }

  listReviewQueue(
    workspaceId: string,
    projectId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<ReviewQueueItemDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<ReviewQueueItemDto>>(
      `${this.projectUrl(workspaceId, projectId)}/reviews`,
      { params }
    );
  }

  approve(
    workspaceId: string,
    projectId: string,
    taskId: string,
    submissionId: string,
    expectedVersion: number,
    feedback?: string | null
  ): Observable<SubmissionResultDto> {
    return this.http.post<SubmissionResultDto>(
      `${this.projectUrl(workspaceId, projectId)}/tasks/${taskId}/submissions/${submissionId}/approve`,
      { expectedVersion, feedback }
    );
  }

  requestRevision(
    workspaceId: string,
    projectId: string,
    taskId: string,
    submissionId: string,
    expectedVersion: number,
    feedback: string
  ): Observable<SubmissionResultDto> {
    return this.http.post<SubmissionResultDto>(
      `${this.projectUrl(workspaceId, projectId)}/tasks/${taskId}/submissions/${submissionId}/request-revision`,
      { expectedVersion, feedback }
    );
  }
}
