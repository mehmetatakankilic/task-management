import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CheckCircle2, LucideAngularModule, Save, User } from 'lucide-angular';
import { ACCOUNT_STATUS_LABELS, WORKSPACE_ROLE_LABELS } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="profile-page">
      <section class="card profile-card">
        <div class="head">
          <span class="avatar-lg" [style.background-color]="user().avatarColor ?? '#4f46e5'">
            {{ user().avatarInitials }}
          </span>
          <div>
            <h2>{{ user().fullName }}</h2>
            <p>{{ user().email }} · {{ statusLabels[user().status] }}</p>
          </div>
          @if (saved()) {
            <span class="saved-pill">
              <lucide-icon [img]="checkIcon" [size]="13"></lucide-icon>
              Kaydedildi
            </span>
          }
        </div>

        <form class="profile-form" [formGroup]="form" (ngSubmit)="save()">
          <div class="form-field">
            <label for="p-name">Ad Soyad</label>
            <input id="p-name" type="text" formControlName="fullName" />
          </div>

          <div class="form-field">
            <label>E-posta Adresi (Salt Okunur)</label>
            <input type="email" [value]="user().email" disabled />
          </div>

          <div class="actions">
            <button type="submit" class="btn btn-primary">
              <lucide-icon [img]="saveIcon" [size]="14"></lucide-icon>
              <span>Profili Güncelle</span>
            </button>
          </div>
        </form>
      </section>

      <section class="card ws-card">
        <div class="ws-head">
          <h3>Aktif Workspace Üyeliklerim ({{ memberships().length }})</h3>
          <a class="btn btn-secondary sm" routerLink="/workspaces/create">+ Yeni Workspace</a>
        </div>

        @for (item of memberships(); track item.workspace.id) {
          <div class="ws-row">
            <span class="dot" [style.background-color]="item.workspace.color"></span>
            <div class="ws-info">
              <strong>{{ item.workspace.name }}</strong>
              <span>{{ item.role ? wsRoleLabels[item.role] : 'Üye' }}</span>
            </div>
            <a class="btn btn-ghost sm" [routerLink]="['/workspaces', item.workspace.id, 'dashboard']">
              Aç →
            </a>
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .profile-page { display: flex; flex-direction: column; gap: 18px; max-width: 720px; }
    .profile-card { padding: 22px; display: flex; flex-direction: column; gap: 18px; }
    .head { display: flex; align-items: center; gap: 14px; h2 { font-size: 18px; } p { font-size: 12.5px; color: var(--text-muted); } }
    .avatar-lg { width: 48px; height: 48px; border-radius: var(--radius-full); color: #fff; font-size: 16px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .saved-pill { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: var(--radius-full); background-color: var(--status-done-bg); color: var(--status-done-text); font-size: 12px; font-weight: 600; }
    .profile-form { display: flex; flex-direction: column; gap: 14px; }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12.5px; font-weight: 500; color: var(--text-secondary); }
      input { height: 38px; padding: 0 12px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 13.5px; &:disabled { opacity: 0.65; background-color: var(--bg-canvas); } }
    }
    .actions { display: flex; justify-content: flex-end; }
    .ws-card { overflow: hidden; }
    .ws-head { padding: 15px 20px; border-bottom: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: space-between; h3 { font-size: 14.5px; } }
    .ws-row { padding: 13px 20px; border-bottom: 1px solid var(--border-subtle); display: flex; align-items: center; gap: 12px; &:last-child { border-bottom: none; } }
    .dot { width: 9px; height: 9px; border-radius: var(--radius-full); }
    .ws-info { flex: 1; display: flex; flex-direction: column; strong { font-size: 13.5px; } span { font-size: 12px; color: var(--text-muted); } }
    .btn.sm { height: 28px; font-size: 12px; }
  `,
})
export class ProfileComponent {
  readonly auth = inject(AuthService);
  readonly store = inject(WorkspaceStoreService);
  private readonly fb = inject(FormBuilder);

  readonly userIcon = User;
  readonly saveIcon = Save;
  readonly checkIcon = CheckCircle2;

  readonly statusLabels = ACCOUNT_STATUS_LABELS;
  readonly wsRoleLabels = WORKSPACE_ROLE_LABELS;
  readonly user = this.auth.currentUser;
  readonly saved = signal(false);

  readonly memberships = computed(() =>
    this.store.userWorkspaces().map((workspace) => ({
      workspace,
      role: this.store.getWorkspaceRole(workspace.id),
    }))
  );

  readonly form = this.fb.nonNullable.group({
    fullName: [this.user().fullName, [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
  });

  save(): void {
    if (this.form.invalid) return;
    this.store.updateProfile(this.form.controls.fullName.value);
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2500);
  }
}
