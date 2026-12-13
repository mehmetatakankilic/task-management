import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuditScope, PageResponse } from '../models';

export interface AuditEntryDto {
  id: string;
  scope: AuditScope;
  workspaceId: string | null;
  projectId: string | null;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown>;
  occurredAt: string;
}

@Injectable({ providedIn: 'root' })
export class AuditApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1';

  listWorkspaceAudit(
    workspaceId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<AuditEntryDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<AuditEntryDto>>(
      `${this.base}/workspaces/${workspaceId}/audit`,
      { params }
    );
  }

  listProjectAudit(
    workspaceId: string,
    projectId: string,
    page = 0,
    size = 25
  ): Observable<PageResponse<AuditEntryDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<AuditEntryDto>>(
      `${this.base}/workspaces/${workspaceId}/projects/${projectId}/audit`,
      { params }
    );
  }

  listPlatformAudit(page = 0, size = 25): Observable<PageResponse<AuditEntryDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<AuditEntryDto>>(`${this.base}/platform/audit`, { params });
  }
}
