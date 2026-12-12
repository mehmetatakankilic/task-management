import { Component, computed, inject, signal } from '@angular/core';
import { Check, LucideAngularModule, Save, Users } from 'lucide-angular';
import { PROJECT_ROLE_LABELS, ProjectRole } from '../../../core/models';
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

  readonly checkIcon = Check;
  readonly saveIcon = Save;
  readonly usersIcon = Users;
  readonly projectRoles = Object.values(ProjectRole);
  readonly roleLabels = PROJECT_ROLE_LABELS;

  readonly project = computed(() => this.store.activeProject());
  readonly savedNotice = signal(false);
  readonly selectionMap = signal<Map<string, ProjectRole>>(this.loadInitial());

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
    const pid = this.project()?.id;
    if (!pid) return;
    const entries = Array.from(this.selectionMap().entries()).map(([userId, role]) => ({
      userId,
      role,
    }));
    this.store.setProjectMembers(pid, entries);
    this.savedNotice.set(true);
  }

  private loadInitial(): Map<string, ProjectRole> {
    const pid = this.store.activeProjectId();
    const map = new Map<string, ProjectRole>();
    if (!pid) return map;
    for (const pm of this.store.getProjectMembers(pid)) {
      map.set(pm.userId, pm.role);
    }
    return map;
  }
}
