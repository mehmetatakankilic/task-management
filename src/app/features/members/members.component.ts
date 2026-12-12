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
  templateUrl: './members.component.html',
  styleUrl: './members.component.scss',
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
