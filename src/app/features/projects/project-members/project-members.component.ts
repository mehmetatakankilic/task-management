import { Component, computed, inject, signal } from '@angular/core';
import { Check, LucideAngularModule, Save, Users } from 'lucide-angular';
import { PROJECT_ROLE_LABELS, ProjectRole } from '../../../core/models';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-project-members',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    @if (project(); as proj) {
      <div class="members-manage-page">
        <section class="card summary-banner">
          <div class="banner-left">
            <span class="key-pill" [style.background-color]="proj.color">{{ proj.code }}</span>
            <div>
              <h2>Proje Üyeleri — {{ proj.name }}</h2>
              <p>
                Yalnızca <strong>{{ store.activeWorkspace().name }}</strong> çalışma alanının üyeleri bu projeye eklenebilir.
              </p>
            </div>
          </div>

          @if (permissions.canManageProjectMembers(proj.id)) {
            <div class="save-area">
              @if (savedNotice()) {
                <span class="saved-badge">Kaydedildi</span>
              }
              <button type="button" class="btn btn-primary" (click)="saveChanges()">
                <lucide-icon [img]="saveIcon" [size]="15"></lucide-icon>
                <span>Üyelikleri Kaydet</span>
              </button>
            </div>
          }
        </section>

        <section class="card picker-card">
          <div class="picker-header">
            <div>
              <h3>Workspace Üyelerinden Seç ({{ selectionMap().size }} seçili)</h3>
              <span class="sub">Her kullanıcıya bu proje için ayrı bir rol atayabilirsiniz.</span>
            </div>
          </div>

          <div class="user-grid">
            @for (wm of store.workspaceUsers(); track wm.user.id) {
              @let assignedRole = selectionMap().get(wm.user.id);
              <div
                class="user-card"
                [class.selected]="!!assignedRole"
                (click)="toggleUser(wm.user.id)"
              >
                <div class="user-top">
                  <span class="avatar" [style.background-color]="wm.user.avatarColor ?? '#4f46e5'">
                    {{ wm.user.avatarInitials }}
                  </span>
                  <div class="user-info">
                    <strong>{{ wm.user.fullName }}</strong>
                    <span>{{ wm.user.title }}</span>
                  </div>
                  @if (assignedRole) {
                    <span class="check-dot"><lucide-icon [img]="checkIcon" [size]="12"></lucide-icon></span>
                  }
                </div>

                @if (assignedRole) {
                  <select
                    class="role-select"
                    [value]="assignedRole"
                    [disabled]="!permissions.canManageProjectMembers(proj.id)"
                    (click)="$event.stopPropagation()"
                    (change)="setRole(wm.user.id, $event)"
                  >
                    @for (r of projectRoles; track r) {
                      <option [value]="r">{{ roleLabels[r] }}</option>
                    }
                  </select>
                } @else {
                  <span class="hint">Projeye dahil değil</span>
                }
              </div>
            }
          </div>
        </section>
      </div>
    }
  `,
  styles: `
    .members-manage-page { display: flex; flex-direction: column; gap: 18px; }
    .summary-banner {
      padding: 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .banner-left {
      display: flex;
      align-items: center;
      gap: 14px;
      h2 { font-size: 17px; }
      p { margin-top: 3px; font-size: 12.5px; color: var(--text-secondary); }
    }
    .key-pill {
      min-width: 46px;
      height: 40px;
      padding: 0 10px;
      border-radius: var(--radius-md);
      color: #ffffff;
      font-size: 12.5px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .save-area { display: flex; align-items: center; gap: 10px; }
    .saved-badge {
      padding: 4px 10px;
      border-radius: var(--radius-full);
      background-color: var(--status-done-bg);
      color: var(--status-done-text);
      font-size: 12px;
      font-weight: 600;
    }
    .picker-card { overflow: hidden; }
    .picker-header {
      padding: 18px 20px;
      border-bottom: 1px solid var(--border-subtle);
      h3 { font-size: 14.5px; }
      .sub { font-size: 12px; color: var(--text-muted); }
    }
    .user-grid {
      padding: 20px;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }
    .user-card {
      padding: 14px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-default);
      background-color: var(--bg-canvas);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 10px;
      &.selected { border-color: var(--color-primary); background-color: var(--color-primary-soft); }
    }
    .user-top { display: flex; align-items: center; gap: 10px; }
    .avatar {
      width: 34px;
      height: 34px;
      border-radius: var(--radius-full);
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .user-info { flex: 1; min-width: 0; display: flex; flex-direction: column; strong { font-size: 13px; } span { font-size: 11.5px; color: var(--text-muted); } }
    .check-dot {
      width: 20px;
      height: 20px;
      border-radius: var(--radius-full);
      background-color: var(--color-primary);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .role-select {
      height: 30px;
      padding: 0 8px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-default);
      background-color: var(--bg-surface);
      font-size: 12px;
    }
    .hint { font-size: 11.5px; color: var(--text-muted); }
    @media (max-width: 1024px) { .user-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 640px) { .user-grid { grid-template-columns: 1fr; } }
  `,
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
