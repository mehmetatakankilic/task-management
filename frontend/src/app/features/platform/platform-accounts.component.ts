import { Component, inject, signal } from '@angular/core';
import { LucideAngularModule, ShieldAlert, ShieldCheck } from 'lucide-angular';
import { PlatformApiService } from '../../core/api';
import { ACCOUNT_STATUS_LABELS, AccountStatus, PlatformRole } from '../../core/models';
import { ApiSyncService } from '../../core/services/api-sync.service';
import { AuthService } from '../../core/services/auth.service';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-platform-accounts',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './platform-accounts.component.html',
  styleUrl: './platform-accounts.component.scss',
})
export class PlatformAccountsComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly auth = inject(AuthService);
  private readonly platformApi = inject(PlatformApiService);
  private readonly apiSync = inject(ApiSyncService);

  readonly suspendIcon = ShieldAlert;
  readonly restoreIcon = ShieldCheck;
  readonly AccountStatus = AccountStatus;
  readonly PlatformRole = PlatformRole;
  readonly statusLabels = ACCOUNT_STATUS_LABELS;

  readonly notice = signal<string | null>(null);

  suspend(userId: string): void {
    if (this.auth.apiMode()) {
      this.platformApi
        .suspendAccount(userId, 'Platform yöneticisi tarafından askıya alındı.')
        .subscribe({
          next: () => {
            this.apiSync.syncPlatform().subscribe();
            this.showNotice('Hesap askıya alındı (mevcut oturumlar geçersiz kılınır).');
          },
        });
      return;
    }
    this.store.suspendAccount(userId, 'Platform yöneticisi tarafından askıya alındı.');
    this.showNotice('Hesap askıya alındı (mevcut oturumlar geçersiz kılınır).');
  }

  restore(userId: string): void {
    if (this.auth.apiMode()) {
      this.platformApi.restoreAccount(userId).subscribe({
        next: () => {
          this.apiSync.syncPlatform().subscribe();
          this.showNotice('Hesap yeniden aktifleştirildi.');
        },
      });
      return;
    }
    this.store.restoreAccount(userId);
    this.showNotice('Hesap yeniden aktifleştirildi.');
  }

  private showNotice(msg: string): void {
    this.notice.set(msg);
    setTimeout(() => this.notice.set(null), 3500);
  }
}
