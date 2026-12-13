import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, of, switchMap, tap } from 'rxjs';
import { AuthApiService, RegisterRequest, SessionViewDto, UserProfileDto } from '../api';
import { CsrfService } from '../http/csrf.service';
import { AccountStatus, PlatformRole, User } from '../models';

const EMPTY_USER: User = {
  id: '',
  fullName: '',
  email: '',
  avatarInitials: 'TF',
  title: '',
  status: AccountStatus.UNVERIFIED,
  platformRole: PlatformRole.USER,
  emailVerifiedAt: null,
  createdAt: '',
  updatedAt: '',
};

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly authApi = inject(AuthApiService);
  private readonly csrf = inject(CsrfService);

  private readonly _currentUser = signal<User>(EMPTY_USER);
  private readonly _isAuthenticated = signal<boolean>(false);
  private readonly _apiMode = signal<boolean>(true);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = this._isAuthenticated.asReadonly();
  readonly apiMode = this._apiMode.asReadonly();
  readonly isPlatformAdmin = computed(
    () => this._currentUser().platformRole === PlatformRole.PLATFORM_ADMIN
  );
  readonly isActiveAccount = computed(
    () => this._currentUser().status === AccountStatus.ACTIVE
  );

  /**
   * Fetches a fresh CSRF token and checks for an active backend session cookie.
   */
  bootstrapSession(): Observable<SessionViewDto | null> {
    return this.csrf.refresh().pipe(
      switchMap(() => this.authApi.getSession()),
      tap((session) => {
        this._currentUser.set(this.mapProfileToUser(session.user));
        this._isAuthenticated.set(true);
        this._apiMode.set(true);
      }),
      catchError(() => {
        this._currentUser.set(EMPTY_USER);
        this._isAuthenticated.set(false);
        return of(null);
      })
    );
  }

  loginWithApi(email: string, password: string): Observable<SessionViewDto> {
    return this.csrf.refresh().pipe(
      switchMap(() => this.authApi.login({ email, password })),
      tap((session) => {
        this._currentUser.set(this.mapProfileToUser(session.user));
        this._isAuthenticated.set(true);
        this._apiMode.set(true);
      }),
      switchMap((session) => this.csrf.refresh().pipe(switchMap(() => of(session))))
    );
  }

  registerWithApi(request: RegisterRequest): Observable<{ message: string }> {
    return this.csrf.refresh().pipe(switchMap(() => this.authApi.register(request)));
  }

  verifyEmailWithApi(token: string): Observable<void> {
    return this.csrf.refresh().pipe(switchMap(() => this.authApi.verifyEmail(token)));
  }

  logoutWithApi(): Observable<void> {
    return this.authApi.logout().pipe(
      tap(() => {
        this._currentUser.set(EMPTY_USER);
        this._isAuthenticated.set(false);
        this.csrf.clear();
      }),
      switchMap(() => this.csrf.refresh().pipe(switchMap(() => of(undefined)))),
      catchError(() => {
        this._currentUser.set(EMPTY_USER);
        this._isAuthenticated.set(false);
        return of(undefined);
      })
    );
  }

  updateProfileWithApi(fullName: string): Observable<UserProfileDto> {
    return this.authApi.updateProfile(fullName).pipe(
      tap((profile) => this._currentUser.set(this.mapProfileToUser(profile)))
    );
  }

  updateCurrentUser(updated: User): void {
    if (this._currentUser().id === updated.id) {
      this._currentUser.set(updated);
    }
  }

  logout(): void {
    this._currentUser.set(EMPTY_USER);
    this._isAuthenticated.set(false);
  }

  private mapProfileToUser(profile: UserProfileDto): User {
    const parts = profile.fullName.trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
    return {
      id: profile.id,
      fullName: profile.fullName,
      email: profile.email,
      avatarInitials: initials || 'TF',
      title: '',
      status: profile.status,
      platformRole: profile.platformRole,
      emailVerifiedAt: profile.emailVerifiedAt,
      createdAt: profile.createdAt,
      updatedAt: profile.createdAt,
    };
  }
}
