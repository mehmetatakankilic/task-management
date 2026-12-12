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
  template: `
    <div class="ws-settings-page">
      @if (notice()) {
        <div class="alert" [class.error]="noticeError()">{{ notice() }}</div>
      }

      <!-- Genel Workspace Ayarları -->
      <section class="card panel">
        <div class="panel-head">
          <span class="head-icon"><lucide-icon [img]="settingsIcon" [size]="18"></lucide-icon></span>
          <div>
            <h2>Workspace Ayarları</h2>
            <p>GET / PATCH /workspaces/{{ workspace().id }}/settings kontratına karşılık gelir.</p>
          </div>
        </div>

        <form class="panel-body" [formGroup]="settingsForm" (ngSubmit)="saveSettings()">
          <div class="form-field">
            <label for="ws-name">Workspace Adı</label>
            <input id="ws-name" type="text" formControlName="name" />
          </div>

          <label class="toggle-row">
            <div>
              <strong>Dış Proje Davetlerine İzin Ver (allowExternalProjectInvitations)</strong>
              <span>Açık olduğunda Workspace üyesi olmayan e-postalar doğrudan projeye davet edilebilir ve sınırlı MEMBER olarak eklenir.</span>
            </div>
            <input type="checkbox" class="switch-input" formControlName="allowExternalProjectInvitations" />
          </label>

          <div class="actions">
            <button type="submit" class="btn btn-primary" [disabled]="!permissions.canManageWorkspaceSettings()">
              <lucide-icon [img]="saveIcon" [size]="14"></lucide-icon>
              <span>Ayarları Kaydet</span>
            </button>
          </div>
        </form>
      </section>

      <!-- Sahiplik Devri (OWNER only) -->
      @if (permissions.canTransferWorkspaceOwnership()) {
        <section class="card panel">
          <div class="panel-head">
            <span class="head-icon warning"><lucide-icon [img]="transferIcon" [size]="18"></lucide-icon></span>
            <div>
              <h3>Sahiplik Devri (Ownership Transfer)</h3>
              <p>Sahipliği başka bir aktif üyeye devrettiğinizde kendi rolünüz ADMIN olarak güncellenir.</p>
            </div>
          </div>

          <div class="panel-body transfer-row">
            <select class="select" [value]="transferTargetId()" (change)="onTransferTarget($event)">
              <option value="">Hedef üye seçin...</option>
              @for (m of transferCandidates(); track m.user.id) {
                <option [value]="m.user.id">{{ m.user.fullName }} ({{ m.user.email }})</option>
              }
            </select>
            <button
              type="button"
              class="btn btn-secondary"
              [disabled]="!transferTargetId()"
              (click)="transferOwnership()"
            >
              Sahipliği Devret
            </button>
          </div>
        </section>
      }

      <!-- Workspace'ten Ayrıl -->
      <section class="card panel danger-panel">
        <div class="panel-body leave-row">
          <div>
            <h3>Workspace'ten Ayrıl</h3>
            <p>Ayrıldığınızda bu Workspace altındaki tüm proje üyelikleriniz de pasif (REMOVED) olur. Son OWNER ayrılmadan önce sahipliği devretmelidir.</p>
          </div>
          <button type="button" class="btn btn-danger-outline" (click)="leave()">
            <lucide-icon [img]="leaveIcon" [size]="14"></lucide-icon>
            <span>Ayrıl</span>
          </button>
        </div>
      </section>
    </div>
  `,
  styles: `
    .ws-settings-page { display: flex; flex-direction: column; gap: 18px; max-width: 780px; }
    .alert {
      padding: 11px 14px;
      border-radius: var(--radius-md);
      background-color: var(--status-done-bg);
      color: var(--status-done-text);
      font-size: 13px;
      font-weight: 500;
      &.error { background-color: var(--status-danger-bg); color: var(--status-danger-text); }
    }
    .panel { overflow: hidden; }
    .panel-head {
      padding: 18px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      gap: 12px;
      h2, h3 { font-size: 15.5px; }
      p { margin-top: 2px; font-size: 12px; color: var(--text-muted); }
    }
    .head-icon {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-md);
      background-color: var(--color-primary-soft);
      color: var(--color-primary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      &.warning { background-color: var(--status-review-bg); color: var(--status-review-text); }
    }
    .panel-body { padding: 20px; display: flex; flex-direction: column; gap: 16px; }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12.5px; font-weight: 500; color: var(--text-secondary); }
      input { height: 38px; padding: 0 12px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 13.5px; }
    }
    .toggle-row {
      padding: 14px;
      border-radius: var(--radius-md);
      background-color: var(--bg-canvas);
      border: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      cursor: pointer;
      strong { display: block; font-size: 13px; }
      span { font-size: 12px; color: var(--text-muted); }
    }
    .switch-input {
      appearance: none;
      width: 40px;
      height: 22px;
      border-radius: var(--radius-full);
      background-color: var(--border-strong);
      position: relative;
      cursor: pointer;
      flex-shrink: 0;
      &::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 9999px; background: #fff; transition: transform var(--transition-fast); }
      &:checked { background-color: var(--color-primary); &::after { transform: translateX(18px); } }
    }
    .actions { display: flex; justify-content: flex-end; }
    .transfer-row { flex-direction: row; align-items: center; gap: 10px; flex-wrap: wrap; }
    .select { flex: 1; min-width: 240px; height: 36px; padding: 0 10px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 13px; }
    .leave-row { flex-direction: row; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; h3 { font-size: 15px; } p { margin-top: 3px; font-size: 12.5px; color: var(--text-secondary); max-width: 560px; } }
    .btn-danger-outline { background: transparent; color: var(--status-danger-text); border: 1px solid var(--status-danger-text); &:hover { background-color: var(--status-danger-bg); } }
  `,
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
