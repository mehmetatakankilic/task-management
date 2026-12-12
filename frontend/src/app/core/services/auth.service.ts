import { Injectable, computed, signal } from '@angular/core';
import { AccountStatus, PlatformRole, User } from '../models';
import { MOCK_USERS } from '../../mocks';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly _currentUser = signal<User>(MOCK_USERS[0]);
  private readonly _isAuthenticated = signal<boolean>(true);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = this._isAuthenticated.asReadonly();
  readonly isPlatformAdmin = computed(
    () => this._currentUser().platformRole === PlatformRole.PLATFORM_ADMIN
  );
  readonly isActiveAccount = computed(
    () => this._currentUser().status === AccountStatus.ACTIVE
  );

  login(email: string, _password: string): { ok: boolean; user?: User; error?: string } {
    const normalized = email.trim().toLowerCase();
    const matched =
      MOCK_USERS.find((u) => u.email.toLowerCase() === normalized) ?? MOCK_USERS[0];
    if (matched.status === AccountStatus.SUSPENDED) {
      return { ok: false, error: 'Hesabınız askıya alınmıştır.' };
    }
    if (matched.status === AccountStatus.UNVERIFIED) {
      return { ok: false, error: 'Giriş yapmadan önce e-posta adresinizi doğrulamanız gerekir.' };
    }
    this._currentUser.set(matched);
    this._isAuthenticated.set(true);
    return { ok: true, user: matched };
  }

  loginAs(userId: string, usersList?: User[]): User | undefined {
    const source = usersList ?? MOCK_USERS;
    const matched = source.find((u) => u.id === userId);
    if (matched) {
      this._currentUser.set(matched);
      this._isAuthenticated.set(true);
    }
    return matched;
  }

  updateCurrentUser(updated: User): void {
    if (this._currentUser().id === updated.id) {
      this._currentUser.set(updated);
    }
  }

  logout(): void {
    this._isAuthenticated.set(false);
  }
}
