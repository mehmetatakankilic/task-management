import { Component, computed, effect, inject, signal } from '@angular/core';
import { Check, LucideAngularModule, Save, Users } from 'lucide-angular';
import { Observable, forkJoin, of } from 'rxjs';
import { ProjectApiService } from '../../../core/api';
import { MembershipStatus, PROJECT_ROLE_LABELS, ProjectRole } from '../../../core/models';
import { ApiSyncService } from '../../../core/services/api-sync.service';
import { AuthService } from '../../../core/services/auth.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-project-members',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './project-members.component.html',
  styleUrl: './project-members.component.scss',
})
export class ProjectMembersComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
  private readonly auth = inject(AuthService);
  private readonly projectApi = inject(ProjectApiService);
  private readonly apiSync = inject(ApiSyncService);

  readonly checkIcon = Check;
  readonly saveIcon = Save;
  readonly usersIcon = Users;
  readonly projectRoles = Object.values(ProjectRole);
  readonly roleLabels = PROJECT_ROLE_LABELS;

  readonly project = computed(() => this.store.activeProject());
  readonly savedNotice = signal(false);
  readonly saving = signal(false);
  readonly selectionMap = signal<Map<string, ProjectRole>>(new Map());

  constructor() {
    effect(() => {
      const pid = this.project()?.id;
      const members = pid ? this.store.getProjectMembers(pid) : [];
      const map = new Map<string, ProjectRole>();
      for (const pm of members) {
        map.set(pm.userId, pm.role);
      }
      this.selectionMap.set(map);
    });
  }

  toggleUser(userId: string): void {
    const pid = this.project()?.id;
    if (!pid || !this.permissions.canManageProjectMembers(pid)) return;
    this.savedNotice.set(false);
    this.selectionMap.update((map) => {
      const next = new Map(map);
      if (next.has(userId)) next.delete(userId);
      else next.set(userId, ProjectRole.DEVELOPER);
      return next;
    });
  }

  setRole(userId: string, event: Event): void {
    const role = (event.target as HTMLSelectElement).value as ProjectRole;
    this.savedNotice.set(false);
    this.selectionMap.update((map) => {
      const next = new Map(map);
      next.set(userId, role);
      return next;
    });
  }

  saveChanges(): void {
    const proj = this.project();
    if (!proj || this.saving()) return;
    const pid = proj.id;
    const wsId = proj.workspaceId;

    if (!this.auth.apiMode()) {
      const entries = Array.from(this.selectionMap().entries()).map(([userId, role]) => ({
        userId,
        role,
      }));
      this.store.setProjectMembers(pid, entries);
      this.savedNotice.set(true);
      return;
    }

    const currentMembers = this.store.getProjectMembers(pid);
    const currentByUser = new Map(currentMembers.map((pm) => [pm.userId, pm]));
    const desired = this.selectionMap();
    const calls: Observable<unknown>[] = [];

    // Additions & role changes
    for (const [userId, role] of desired.entries()) {
      const existing = currentByUser.get(userId);
      if (!existing) {
        const wsMember = this.store
          .workspaceMembers()
          .find(
            (wm) =>
              wm.workspaceId === wsId &&
              wm.userId === userId &&
              wm.status === MembershipStatus.ACTIVE
          );
        if (wsMember) {
          calls.push(this.projectApi.addMember(wsId, pid, wsMember.id, role));
        }
      } else if (existing.role !== role) {
        calls.push(this.projectApi.changeMemberRole(wsId, pid, existing.id, role));
      }
    }

    // Removals
    for (const existing of currentMembers) {
      if (!desired.has(existing.userId)) {
        calls.push(this.projectApi.removeMember(wsId, pid, existing.id));
      }
    }

    if (calls.length === 0) {
      this.savedNotice.set(true);
      return;
    }

    this.saving.set(true);
    forkJoin(calls).subscribe({
      next: () => {
        this.apiSync.syncProject(wsId, pid).subscribe({
          next: () => {
            this.saving.set(false);
            this.savedNotice.set(true);
          },
          error: () => {
            this.saving.set(false);
            this.savedNotice.set(true);
          },
        });
      },
      error: () => this.saving.set(false),
    });
  }
}
