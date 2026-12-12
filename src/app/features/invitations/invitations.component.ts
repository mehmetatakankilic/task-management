import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Copy, LucideAngularModule, MailPlus, RefreshCw, XCircle } from 'lucide-angular';
import {
  DELIVERY_STATUS_LABELS,
  INVITATION_STATUS_LABELS,
  InvitationScope,
  InvitationStatus,
  PROJECT_ROLE_LABELS,
  ProjectRole,
  WORKSPACE_ROLE_LABELS,
  WorkspaceRole,
} from '../../core/models';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-invitations',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule],
  template: `
    <div class="invitations-page">
      <section class="card issue-card">
        <div class="head">
          <span class="icon"><lucide-icon [img]="mailIcon" [size]="18"></lucide-icon></span>
          <div>
            <h2>{{ isProjectScope() ? 'Proje Davetleri' : 'Workspace Davetleri' }}</h2>
            <p>
              {{
                isProjectScope()
                  ? store.activeProject()?.name + ' projesi için e-posta daveti gönderin.'
                  : store.activeWorkspace().name + ' çalışma alanına yeni üye davet edin.'
              }}
            </p>
          </div>
        </div>

        <form class="issue-form" [formGroup]="form" (ngSubmit)="sendInvite()">
          <input
            type="email"
            formControlName="email"
            placeholder="davet@ornek.com"
            aria-label="Davet e-postası"
          />

          @if (isProjectScope()) {
            <select formControlName="projectRole" aria-label="Proje rolü">
              @for (r of projectRoles; track r) {
                <option [value]="r">{{ projectRoleLabels[r] }}</option>
              }
            </select>
          } @else {
            <select formControlName="workspaceRole" aria-label="Workspace rolü">
              <option [value]="WorkspaceRole.MEMBER">{{ wsRoleLabels[WorkspaceRole.MEMBER] }}</option>
              <option [value]="WorkspaceRole.ADMIN">{{ wsRoleLabels[WorkspaceRole.ADMIN] }}</option>
            </select>
          }

          <button type="submit" class="btn btn-primary">Davet Gönder</button>
        </form>

        @if (notice()) {
          <div class="notice">{{ notice() }}</div>
        }
      </section>

      <section class="card list-card">
        <div class="list-head">
          <h3>Davet Listesi ({{ filteredInvitations().length }})</h3>
          <div class="tabs">
            <button type="button" class="tab" [class.active]="statusFilter() === 'ALL'" (click)="statusFilter.set('ALL')">
              Tümü
            </button>
            @for (st of statuses; track st) {
              <button type="button" class="tab" [class.active]="statusFilter() === st" (click)="statusFilter.set(st)">
                {{ statusLabels[st] }}
              </button>
            }
          </div>
        </div>

        <table class="inv-table">
          <thead>
            <tr>
              <th>E-posta</th>
              <th>Rol</th>
              <th>Durum</th>
              <th>Teslimat</th>
              <th>Son Geçerlilik</th>
              <th class="right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            @for (inv of filteredInvitations(); track inv.id) {
              <tr>
                <td><strong>{{ inv.email }}</strong></td>
                <td>
                  {{
                    inv.scope === InvitationScope.PROJECT && inv.projectRole
                      ? projectRoleLabels[inv.projectRole]
                      : (inv.workspaceRole ? wsRoleLabels[inv.workspaceRole] : '—')
                  }}
                </td>
                <td>
                  <span
                    class="badge"
                    [class.badge-review]="inv.status === InvitationStatus.PENDING"
                    [class.badge-done]="inv.status === InvitationStatus.ACCEPTED"
                    [class.badge-todo]="inv.status === InvitationStatus.REVOKED || inv.status === InvitationStatus.EXPIRED"
                  >
                    {{ statusLabels[inv.status] }}
                  </span>
                </td>
                <td class="muted">{{ deliveryLabels[inv.deliveryStatus] }}</td>
                <td class="muted">{{ formatDate(inv.expiresAt) }}</td>
                <td class="right actions-cell">
                  @if (inv.status === InvitationStatus.PENDING) {
                    <button type="button" class="btn btn-ghost sm" (click)="copyLink(inv.token)" title="Davet linkini kopyala">
                      <lucide-icon [img]="copyIcon" [size]="13"></lucide-icon>
                      <span>Link</span>
                    </button>
                    <button type="button" class="btn btn-ghost sm" (click)="resend(inv.id)" title="Yeniden gönder">
                      <lucide-icon [img]="resendIcon" [size]="13"></lucide-icon>
                    </button>
                    <button type="button" class="btn btn-ghost sm danger" (click)="revoke(inv.id)" title="İptal et">
                      <lucide-icon [img]="revokeIcon" [size]="13"></lucide-icon>
                    </button>
                  } @else {
                    <span class="muted">—</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="empty">Kayıtlı davet bulunmuyor.</td></tr>
            }
          </tbody>
        </table>
      </section>
    </div>
  `,
  styles: `
    .invitations-page { display: flex; flex-direction: column; gap: 18px; }
    .issue-card { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
    .head { display: flex; align-items: center; gap: 12px; h2 { font-size: 17px; } p { font-size: 12.5px; color: var(--text-muted); } }
    .icon { width: 38px; height: 38px; border-radius: var(--radius-md); background-color: var(--color-primary-soft); color: var(--color-primary); display: inline-flex; align-items: center; justify-content: center; }
    .issue-form {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      input { flex: 1; min-width: 220px; height: 36px; padding: 0 12px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 13px; }
      select { height: 36px; padding: 0 10px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 13px; }
    }
    .notice { padding: 9px 12px; border-radius: var(--radius-md); background-color: var(--status-done-bg); color: var(--status-done-text); font-size: 12.5px; }
    .list-card { overflow-x: auto; }
    .list-head { padding: 15px 20px; border-bottom: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; h3 { font-size: 14.5px; } }
    .tabs { display: flex; gap: 4px; flex-wrap: wrap; }
    .tab {
      height: 26px;
      padding: 0 10px;
      border: 1px solid var(--border-default);
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-secondary);
      font-size: 11.5px;
      &.active { background-color: var(--color-primary-soft); border-color: var(--color-primary-border); color: var(--color-primary); font-weight: 600; }
    }
    .inv-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 680px;
      th { text-align: left; padding: 11px 18px; font-size: 11px; text-transform: uppercase; color: var(--text-muted); background-color: var(--bg-canvas); border-bottom: 1px solid var(--border-default); }
      td { padding: 12px 18px; border-bottom: 1px solid var(--border-subtle); font-size: 13px; }
      .right { text-align: right; }
    }
    .actions-cell { display: flex; justify-content: flex-end; gap: 4px; }
    .btn.sm { height: 28px; padding: 0 8px; font-size: 11.5px; &.danger { color: var(--status-danger-text); } }
    .muted { font-size: 12px; color: var(--text-muted); }
    .empty { text-align: center; padding: 28px; color: var(--text-muted); }
  `,
})
export class InvitationsComponent {
  readonly store = inject(WorkspaceStoreService);
  private readonly fb = inject(FormBuilder);

