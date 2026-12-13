import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse } from '../models';
import { UserProfileDto } from './auth-api.service';

export interface PlatformOverviewDto {
  totalUsers: number;
  totalWorkspaces: number;
  totalProjects: number;
}

@Injectable({ providedIn: 'root' })
export class PlatformApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1/platform';

  getOverview(): Observable<PlatformOverviewDto> {
    return this.http.get<PlatformOverviewDto>(`${this.base}/overview`);
  }

  listAccounts(page = 0, size = 25): Observable<PageResponse<UserProfileDto>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<UserProfileDto>>(`${this.base}/accounts`, { params });
  }

  suspendAccount(userId: string, reason?: string): Observable<UserProfileDto> {
    return this.http.post<UserProfileDto>(`${this.base}/accounts/${userId}/suspend`, { reason });
  }

  restoreAccount(userId: string): Observable<UserProfileDto> {
    return this.http.post<UserProfileDto>(`${this.base}/accounts/${userId}/restore`, {});
  }
}
