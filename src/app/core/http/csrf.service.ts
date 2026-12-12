import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

export interface CsrfTokenResponse {
  token: string;
  headerName: string; // 'X-XSRF-TOKEN'
}

/**
 * docs/14-api-design.md uyumlu CSRF token yönetimi.
 * - Uygulama başlangıcında, login sonrası ve logout sonrası refresh() çağrılır.
 * - Token yalnızca bellekte (signal) tutulur; localStorage kullanılmaz.
 */
@Injectable({
  providedIn: 'root',
})
export class CsrfService {
  private readonly http = inject(HttpClient);

  readonly token = signal<string | null>(null);
  readonly headerName = signal<string>('X-XSRF-TOKEN');

  refresh(): Observable<CsrfTokenResponse> {
    return this.http.get<CsrfTokenResponse>('/api/v1/auth/csrf', { withCredentials: true }).pipe(
      tap((res) => {
        this.token.set(res.token);
        this.headerName.set(res.headerName || 'X-XSRF-TOKEN');
      })
    );
  }

  clear(): void {
    this.token.set(null);
  }
}
