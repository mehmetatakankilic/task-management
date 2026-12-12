import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ArrowRight,
  GitBranch,
  Hand,
  LucideAngularModule,
  Play,
  Search,
} from 'lucide-angular';
import {
  ProjectRole,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
  Task,
  TaskPriority,
  TaskStatus,
  TaskType,
} from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

interface BoardColumn {
  status: TaskStatus;
  title: string;
  accentClass: string;
}

@Component({
  selector: 'app-developer-board',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="board-page">
      <div class="board-header">
        <div>
          <nav class="breadcrumb" aria-label="Konum">
            <a [routerLink]="['/workspaces', wsId(), 'projects']">{{ store.activeWorkspace().name }}</a>
            <span>/</span>
            <a [routerLink]="['/workspaces', wsId(), 'projects', projectId(), 'overview']">
              {{ activeProject()?.name ?? 'Proje' }}
            </a>
            <span>/</span>
            <strong>Görev Panosu</strong>
          </nav>
          <div class="title-row">
            @if (activeProject(); as proj) {
              <span class="proj-badge" [style.background-color]="proj.color">{{ proj.code }}</span>
              <h2>{{ proj.name }} — Görev Panosu</h2>
            } @else {
              <h2>Görev Panosu</h2>
            }
          </div>
        </div>

        <span class="role-chip">{{ permissions.activeRoleLabel() }}</span>
      </div>

      <div class="filter-bar">
        <label class="search-input">
          <lucide-icon [img]="searchIcon" [size]="14"></lucide-icon>
          <input
            type="search"
            placeholder="Görev kodu veya başlık ara..."
            [value]="searchQuery()"
            (input)="onSearch($event)"
          />
        </label>

        <select class="filter-select" [value]="assigneeFilter()" (change)="onAssigneeFilter($event)">
          <option value="ALL">Sorumlu: Tümü</option>
          <option value="UNASSIGNED">Atanmamış (Boşta)</option>
          <option value="MINE">Benim Görevlerim</option>
          @for (m of projectDevelopers(); track m.user.id) {
            <option [value]="m.user.id">{{ m.user.fullName }}</option>
          }
        </select>

        <select class="filter-select" [value]="priorityFilter()" (change)="onPriorityFilter($event)">
          <option value="ALL">Öncelik: Tümü</option>
          @for (p of priorities; track p) {
            <option [value]="p">{{ priorityLabels[p] }}</option>
          }
        </select>
      </div>

      @if (feedbackMessage()) {
        <div class="toast-banner" [class.error]="feedbackError()">{{ feedbackMessage() }}</div>
      }

      <section class="kanban-grid">
        @for (col of columns; track col.status) {
          @let colTasks = getColumnTasks(col.status);
          <div class="kanban-column">
            <div class="column-header">
              <div class="col-title">
                <span class="col-dot" [class]="col.accentClass"></span>
                <h3>{{ col.title }}</h3>
              </div>
              <span class="col-count">{{ colTasks.length }}</span>
            </div>

            <div class="column-body">
              @for (task of colTasks; track task.id) {
                @let assignee = store.getUserById(task.assigneeId);
                @let isMine = task.assigneeId === auth.currentUser().id;
                <article class="card task-card" [class.mine]="isMine">
                  <div class="card-top">
                    <div class="code-group">
                      <a
                        class="task-code"
                        [routerLink]="['/workspaces', wsId(), 'projects', projectId(), 'tasks', task.id]"
                      >
                        {{ task.taskKey }}
                      </a>
                      <span class="type-tag">{{ typeLabels[task.taskType] }}</span>
                    </div>
                    <span class="priority-pill" [class]="'priority-' + task.priority.toLowerCase()">
                      {{ priorityLabels[task.priority] }}
                    </span>
                  </div>

                  <a
                    class="task-title"
                    [routerLink]="['/workspaces', wsId(), 'projects', projectId(), 'tasks', task.id]"
                  >
                    {{ task.title }}
                  </a>

                  @if (task.taskType === TaskType.SOFTWARE && task.sourceBranch) {
                    <span class="branch-chip">
                      <lucide-icon [img]="branchIcon" [size]="11"></lucide-icon>
                      {{ task.sourceBranch }}
                    </span>
                  }

                  <div class="card-footer">
                    @if (assignee) {
                      <div class="assignee-chip">
                        <span
                          class="avatar-xs"
                          [style.background-color]="assignee.avatarColor ?? '#4f46e5'"
                        >
                          {{ assignee.avatarInitials }}
                        </span>
                        <span>{{ assignee.fullName }}</span>
                      </div>
                    } @else {
                      <span class="unassigned-text">Atanmadı</span>
                    }

                    @if (task.status === TaskStatus.TODO && !task.assigneeId && permissions.canClaimTask(projectId())) {
                      <button
                        type="button"
                        class="btn btn-primary claim-btn"
                        (click)="claim(task)"
                      >
                        <lucide-icon [img]="handIcon" [size]="13"></lucide-icon>
                        <span>Üstlen</span>
                      </button>
                    } @else if (task.status === TaskStatus.TODO && isMine && permissions.canWorkOnProjectTasks(projectId())) {
                      <button
                        type="button"
                        class="btn btn-primary claim-btn"
                        (click)="start(task)"
                      >
                        <lucide-icon [img]="playIcon" [size]="12"></lucide-icon>
                        <span>Başlat</span>
                      </button>
                    } @else if (isMine && task.status === TaskStatus.IN_PROGRESS) {
                      <a
                        class="detail-btn"
                        [routerLink]="['/workspaces', wsId(), 'projects', projectId(), 'tasks', task.id]"
                      >
                        <span>Teslim / Detay</span>
                        <lucide-icon [img]="arrowIcon" [size]="12"></lucide-icon>
                      </a>
                    } @else {
                      <a
                        class="detail-btn subtle"
                        [routerLink]="['/workspaces', wsId(), 'projects', projectId(), 'tasks', task.id]"
                      >
                        <span>İncele</span>
                      </a>
                    }
                  </div>
                </article>
              } @empty {
                <div class="empty-col">Bu aşamada görev yok</div>
              }
            </div>
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .board-page { display: flex; flex-direction: column; gap: 16px; }
    .board-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .breadcrumb {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--text-muted);
      margin-bottom: 6px;
      a:hover { color: var(--color-primary); }
      strong { color: var(--text-primary); font-weight: 600; }
    }
    .title-row { display: flex; align-items: center; gap: 10px; h2 { font-size: 19px; } }
    .proj-badge { padding: 3px 9px; border-radius: var(--radius-sm); color: #ffffff; font-size: 11.5px; font-weight: 700; }
    .role-chip {
      padding: 4px 10px;
      border-radius: var(--radius-full);
      background-color: var(--color-primary-soft);
      color: var(--color-primary);
      font-size: 12px;
      font-weight: 600;
    }
    .filter-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .search-input {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 34px;
      width: 260px;
      padding: 0 11px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-default);
      background-color: var(--bg-surface);
      color: var(--text-muted);
      input { flex: 1; min-width: 0; border: none; background: transparent; outline: none; font-size: 13px; color: var(--text-primary); }
    }
    .filter-select {
      height: 34px;
      padding: 0 10px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-default);
      background-color: var(--bg-surface);
      font-size: 12.5px;
    }
    .toast-banner {
      padding: 10px 14px;
      border-radius: var(--radius-md);
      background-color: var(--status-done-bg);
      color: var(--status-done-text);
      font-size: 13px;
      font-weight: 500;
      &.error { background-color: var(--status-danger-bg); color: var(--status-danger-text); }
    }
    .kanban-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(240px, 1fr));
      gap: 14px;
      align-items: start;
      overflow-x: auto;
      padding-bottom: 8px;
    }
    .kanban-column {
      background-color: var(--bg-subtle);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-lg);
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-height: 440px;
    }
    .column-header { display: flex; align-items: center; justify-content: space-between; padding: 2px 4px 6px; }
    .col-title { display: flex; align-items: center; gap: 8px; h3 { font-size: 13.5px; font-weight: 600; } }
    .col-dot {
      width: 9px;
      height: 9px;
      border-radius: var(--radius-full);
      &.todo { background-color: #64748b; }
      &.progress { background-color: #2563eb; }
      &.review { background-color: #d97706; }
      &.done { background-color: #059669; }
    }
    .col-count {
      min-width: 22px;
      height: 20px;
      padding: 0 6px;
      border-radius: var(--radius-full);
      background-color: var(--bg-surface);
      border: 1px solid var(--border-default);
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text-secondary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .column-body { display: flex; flex-direction: column; gap: 10px; }
    .task-card {
      padding: 13px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      &.mine { border-left: 3px solid var(--color-primary); }
    }
    .card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .code-group { display: flex; align-items: center; gap: 6px; }
    .task-code { font-size: 11.5px; font-weight: 600; color: var(--text-muted); &:hover { color: var(--color-primary); } }
    .type-tag { font-size: 10px; padding: 1px 5px; border-radius: var(--radius-xs); background-color: var(--bg-subtle); color: var(--text-muted); }
    .task-title { font-size: 13.5px; font-weight: 500; color: var(--text-primary); line-height: 1.4; &:hover { color: var(--color-primary); } }
    .priority-pill {
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: var(--radius-xs);
      &.priority-critical { background-color: var(--status-danger-bg); color: var(--status-danger-text); }
      &.priority-high { background-color: #fff7ed; color: #c2410c; }
      &.priority-medium { background-color: var(--status-progress-bg); color: var(--status-progress-text); }
      &.priority-low { background-color: var(--bg-subtle); color: var(--text-secondary); }
    }
    .branch-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      width: fit-content;
      max-width: 100%;
      padding: 2px 7px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-subtle);
      color: var(--text-secondary);
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .card-footer {
      padding-top: 8px;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .assignee-chip { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-secondary); min-width: 0; }
    .avatar-xs {
      width: 22px;
      height: 22px;
      border-radius: var(--radius-full);
      color: #ffffff;
      font-size: 9.5px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .unassigned-text { font-size: 12px; color: var(--text-muted); font-style: italic; }
    .claim-btn { height: 26px; padding: 0 9px; font-size: 11.5px; }
    .detail-btn { display: inline-flex; align-items: center; gap: 3px; font-size: 11.5px; font-weight: 600; color: var(--color-primary); &.subtle { color: var(--text-muted); font-weight: 500; } }
    .empty-col { padding: 24px 12px; text-align: center; font-size: 12px; color: var(--text-muted); border: 1px dashed var(--border-strong); border-radius: var(--radius-md); }
    @media (max-width: 1180px) { .kanban-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 680px) { .kanban-grid { grid-template-columns: 1fr; } .search-input { width: 100%; } }
  `,
})
export class DeveloperBoardComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly auth = inject(AuthService);
  readonly permissions = inject(PermissionService);

  readonly searchIcon = Search;
  readonly branchIcon = GitBranch;
  readonly handIcon = Hand;
  readonly playIcon = Play;
  readonly arrowIcon = ArrowRight;

  readonly TaskStatus = TaskStatus;
  readonly TaskType = TaskType;
  readonly priorities = Object.values(TaskPriority);
  readonly priorityLabels = TASK_PRIORITY_LABELS;
  readonly statusLabels = TASK_STATUS_LABELS;
  readonly typeLabels = TASK_TYPE_LABELS;

  readonly columns: BoardColumn[] = [
    { status: TaskStatus.TODO, title: 'Yapılacak', accentClass: 'todo' },
    { status: TaskStatus.IN_PROGRESS, title: 'Devam Ediyor', accentClass: 'progress' },
    { status: TaskStatus.IN_REVIEW, title: 'İncelemede', accentClass: 'review' },
    { status: TaskStatus.DONE, title: 'Tamamlandı', accentClass: 'done' },
  ];

  readonly wsId = computed(() => this.store.activeWorkspaceId());
  readonly projectId = computed(() => this.store.activeProjectId() ?? '');
  readonly searchQuery = signal('');
  readonly assigneeFilter = signal('ALL');
  readonly priorityFilter = signal<TaskPriority | 'ALL'>('ALL');
  readonly feedbackMessage = signal<string | null>(null);
  readonly feedbackError = signal(false);

  readonly activeProject = computed(() => this.store.activeProject());

  readonly projectDevelopers = computed(() =>
    this.store
      .getProjectMembers(this.projectId())
      .filter((pm) => pm.role === ProjectRole.DEVELOPER || pm.role === ProjectRole.TECH_LEAD)
  );

  readonly filteredTasks = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const assignee = this.assigneeFilter();
    const priority = this.priorityFilter();
    const currentId = this.auth.currentUser().id;
    const canSeeOthers = this.permissions.canViewOtherTasks(this.projectId());

    return this.store
      .getTasksByProject(this.projectId())
      .filter((t) => (canSeeOthers ? true : !t.assigneeId || t.assigneeId === currentId))
      .filter((t) => {
        if (!q) return true;
        return t.taskKey.toLowerCase().includes(q) || t.title.toLowerCase().includes(q);
      })
      .filter((t) => {
        if (assignee === 'ALL') return true;
        if (assignee === 'UNASSIGNED') return !t.assigneeId;
        if (assignee === 'MINE') return t.assigneeId === currentId;
        return t.assigneeId === assignee;
      })
      .filter((t) => (priority === 'ALL' ? true : t.priority === priority));
  });

  getColumnTasks(status: TaskStatus): Task[] {
    return this.filteredTasks().filter((t) => t.status === status);
  }

  claim(task: Task): void {
    const res = this.store.claimTask(task.id, task.version);
    this.showFeedback(
      res.ok ? `${task.taskKey} üstlenildi ve Devam Ediyor kolonuna taşındı.` : (res.error ?? 'Hata'),
      !res.ok
    );
  }

  start(task: Task): void {
    const res = this.store.startTask(task.id, task.version);
    this.showFeedback(
      res.ok ? `${task.taskKey} başlatıldı.` : (res.error ?? 'Hata'),
      !res.ok
    );
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  onAssigneeFilter(event: Event): void {
    this.assigneeFilter.set((event.target as HTMLSelectElement).value);
  }

  onPriorityFilter(event: Event): void {
    this.priorityFilter.set((event.target as HTMLSelectElement).value as TaskPriority | 'ALL');
  }

  private showFeedback(msg: string, isError: boolean): void {
    this.feedbackMessage.set(msg);
    this.feedbackError.set(isError);
    setTimeout(() => this.feedbackMessage.set(null), 3500);
  }
}
