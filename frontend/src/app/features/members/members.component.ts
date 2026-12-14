import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideAngularModule, Mail, Plus, Shield, X } from 'lucide-angular';
import { InvitationApiService, WorkspaceApiService } from '../../core/api';
import {
  ACCOUNT_STATUS_LABELS,
  AccountStatus,
  MembershipStatus,
  WORKSPACE_ROLE_LABELS,
  WorkspaceRole,
} from '../../core/models';
import { ApiSyncService } from '../../core/services/api-sync.service';
import { AuthService } from '../../core/services/auth.service';
import { LayoutService } from '../../core/services/layout.service';
import { PermissionService } from '../../core/services/permission.service';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-members',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule],
  templateUrl: './members.component.html',
  styleUrl: './members.component.scss',
})
export class MembersComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
  private readonly auth = inject(AuthService);
  private readonly workspaceApi = inject(WorkspaceApiService);
  private readonly invitationApi = inject(InvitationApiService);
  private readonly apiSync = inject(ApiSyncService);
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
    const wsId = this.store.activeWorkspaceId();

    if (this.auth.apiMode()) {
      const wsMember = this.store
        .workspaceMembers()
        .find(
          (m) =>
            m.workspaceId === wsId &&
            m.userId === userId &&
            m.status === MembershipStatus.ACTIVE
        );
      if (!wsMember) return;
      this.workspaceApi.changeMemberRole(wsId, wsMember.id, nextRole).subscribe({
        next: () => this.apiSync.syncWorkspace(wsId).subscribe(),
      });
      return;
    }

    this.store.updateWorkspaceMemberRole(wsId, userId, nextRole);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form.reset({ fullName: '', email: '', title: '', role: WorkspaceRole.MEMBER });
  }

  submit(): void {
    if (this.form.invalid) return;
    const wsId = this.store.activeWorkspaceId();
    const { email, role } = this.form.getRawValue();

    if (this.auth.apiMode()) {
      const inviteRole = role === WorkspaceRole.OWNER ? WorkspaceRole.ADMIN : role;
      this.invitationApi.inviteToWorkspace(wsId, email.trim(), inviteRole).subscribe({
        next: () => {
          this.apiSync.syncWorkspace(wsId).subscribe();
          this.closeModal();
        },
      });
      return;
    }

    this.store.addWorkspaceMember({
      workspaceId: wsId,
      ...this.form.getRawValue(),
    });
    this.closeModal();
  }
}
