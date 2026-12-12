import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule, Mail, Plus, Shield, X } from 'lucide-angular';
import { ACCOUNT_STATUS_LABELS, AccountStatus, WORKSPACE_ROLE_LABELS, WorkspaceRole } from '../../core/models';
import { LayoutService } from '../../core/services/layout.service';
import { PermissionService } from '../../core/services/permission.service';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-members',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule],
  template: `
    <div class="members-page">
      <div class="toolbar">
        <div class="role-filters">
          <button
            type="button"
            class="filter-btn"
            [class.active]="roleFilter() === 'ALL'"
            (click)="roleFilter.set('ALL')"
          >
            Tümü ({{ store.workspaceUsers().length }})
          </button>
          @for (r of roles; track r) {
            <button
              type="button"
              class="filter-btn"
              [class.active]="roleFilter() === r"
              (click)="roleFilter.set(r)"
            >
              {{ roleLabels[r] }}
            </button>
          }
        </div>

        @if (permissions.canManageWorkspaceMembers()) {
          <button type="button" class="btn btn-primary" (click)="showModal.set(true)">
            <lucide-icon [img]="plusIcon" [size]="15"></lucide-icon>
            <span>Workspace'e Üye Ekle</span>
          </button>
        }
      </div>

      <div class="card table-card">
        <table class="members-table">
          <thead>
            <tr>
              <th>Kullanıcı</th>
              <th>Unvan</th>
              <th>Workspace Rolü</th>
              <th>Durum</th>
            </tr>
          </thead>
          <tbody>
            @for (item of filteredMembers(); track item.id) {
              <tr>
                <td>
                  <div class="user-cell">
                    <span class="avatar" [style.background-color]="item.user.avatarColor ?? '#4f46e5'">
                      {{ item.user.avatarInitials }}
                    </span>
                    <div>
                      <strong>{{ item.user.fullName }}</strong>
                      <span class="email">
                        <lucide-icon [img]="mailIcon" [size]="12"></lucide-icon>
                        {{ item.user.email }}
                      </span>
                    </div>
                  </div>
                </td>
                <td class="secondary">{{ item.user.title }}</td>
                <td>
                  @if (permissions.canManageWorkspaceMembers() && item.role !== WorkspaceRole.OWNER) {
                    <select
                      class="role-select"
                      [value]="item.role"
                      (change)="onRoleChange(item.user.id, $event)"
                    >
                      <option [value]="WorkspaceRole.ADMIN">{{ roleLabels[WorkspaceRole.ADMIN] }}</option>
                      <option [value]="WorkspaceRole.MEMBER">{{ roleLabels[WorkspaceRole.MEMBER] }}</option>
                    </select>
                  } @else {
                    <span class="role-badge">
                      <lucide-icon [img]="shieldIcon" [size]="12"></lucide-icon>
                      {{ roleLabels[item.role] }}
                    </span>
                  }
                </td>
                <td>
                  <span
                    class="badge"
                    [class.badge-done]="item.user.status === AccountStatus.ACTIVE"
                    [class.badge-review]="item.user.status === AccountStatus.UNVERIFIED"
                    [class.badge-todo]="item.user.status === AccountStatus.SUSPENDED"
                  >
                    {{ accountStatusLabels[item.user.status] }}
                  </span>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="4" class="empty">Kriterlere uygun üye bulunamadı.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      @if (showModal()) {
        <div class="modal-backdrop" (click)="closeModal()">
          <div class="card modal-panel" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Workspace'e Yeni Üye Ekle</h3>
              <button type="button" class="close-btn" (click)="closeModal()">
                <lucide-icon [img]="closeIcon" [size]="18"></lucide-icon>
              </button>
            </div>
            <form class="modal-form" [formGroup]="form" (ngSubmit)="submit()">
              <div class="form-field">
                <label for="m-name">Ad Soyad</label>
                <input id="m-name" type="text" formControlName="fullName" placeholder="Ör: Burak Şahin" />
              </div>
              <div class="form-field">
                <label for="m-email">E-posta</label>
                <input id="m-email" type="email" formControlName="email" placeholder="burak@taskflow.dev" />
              </div>
              <div class="form-field">
                <label for="m-title">Unvan</label>
                <input id="m-title" type="text" formControlName="title" placeholder="Ör: QA Mühendisi" />
              </div>
              <div class="form-field">
                <label for="m-role">Workspace Rolü</label>
                <select id="m-role" formControlName="role">
                  <option [value]="WorkspaceRole.MEMBER">{{ roleLabels[WorkspaceRole.MEMBER] }}</option>
                  <option [value]="WorkspaceRole.ADMIN">{{ roleLabels[WorkspaceRole.ADMIN] }}</option>
                </select>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" (click)="closeModal()">Vazgeç</button>
                <button type="submit" class="btn btn-primary">Üye Ekle</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .members-page { display: flex; flex-direction: column; gap: 18px; }
    .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .role-filters {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      padding: 4px;
      background-color: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
    }
    .filter-btn {
      height: 28px;
      padding: 0 10px;
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-secondary);
      font-size: 12px;
      font-weight: 500;
      &.active { background-color: var(--color-primary-soft); color: var(--color-primary); font-weight: 600; }
    }
    .table-card { overflow-x: auto; }
    .members-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 620px;
      th {
        text-align: left;
        padding: 12px 18px;
        font-size: 11.5px;
        font-weight: 600;
        text-transform: uppercase;
        color: var(--text-muted);
        border-bottom: 1px solid var(--border-default);
        background-color: var(--bg-canvas);
      }
      td { padding: 13px 18px; border-bottom: 1px solid var(--border-subtle); font-size: 13px; }
      tbody tr:last-child td { border-bottom: none; }
    }
    .user-cell {
      display: flex;
      align-items: center;
      gap: 11px;
      strong { display: block; font-size: 13.5px; }
    }
    .avatar {
      width: 32px;
      height: 32px;
      border-radius: var(--radius-full);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .email { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--text-muted); }
    .secondary { color: var(--text-secondary); }
    .role-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: var(--radius-sm);
      background-color: var(--bg-subtle);
      color: var(--text-secondary);
      font-size: 12px;
    }
    .role-select {
      height: 30px;
      padding: 0 8px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-default);
      background-color: var(--bg-surface);
      font-size: 12px;
    }
    .empty { text-align: center; padding: 32px; color: var(--text-muted); }
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background-color: rgba(15, 23, 42, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: var(--z-modal);
    }
    .modal-panel { width: 100%; max-width: 440px; box-shadow: var(--shadow-lg); }
    .modal-header {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .close-btn { border: none; background: transparent; color: var(--text-muted); }
    .modal-form { padding: 18px 20px; display: flex; flex-direction: column; gap: 13px; }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12.5px; font-weight: 500; color: var(--text-secondary); }
      input, select {
        padding: 8px 11px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-default);
        background-color: var(--bg-surface);
        font-size: 13px;
      }
    }
    .modal-footer { display: flex; justify-content: flex-end; gap: 8px; }
  `,
})
export class MembersComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
  private readonly layout = inject(LayoutService);
  private readonly fb = inject(FormBuilder);

  readonly plusIcon = Plus;
  readonly closeIcon = X;
  readonly mailIcon = Mail;
  readonly shieldIcon = Shield;

  readonly WorkspaceRole = WorkspaceRole;
  readonly AccountStatus = AccountStatus;
  readonly roles = Object.values(WorkspaceRole);
  readonly roleLabels = WORKSPACE_ROLE_LABELS;
  readonly accountStatusLabels = ACCOUNT_STATUS_LABELS;

  readonly roleFilter = signal<WorkspaceRole | 'ALL'>('ALL');
  readonly showModal = signal(false);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    title: ['', [Validators.required, Validators.minLength(2)]],
    role: [WorkspaceRole.MEMBER, Validators.required],
  });

  readonly filteredMembers = computed(() => {
    const role = this.roleFilter();
    const q = this.layout.searchQuery().trim().toLowerCase();
    return this.store
      .workspaceUsers()
      .filter((m) => (role === 'ALL' ? true : m.role === role))
      .filter((m) => {
        if (!q) return true;
        return (
          m.user.fullName.toLowerCase().includes(q) ||
          m.user.email.toLowerCase().includes(q) ||
          m.user.title.toLowerCase().includes(q)
        );
      });
  });

  onRoleChange(userId: string, event: Event): void {
    const nextRole = (event.target as HTMLSelectElement).value as WorkspaceRole;
    this.store.updateWorkspaceMemberRole(this.store.activeWorkspaceId(), userId, nextRole);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form.reset({ fullName: '', email: '', title: '', role: WorkspaceRole.MEMBER });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.store.addWorkspaceMember({
      workspaceId: this.store.activeWorkspaceId(),
      ...this.form.getRawValue(),
    });
    this.closeModal();
  }
}
