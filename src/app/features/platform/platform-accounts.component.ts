import { Component, inject, signal } from '@angular/core';
import { LucideAngularModule, ShieldAlert, ShieldCheck } from 'lucide-angular';
import { ACCOUNT_STATUS_LABELS, AccountStatus, PlatformRole } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-platform-accounts',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="accounts-page">
      <div class="info-banner">
        <strong>Platform Operasyon Görünümü (PLATFORM_ADMIN):</strong>
        Yalnızca hesap metadata'sı ve durum yönetimi (suspend / restore) yapılabilir; müşteri proje içeriklerine erişim yoktur.
      </div>

      @if (notice()) {
        <div class="notice">{{ notice() }}</div>
      }

      <div class="card table-card">
        <table class="acc-table">
          <thead>
            <tr>
              <th>Hesap</th>
              <th>Platform Rolü</th>
              <th>Durum</th>
              <th class="right">Operasyon</th>
            </tr>
          </thead>
          <tbody>
            @for (u of store.users(); track u.id) {
              <tr>
                <td>
                  <div class="user-cell">
                    <span class="avatar" [style.background-color]="u.avatarColor ?? '#4f46e5'">
                      {{ u.avatarInitials }}
                    </span>
                    <div>
                      <strong>{{ u.fullName }}</strong>
                      <span>{{ u.email }}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span class="role-pill">
                    {{ u.platformRole === PlatformRole.PLATFORM_ADMIN ? 'PLATFORM_ADMIN' : 'USER' }}
                  </span>
                </td>
                <td>
                  <span
                    class="badge"
                    [class.badge-done]="u.status === AccountStatus.ACTIVE"
                    [class.badge-review]="u.status === AccountStatus.UNVERIFIED"
                    [class.badge-todo]="u.status === AccountStatus.SUSPENDED"
                  >
                    {{ statusLabels[u.status] }}
                  </span>
                </td>
                <td class="right">
                  @if (u.id === auth.currentUser().id) {
                    <span class="muted">Aktif oturum</span>
                  } @else if (u.status === AccountStatus.SUSPENDED) {
                    <button type="button" class="btn btn-secondary sm" (click)="restore(u.id)">
                      <lucide-icon [img]="restoreIcon" [size]="13"></lucide-icon>
                      <span>Aktifleştir</span>
                    </button>
                  } @else {
                    <button type="button" class="btn btn-danger-outline sm" (click)="suspend(u.id)">
                      <lucide-icon [img]="suspendIcon" [size]="13"></lucide-icon>
                      <span>Askıya Al</span>
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: `
    .accounts-page { display: flex; flex-direction: column; gap: 16px; }
    .info-banner { padding: 12px 16px; border-radius: var(--radius-md); background-color: var(--color-primary-soft); color: var(--text-primary); font-size: 12.5px; }
    .notice { padding: 10px 14px; border-radius: var(--radius-md); background-color: var(--status-done-bg); color: var(--status-done-text); font-size: 12.5px; }
    .table-card { overflow-x: auto; }
    .acc-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 620px;
      th { text-align: left; padding: 12px 18px; font-size: 11px; text-transform: uppercase; color: var(--text-muted); background-color: var(--bg-canvas); border-bottom: 1px solid var(--border-default); }
      td { padding: 13px 18px; border-bottom: 1px solid var(--border-subtle); font-size: 13px; }
      .right { text-align: right; }
    }
    .user-cell { display: flex; align-items: center; gap: 10px; strong { display: block; font-size: 13.5px; } span { font-size: 12px; color: var(--text-muted); } }
    .avatar { width: 32px; height: 32px; border-radius: var(--radius-full); color: #fff; font-size: 11px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
    .role-pill { padding: 2px 8px; border-radius: var(--radius-xs); background-color: var(--bg-subtle); font-family: monospace; font-size: 11px; }
    .btn.sm { height: 28px; font-size: 12px; }
    .btn-danger-outline { background: transparent; color: var(--status-danger-text); border: 1px solid var(--status-danger-text); &:hover { background-color: var(--status-danger-bg); } }
    .muted { font-size: 12px; color: var(--text-muted); }
  `,
})
export class PlatformAccountsComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly auth = inject(AuthService);

  readonly suspendIcon = ShieldAlert;
  readonly restoreIcon = ShieldCheck;
  readonly AccountStatus = AccountStatus;
  readonly PlatformRole = PlatformRole;
  readonly statusLabels = ACCOUNT_STATUS_LABELS;

  readonly notice = signal<string | null>(null);

  suspend(userId: string): void {
    this.store.suspendAccount(userId, 'Platform yöneticisi tarafından askıya alındı.');
    this.showNotice('Hesap askıya alındı (mevcut oturumlar geçersiz kılınır).');
  }

  restore(userId: string): void {
    this.store.restoreAccount(userId);
    this.showNotice('Hesap yeniden aktifleştirildi.');
  }

  private showNotice(msg: string): void {
    this.notice.set(msg);
    setTimeout(() => this.notice.set(null), 3500);
  }
}