  readonly mailIcon = MailPlus;
  readonly copyIcon = Copy;
  readonly resendIcon = RefreshCw;
  readonly revokeIcon = XCircle;

  readonly InvitationScope = InvitationScope;
  readonly InvitationStatus = InvitationStatus;
  readonly WorkspaceRole = WorkspaceRole;
  readonly statuses = Object.values(InvitationStatus);
  readonly projectRoles = Object.values(ProjectRole);
  readonly statusLabels = INVITATION_STATUS_LABELS;
  readonly deliveryLabels = DELIVERY_STATUS_LABELS;
  readonly wsRoleLabels = WORKSPACE_ROLE_LABELS;
  readonly projectRoleLabels = PROJECT_ROLE_LABELS;

  readonly isProjectScope = computed(() => Boolean(this.store.activeProjectId()));
  readonly statusFilter = signal<InvitationStatus | 'ALL'>('ALL');
  readonly notice = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    workspaceRole: [WorkspaceRole.MEMBER],
    projectRole: [ProjectRole.DEVELOPER],
  });

  readonly filteredInvitations = computed(() => {
    const list = this.store.getInvitations(
      this.store.activeWorkspaceId(),
      this.store.activeProjectId()
    );
    const f = this.statusFilter();
    return f === 'ALL' ? list : list.filter((i) => i.status === f);
  });

  sendInvite(): void {
    if (this.form.invalid) return;
    const { email, workspaceRole, projectRole } = this.form.getRawValue();
    const isProj = this.isProjectScope();
    const res = this.store.issueInvitation({
      workspaceId: this.store.activeWorkspaceId(),
      projectId: isProj ? this.store.activeProjectId() : null,
      scope: isProj ? InvitationScope.PROJECT : InvitationScope.WORKSPACE,
      email,
      workspaceRole: isProj ? null : workspaceRole,
      projectRole: isProj ? projectRole : null,
    });
    if (res.ok && res.invitation) {
      this.form.controls.email.reset('');
      this.showNotice(`Davet oluşturuldu. Token: ${res.invitation.token}`);
    }
  }

  revoke(id: string): void {
    this.store.revokeInvitation(id);
    this.showNotice('Davet iptal edildi.');
  }

  resend(id: string): void {
    const next = this.store.resendInvitation(id);
    if (next) {
      this.showNotice(`Eski davet iptal edildi, yeni token oluşturuldu: ${next.token}`);
    }
  }

  copyLink(token: string): void {
    const link = `${window.location.origin}/invitations/accept#token=${token}`;
    navigator.clipboard?.writeText(link).catch(() => {});
    this.showNotice(`Davet bağlantısı kopyalandı: /invitations/accept#token=${token}`);
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  private showNotice(msg: string): void {
    this.notice.set(msg);
    setTimeout(() => this.notice.set(null), 5000);
  }
}
