import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  Calendar,
  ExternalLink,
  GitBranch,
  LayoutGrid,
  LucideAngularModule,
  Sliders,
  Users,
} from 'lucide-angular';
import { PROJECT_ROLE_LABELS, TASK_STATUS_LABELS, TaskStatus } from '../../../core/models';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    @if (project(); as proj) {
      <div class="detail-page">
        <div class="top-nav">
          <div>
            <span class="crumb">{{ store.activeWorkspace().name }} / {{ proj.name }}</span>
            <h2>Proje Özeti</h2>
          </div>

          <div class="nav-actions">
            @if (permissions.canManageProjectSettings(proj.id)) {
              <a
                class="btn btn-secondary"
                [routerLink]="['/workspaces', wsId(), 'projects', proj.id, 'settings']"
              >
                <lucide-icon [img]="slidersIcon" [size]="15"></lucide-icon>
                <span>Proje Ayarları</span>
              </a>
            }
            <a
              class="btn btn-primary"
              [routerLink]="['/workspaces', wsId(), 'projects', proj.id, 'board']"
            >
              <lucide-icon [img]="boardIcon" [size]="15"></lucide-icon>
              <span>Görev Panosu</span>
            </a>
          </div>
        </div>

        <section class="card header-card">
          <div class="header-main">
            <span class="key-badge" [style.background-color]="proj.color">{{ proj.code }}</span>
            <div class="header-text">
              <h3>{{ proj.name }}</h3>
              <p>{{ proj.description }}</p>
              <div class="meta-pills">
                @if (proj.defaultTargetBranch) {
                  <span class="meta-pill">
                    <lucide-icon [img]="branchIcon" [size]="12"></lucide-icon>
                    Hedef Branch: {{ proj.defaultTargetBranch }}
                  </span>
                }
                @if (proj.startDate || proj.endDate) {
                  <span class="meta-pill">
                    <lucide-icon [img]="calendarIcon" [size]="12"></lucide-icon>
                    {{ proj.startDate ?? '—' }} → {{ proj.endDate ?? '—' }}
                  </span>
                }
                @if (proj.repositoryUrl) {
                  <a class="meta-pill link" [href]="proj.repositoryUrl" target="_blank" rel="noopener">
                    <lucide-icon [img]="linkIcon" [size]="12"></lucide-icon>
                    Repository
                  </a>
                }
              </div>
            </div>
          </div>

          <div class="kpi-strip">
            <div class="kpi-item">
              <span>Üyeler</span>
              <strong>{{ metrics().members }}</strong>
            </div>
            <div class="kpi-item">
              <span>Yapılacak</span>
              <strong>{{ metrics().todo }}</strong>
            </div>
            <div class="kpi-item">
              <span>Devam Ediyor</span>
              <strong>{{ metrics().inProgress }}</strong>
            </div>
            <div class="kpi-item">
              <span>İncelemede</span>
              <strong>{{ metrics().inReview }}</strong>
            </div>
            <div class="kpi-item">
              <span>Tamamlandı</span>
              <strong>{{ metrics().done }}</strong>
            </div>
          </div>
        </section>

        <div class="bottom-grid">
          <section class="card tasks-card">
            <div class="panel-header">
              <h3>Son Görevler ({{ tasks().length }})</h3>
              <a
                class="link-action"
                [routerLink]="['/workspaces', wsId(), 'projects', proj.id, 'tasks']"
              >
                Tüm Görevler →
              </a>
            </div>
            <div class="task-list">
              @for (task of tasks(); track task.id) {
                <a
                  class="task-row"
                  [routerLink]="['/workspaces', wsId(), 'projects', proj.id, 'tasks', task.id]"
                >
                  <span class="task-code">{{ task.taskKey }}</span>
                  <span class="task-title">{{ task.title }}</span>
                  <span class="assignee">{{ store.getUserById(task.assigneeId)?.fullName ?? 'Atanmadı' }}</span>
                  <span class="badge" [class]="getStatusBadgeClass(task.status)">
                    {{ statusLabels[task.status] }}
                  </span>
                </a>
              } @empty {
                <div class="empty">Bu projede henüz görev yok.</div>
              }
            </div>
          </section>

          <section class="card members-card">
            <div class="panel-header">
              <h3>Proje Üyeleri ({{ members().length }})</h3>
              @if (permissions.canManageProjectMembers(proj.id)) {
                <a
                  class="link-action"
                  [routerLink]="['/workspaces', wsId(), 'projects', proj.id, 'members']"
                >
                  Üyeleri Yönet →
                </a>
              }
            </div>
            <div class="member-list">
              @for (m of members(); track m.id) {
                <div class="member-row">
                  <span class="avatar" [style.background-color]="m.user.avatarColor ?? '#4f46e5'">
                    {{ m.user.avatarInitials }}
                  </span>
                  <div class="member-info">
                    <strong>{{ m.user.fullName }}</strong>
                    <span>{{ m.user.title }}</span>
                  </div>
                  <span class="role-pill">{{ projectRoleLabels[m.role] }}</span>
                </div>
              }
            </div>
          </section>
        </div>
      </div>
    }
  `,
  styles: `
    .detail-page { display: flex; flex-direction: column; gap: 18px; }
    .top-nav { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .crumb { font-size: 12px; color: var(--text-muted); }
    h2 { font-size: 20px; margin-top: 2px; }
    .nav-actions { display: flex; gap: 8px; flex-wrap: wrap; }

    .header-card { padding: 22px; display: flex; flex-direction: column; gap: 18px; }
    .header-main { display: flex; align-items: flex-start; gap: 14px; }
    .header-text {
      flex: 1;
      h3 { font-size: 17px; }
      p { margin-top: 4px; font-size: 13.5px; color: var(--text-secondary); }
    }
    .key-badge {
      min-width: 48px;
      height: 42px;
      padding: 0 10px;
      border-radius: var(--radius-md);
      color: #ffffff;
      font-size: 13px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .meta-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .meta-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 3px 9px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-subtle);
      color: var(--text-secondary);
      font-size: 12px;
      &.link { color: var(--color-primary); font-weight: 500; }
    }

    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 10px;
      padding-top: 14px;
      border-top: 1px solid var(--border-subtle);
    }
    .kpi-item {
      padding: 10px 12px;
      border-radius: var(--radius-md);
      background-color: var(--bg-canvas);
      display: flex;
      flex-direction: column;
      gap: 2px;
      span { font-size: 11.5px; color: var(--text-muted); }
      strong { font-size: 20px; font-weight: 700; }
    }

    .bottom-grid { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 18px; align-items: start; }
    .panel-header {
      padding: 15px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      h3 { font-size: 14.5px; }
    }
    .link-action { font-size: 12.5px; font-weight: 500; color: var(--color-primary); }
    .task-row, .member-row {
      padding: 12px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      gap: 12px;
      &:last-child { border-bottom: none; }
    }
    .task-row:hover { background-color: var(--bg-canvas); }
    .task-code { min-width: 68px; font-size: 12px; font-weight: 600; color: var(--text-muted); }
    .task-title { flex: 1; min-width: 0; font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .assignee { font-size: 12px; color: var(--text-secondary); }
    .avatar {
      width: 30px;
      height: 30px;
      border-radius: var(--radius-full);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .member-info { flex: 1; min-width: 0; display: flex; flex-direction: column; strong { font-size: 13px; } span { font-size: 11.5px; color: var(--text-muted); } }
    .role-pill { padding: 2px 8px; border-radius: var(--radius-xs); background-color: var(--bg-subtle); font-size: 11px; font-weight: 600; color: var(--text-secondary); }
    .empty { padding: 30px; text-align: center; color: var(--text-muted); }

    @media (max-width: 1024px) {
      .kpi-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .bottom-grid { grid-template-columns: 1fr; }
    }
  `,
})
export class ProjectDetailComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);

  readonly boardIcon = LayoutGrid;
  readonly slidersIcon = Sliders;
  readonly usersIcon = Users;
  readonly branchIcon = GitBranch;
  readonly calendarIcon = Calendar;
  readonly linkIcon = ExternalLink;

  readonly statusLabels = TASK_STATUS_LABELS;
  readonly projectRoleLabels = PROJECT_ROLE_LABELS;

  readonly wsId = computed(() => this.store.activeWorkspaceId());
  readonly project = computed(() => this.store.activeProject());
  readonly members = computed(() =>
    this.project() ? this.store.getProjectMembers(this.project()!.id) : []
  );
  readonly tasks = computed(() =>
    this.project() ? this.store.getTasksByProject(this.project()!.id) : []
  );
  readonly metrics = computed(() =>
    this.project()
      ? this.store.getProjectMetrics(this.project()!.id)
      : { members: 0, developers: 0, total: 0, todo: 0, available: 0, inProgress: 0, inReview: 0, done: 0, myTasks: 0, percent: 0 }
  );

  getStatusBadgeClass(status: TaskStatus): string {
    switch (status) {
      case TaskStatus.TODO:
        return 'badge-todo';
      case TaskStatus.IN_PROGRESS:
        return 'badge-progress';
      case TaskStatus.IN_REVIEW:
        return 'badge-review';
      case TaskStatus.DONE:
        return 'badge-done';
    }
  }
}
