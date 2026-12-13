import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AccountStatus, PlatformRole } from '../models';

export interface MessageResponse {
  message: string;
}

export interface UserProfileDto {
  id: string;
  email: string;
  fullName: string;
  status: AccountStatus;
  platformRole: PlatformRole;
  emailVerifiedAt: string | null;
  createdAt: string;
}

export interface SessionViewDto {
  user: UserProfileDto;
  expiresAt: string;
}

export interface RegisterRequest {
  email: string;
  fullName: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1';

  register(body: RegisterRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/auth/register`, body);
  }

  verifyEmail(token: string): Observable<void> {
    return this.http.post<void>(`${this.base}/auth/verify-email`, { token });
  }

  resendVerification(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/auth/verification/resend`, { email });
  }

  login(body: LoginRequest): Observable<SessionViewDto> {
    return this.http.post<SessionViewDto>(`${this.base}/auth/login`, body);
  }

  getSession(): Observable<SessionViewDto> {
    return this.http.get<SessionViewDto>(`${this.base}/auth/session`);
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.base}/auth/logout`, {});
  }

  requestPasswordReset(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/auth/password-reset/request`, { email });
  }

  confirmPasswordReset(body: ResetPasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.base}/auth/password-reset/confirm`, body);
  }

  getProfile(): Observable<UserProfileDto> {
    return this.http.get<UserProfileDto>(`${this.base}/me`);
  }

  updateProfile(fullName: string): Observable<UserProfileDto> {
    return this.http.patch<UserProfileDto>(`${this.base}/me`, { fullName });
  }
}
