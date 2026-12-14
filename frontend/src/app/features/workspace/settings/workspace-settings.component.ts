import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ArrowRightLeft, LogOut, LucideAngularModule, Save, Settings } from 'lucide-angular';
import { WorkspaceApiService } from '../../../core/api';
import { MembershipStatus } from '../../../core/models';
import { ApiSyncService } from '../../../core/services/api-sync.service';
import { AuthService } from '../../../core/services/auth.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';

@Component({
  selector: 'app-workspace-settings',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule],
  templateUrl: './workspace-settings.component.html',
  styleUrl: './workspace-settings.component.scss',
})
export class WorkspaceSettingsComponent implements OnInit {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
  private readonly auth = inject(AuthService);
  private readonly workspaceApi = inject(WorkspaceApiService);
  private readonly apiSync = inject(ApiSyncService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly settingsIcon = Settings;
  readonly saveIcon = Save;
  readonly transferIcon = ArrowRightLeft;
  readonly leaveIcon = LogOut;

  readonly workspace = computed(() => this.store.activeWorkspace());
  readonly transferCandidates = computed(() =>
    this.store.workspaceUsers().filter((m) => m.user.id !== this.auth.currentUser().id)
  );

  readonly transferTargetId = signal('');
  readonly notice = signal<string | null>(null);
  readonly noticeError = signal(false);

  readonly settingsForm = this.fb.nonNullable.group({
    name: [this.workspace().name, [Validators.required, Validators.minLength(2)]],
    allowExternalProjectInvitations: [this.workspace().settings.allowExternalProjectInvitations],
  });

  ngOnInit(): void {
    const wsId = this.workspace().id;
    if (this.auth.apiMode() && wsId) {
      this.workspaceApi.getSettings(wsId).subscribe({
        next: (s) => {
          this.settingsForm.patchValue({
            name: this.workspace().name,
            allowExternalProjectInvitations: s.allowExternalProjectInvitations,
          });
        },
      });
    }
  }

  saveSettings(): void {
    if (this.settingsForm.invalid) return;
    const wsId = this.workspace().id;
    const { allowExternalProjectInvitations } = this.settingsForm.getRawValue();

    if (this.auth.apiMode() && wsId) {
      this.workspaceApi.updateSettings(wsId, allowExternalProjectInvitations).subscribe({
        next: () => {
          this.apiSync.syncWorkspace(wsId).subscribe();
          this.showNotice('Workspace ayarları güncellendi.', false);
        },
        error: (err) => this.showNotice(err?.message ?? 'Ayarlar güncellenemedi.', true),
      });
      return;
    }

    this.store.updateWorkspaceSettings(wsId, this.settingsForm.getRawValue());
    this.showNotice('Workspace ayarları güncellendi.', false);
  }

  onTransferTarget(event: Event): void {
    this.transferTargetId.set((event.target as HTMLSelectElement).value);
  }

  async transferOwnership(): Promise<void> {
    const targetUserId = this.transferTargetId();
    const wsId = this.workspace().id;
    if (!targetUserId || !wsId) return;
    const ok = await this.confirmDialog.confirm({
      title: 'Workspace Sahipliğini Devret',
      message:
        'Sahipliği devrettiğinizde kendi rolünüz ADMIN olarak güncellenecektir. Devam etmek istiyor musunuz?',
      confirmLabel: 'Sahipliği Devret',
      danger: true,
    });
    if (!ok) return;

    if (this.auth.apiMode()) {
      const wsMember = this.store
        .workspaceMembers()
        .find(
          (m) =>
            m.workspaceId === wsId &&
            m.userId === targetUserId &&
            m.status === MembershipStatus.ACTIVE
        );
      if (!wsMember) return;
      this.workspaceApi.transferOwnership(wsId, wsMember.id).subscribe({
        next: () => {
          this.transferTargetId.set('');
          this.apiSync.syncWorkspaces().subscribe();
          this.apiSync.syncWorkspace(wsId).subscribe();
          this.showNotice('Workspace sahipliği devredildi.', false);
        },
        error: (err) => this.showNotice(err?.message ?? 'Sahiplik devredilemedi.', true),
      });
      return;
    }

    const res = this.store.transferWorkspaceOwnership(wsId, targetUserId);
    this.showNotice(res.ok ? 'Workspace sahipliği devredildi.' : res.error!, !res.ok);
    if (res.ok) this.transferTargetId.set('');
  }

  async leave(): Promise<void> {
    const wsId = this.workspace().id;
    if (!wsId) return;
    const ok = await this.confirmDialog.confirm({
      title: 'Workspace’ten Ayrıl',
      message:
        'Ayrıldığınızda bu çalışma alanındaki tüm proje üyelikleriniz de sonlandırılacaktır. Emin misiniz?',
      confirmLabel: 'Ayrıl',
      danger: true,
    });
    if (!ok) return;

    if (this.auth.apiMode()) {
      this.workspaceApi.leave(wsId).subscribe({
        next: () => {
          this.apiSync.syncWorkspaces().subscribe((workspaces) => {
            const nextWs = workspaces[0];
            if (nextWs) {
              this.router.navigate(['/workspaces', nextWs.id, 'dashboard']);
            } else {
              this.router.navigate(['/profile']);
            }
          });
        },
        error: (err) => this.showNotice(err?.message ?? 'Ayrılamadınız.', true),
      });
      return;
    }

    const res = this.store.leaveWorkspace(wsId);
    if (!res.ok) {
      this.showNotice(res.error!, true);
      return;
    }
    this.router.navigate(['/workspaces', this.store.getDefaultWorkspaceId(), 'dashboard']);
  }

  private showNotice(msg: string, isError: boolean): void {
    this.notice.set(msg);
    this.noticeError.set(isError);
    setTimeout(() => this.notice.set(null), 4000);
  }
}
