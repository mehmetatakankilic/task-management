import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Copy, LucideAngularModule, MailPlus, RefreshCw, XCircle } from 'lucide-angular';
import { InvitationApiService } from '../../core/api';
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
import { ApiSyncService } from '../../core/services/api-sync.service';
import { AuthService } from '../../core/services/auth.service';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-invitations',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule],
  templateUrl: './invitations.component.html',
  styleUrl: './invitations.component.scss',
})
export class InvitationsComponent {
  readonly store = inject(WorkspaceStoreService);
  private readonly auth = inject(AuthService);
  private readonly invitationApi = inject(InvitationApiService);
  private readonly apiSync = inject(ApiSyncService);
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
  readonly submitting = signal(false);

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
    if (this.form.invalid || this.submitting()) return;
    const { email, workspaceRole, projectRole } = this.form.getRawValue();
    const wsId = this.store.activeWorkspaceId();
    const projId = this.store.activeProjectId();
    const isProj = this.isProjectScope() && Boolean(projId);

    if (this.auth.apiMode()) {
      this.submitting.set(true);
      const req$ = isProj
        ? this.invitationApi.inviteToProject(wsId, projId!, email.trim(), projectRole)
        : this.invitationApi.inviteToWorkspace(wsId, email.trim(), workspaceRole);

      req$.subscribe({
        next: () => {
          this.submitting.set(false);
          this.form.controls.email.reset('');
          this.refreshScope(wsId, projId);
          this.showNotice(
            'Davet oluşturuldu ve veritabanına kaydedildi. Token değerini backend terminalindeki [DEV-MAIL] satırından kopyalayabilirsiniz.'
          );
        },
        error: () => this.submitting.set(false),
      });
      return;
    }

    const res = this.store.issueInvitation({
      workspaceId: wsId,
      projectId: isProj ? projId : null,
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
    const wsId = this.store.activeWorkspaceId();
    const projId = this.store.activeProjectId();
    const isProj = this.isProjectScope() && Boolean(projId);

    if (this.auth.apiMode()) {
      const req$ = isProj
        ? this.invitationApi.revokeProjectInvitation(wsId, projId!, id)
        : this.invitationApi.revokeWorkspaceInvitation(wsId, id);
      req$.subscribe({
        next: () => {
          this.refreshScope(wsId, projId);
          this.showNotice('Davet iptal edildi.');
        },
      });
      return;
    }

    this.store.revokeInvitation(id);
    this.showNotice('Davet iptal edildi.');
  }

  resend(id: string): void {
    const wsId = this.store.activeWorkspaceId();
    const projId = this.store.activeProjectId();
    const isProj = this.isProjectScope() && Boolean(projId);

    if (this.auth.apiMode()) {
      const req$ = isProj
        ? this.invitationApi.resendProjectInvitation(wsId, projId!, id)
        : this.invitationApi.resendWorkspaceInvitation(wsId, id);
      req$.subscribe({
        next: () => {
          this.refreshScope(wsId, projId);
          this.showNotice(
            'Eski davet iptal edildi, yeni davet oluşturuldu. Yeni token backend terminalinde ([DEV-MAIL]) yazdırıldı.'
          );
        },
      });
      return;
    }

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

  private refreshScope(wsId: string, projId: string | null): void {
    if (projId) {
      this.apiSync.syncProject(wsId, projId).subscribe();
    } else {
      this.apiSync.syncWorkspace(wsId).subscribe();
    }
  }

  private showNotice(msg: string): void {
    this.notice.set(msg);
    setTimeout(() => this.notice.set(null), 6000);
  }
}
