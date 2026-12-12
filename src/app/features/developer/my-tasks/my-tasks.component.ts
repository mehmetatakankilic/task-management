import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowRight, CheckSquare, GitBranch, LucideAngularModule } from 'lucide-angular';
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TaskStatus,
} from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-my-tasks',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="my-tasks-page">
      <div class="toolbar">
        <div class="tabs">
          <button
            type="button"
            class="tab-btn"
            [class.active]="filter() === 'ACTIVE'"
            (click)="filter.set('ACTIVE')"
          >
            Aktif ({{ activeCount() }})
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="filter() === 'IN_REVIEW'"
            (click)="filter.set('IN_REVIEW')"
          >
            İncelemede ({{ reviewCount() }})
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="filter() === 'DONE'"
            (click)="filter.set('DONE')"
          >
            Tamamlananlar ({{ doneCount() }})
          </button>
        </div>

        <a
          class="btn btn-secondary"
          [routerLink]="['/workspaces', wsId(), 'projects', projectId(), 'board']"
        >
          <span>Görev Panosu</span>
        </a>
      </div>

      <div class="card list-card">
        @for (task of filteredTasks(); track task.id) {
          @let proj = store.getProjectById(task.projectId);
          <a
            class="task-row"
            [routerLink]="['/workspaces', wsId(), 'projects', task.projectId, 'tasks', task.id]"
          >
            <div class="task-left">
              <div class="meta-line">
                <span class="code">{{ task.taskKey }}</span>
                <span class="proj-tag" [style.background-color]="proj?.color ?? '#4f46e5'">
                  {{ proj?.code }}
                </span>
                <span class="badge" [class]="getStatusClass(task.status)">
                  {{ statusLabels[task.status] }}
                </span>
                <span class="priority-pill" [class]="'priority-' + task.priority.toLowerCase()">
                  {{ priorityLabels[task.priority] }}
                </span>
              </div>
              <h3>{{ task.title }}</h3>
              @if (task.sourceBranch) {
                <span class="branch-chip">
                  <lucide-icon [img]="branchIcon" [size]="11"></lucide-icon>
                  {{ task.sourceBranch }}
                </span>
              }
            </div>

            <div class="task-right">
              <span class="due">Teslim: {{ formatDate(task.dueDate) }}</span>
              <span class="open-link">
                <span>Detay</span>
                <lucide-icon [img]="arrowIcon" [size]="13"></lucide-icon>
              </span>
            </div>
          </a>
        } @empty {
          <div class="empty">
            <lucide-icon [img]="checkIcon" [size]="26"></lucide-icon>
            <p>Bu kategoride görevin bulunmuyor.</p>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .my-tasks-page { display: flex; flex-direction: column; gap: 16px; }
    .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .tabs {
      display: inline-flex;
      gap: 4px;
      padding: 4px;
      background-color: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
    }
    .tab-btn {
      height: 28px;
      padding: 0 12px;
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-secondary);
      font-size: 12.5px;
      font-weight: 500;
      &.active {
        background-color: var(--color-primary-soft);
        color: var(--color-primary);
        font-weight: 600;
      }
    }

    .list-card { overflow: hidden; }
    .task-row {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      transition: background-color var(--transition-fast);
      &:last-child { border-bottom: none; }
      &:hover { background-color: var(--bg-canvas); }
    }

    .task-left { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .meta-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .code { font-size: 12px; font-weight: 700; color: var(--text-muted); }
    .proj-tag {
      padding: 2px 6px;
      border-radius: var(--radius-xs);
      color: #ffffff;
      font-size: 10.5px;
      font-weight: 700;
    }
    h3 { font-size: 14px; font-weight: 600; color: var(--text-primary); }

    .branch-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      width: fit-content;
      padding: 2px 7px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-subtle);
      color: var(--text-secondary);
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
    }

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

    .task-right { display: flex; align-items: center; gap: 16px; flex-shrink: 0; }
    .due { font-size: 12px; color: var(--text-muted); }
    .open-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--color-primary);
    }

    .empty {
      padding: 40px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      color: var(--text-muted);
    }

    @media (max-width: 640px) {
      .task-row { flex-direction: column; align-items: flex-start; }
    }
  `,
})
export class MyTasksComponent {
  readonly store = inject(WorkspaceStoreService);
  private readonly auth = inject(AuthService);

  readonly branchIcon = GitBranch;
  readonly arrowIcon = ArrowRight;
  readonly checkIcon = CheckSquare;

  readonly statusLabels = TASK_STATUS_LABELS;
  readonly priorityLabels = TASK_PRIORITY_LABELS;
  readonly filter = signal<'ACTIVE' | 'IN_REVIEW' | 'DONE'>('ACTIVE');

  readonly wsId = computed(() => this.store.activeWorkspaceId());
  readonly projectId = computed(() => this.store.activeProjectId() ?? '');

  private readonly allMine = computed(() => {
    const uid = this.auth.currentUser().id;
    const pid = this.store.activeProjectId();
    return this.store
      .workspaceTasks()
      .filter((t) => t.assigneeId === uid && (!pid || t.projectId === pid));
  });

  readonly activeCount = computed(
    () =>
      this.allMine().filter(
        (t) => t.status === TaskStatus.TODO || t.status === TaskStatus.IN_PROGRESS
      ).length
  );

  readonly reviewCount = computed(
    () => this.allMine().filter((t) => t.status === TaskStatus.IN_REVIEW).length
  );

  readonly doneCount = computed(
    () => this.allMine().filter((t) => t.status === TaskStatus.DONE).length
  );

  readonly filteredTasks = computed(() => {
    const f = this.filter();
    return this.allMine().filter((t) => {
      if (f === 'ACTIVE') {
        return t.status === TaskStatus.TODO || t.status === TaskStatus.IN_PROGRESS;
      }
      if (f === 'IN_REVIEW') return t.status === TaskStatus.IN_REVIEW;
      return t.status === TaskStatus.DONE;
    });
  });

  getStatusClass(status: TaskStatus): string {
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

  formatDate(iso?: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
  }
}
