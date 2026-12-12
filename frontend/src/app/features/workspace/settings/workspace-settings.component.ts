import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ArrowRightLeft, LogOut, LucideAngularModule, Save, Settings } from 'lucide-angular';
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
export class WorkspaceSettingsComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
  private readonly auth = inject(AuthService);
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
    name: [this.workspace().name, [Validators.required, Validators.minLength(3)]],
    allowExternalProjectInvitations: [this.workspace().settings.allowExternalProjectInvitations],
  });

  saveSettings(): void {
    if (this.settingsForm.invalid) return;
    this.store.updateWorkspaceSettings(this.workspace().id, this.settingsForm.getRawValue());
    this.showNotice('Workspace ayarları güncellendi.', false);
  }

  onTransferTarget(event: Event): void {
    this.transferTargetId.set((event.target as HTMLSelectElement).value);
  }

  async transferOwnership(): Promise<void> {
    const target = this.transferTargetId();
    if (!target) return;
    const ok = await this.confirmDialog.confirm({
      title: 'Workspace Sahipliğini Devret',
      message:
        'Sahipliği devrettiğinizde kendi rolünüz ADMIN olarak güncellenecektir. Devam etmek istiyor musunuz?',
      confirmLabel: 'Sahipliği Devret',
      danger: true,
    });
    if (!ok) return;
    const res = this.store.transferWorkspaceOwnership(this.workspace().id, target);
    this.showNotice(res.ok ? 'Workspace sahipliği devredildi.' : res.error!, !res.ok);
    if (res.ok) this.transferTargetId.set('');
  }

  async leave(): Promise<void> {
    const ok = await this.confirmDialog.confirm({
      title: 'Workspace’ten Ayrıl',
      message:
        'Ayrıldığınızda bu çalışma alanındaki tüm proje üyelikleriniz de sonlandırılacaktır. Emin misiniz?',
      confirmLabel: 'Ayrıl',
      danger: true,
    });
    if (!ok) return;
    const res = this.store.leaveWorkspace(this.workspace().id);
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
