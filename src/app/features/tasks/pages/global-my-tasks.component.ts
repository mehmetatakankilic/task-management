import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowRight, CheckSquare, GitBranch, LucideAngularModule } from 'lucide-angular';
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, TaskStatus } from '../../../core/models';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-global-my-tasks',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="global-tasks-page">
      <div class="toolbar">
        <div class="filters">
          <select class="select" [value]="wsFilter()" (change)="onWsFilter($event)">
            <option value="ALL">Tüm Workspace'ler</option>
            @for (ws of store.userWorkspaces(); track ws.id) {
              <option [value]="ws.id">{{ ws.name }}</option>
            }
          </select>

          <select class="select" [value]="statusFilter()" (change)="onStatusFilter($event)">
            <option value="ALL">Tüm Durumlar</option>
            @for (st of statuses; track st) {
              <option [value]="st">{{ statusLabels[st] }}</option>
            }
          </select>
        </div>

        <span class="count-pill">{{ filtered().length }} görev</span>
      </div>

      <div class="card list-card">
        @for (task of filtered(); track task.id) {
          @let ws = store.getWorkspaceById(task.workspaceId);
          @let proj = store.getProjectById(task.projectId);
          <a
            class="task-row"
            [routerLink]="['/workspaces', task.workspaceId, 'projects', task.projectId, 'tasks', task.id]"
          >
            <div class="left">
              <div class="meta">
                <span class="ws-tag">{{ ws?.name }}</span>
                <span class="proj-tag" [style.background-color]="proj?.color ?? '#4f46e5'">
                  {{ task.taskKey }}
                </span>
                <span class="badge" [class]="getStatusClass(task.status)">
                  {{ statusLabels[task.status] }}
                </span>
                <span class="priority">{{ priorityLabels[task.priority] }}</span>
              </div>
              <h3>{{ task.title }}</h3>
              @if (task.sourceBranch) {
                <span class="branch">
                  <lucide-icon [img]="branchIcon" [size]="11"></lucide-icon>
                  {{ task.sourceBranch }}
                </span>
              }
            </div>
            <span class="open">
              <span>Aç</span>
              <lucide-icon [img]="arrowIcon" [size]="13"></lucide-icon>
            </span>
          </a>
        } @empty {
          <div class="empty">
            <lucide-icon [img]="checkIcon" [size]="26"></lucide-icon>
            <p>Erişilebilir projelerde atanmış görevin bulunmuyor.</p>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .global-tasks-page { display: flex; flex-direction: column; gap: 16px; }
    .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .filters { display: flex; gap: 8px; flex-wrap: wrap; }
    .select { height: 34px; padding: 0 10px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 12.5px; }
    .count-pill { font-size: 12px; font-weight: 600; color: var(--text-muted); }
    .list-card { overflow: hidden; }
    .task-row {
      padding: 15px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      &:last-child { border-bottom: none; }
      &:hover { background-color: var(--bg-canvas); }
    }
    .left { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
    .ws-tag { font-size: 11px; color: var(--text-muted); }
    .proj-tag { padding: 2px 7px; border-radius: var(--radius-xs); color: #fff; font-size: 10.5px; font-weight: 700; }
    .priority { font-size: 11px; color: var(--text-secondary); }
    h3 { font-size: 14px; font-weight: 600; }
    .branch { display: inline-flex; align-items: center; gap: 4px; width: fit-content; padding: 2px 7px; border-radius: var(--radius-xs); background-color: var(--bg-subtle); font-family: monospace; font-size: 11px; color: var(--text-secondary); }
    .open { display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; font-weight: 600; color: var(--color-primary); flex-shrink: 0; }
    .empty { padding: 40px 20px; display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--text-muted); }
  `,
})
export class GlobalMyTasksComponent {
  readonly store = inject(WorkspaceStoreService);

  readonly branchIcon = GitBranch;
  readonly arrowIcon = ArrowRight;
  readonly checkIcon = CheckSquare;

  readonly statuses = Object.values(TaskStatus);
  readonly statusLabels = TASK_STATUS_LABELS;
  readonly priorityLabels = TASK_PRIORITY_LABELS;

  readonly wsFilter = signal('ALL');
  readonly statusFilter = signal<TaskStatus | 'ALL'>('ALL');

  readonly filtered = computed(() => {
    const ws = this.wsFilter();
    const st = this.statusFilter();
    return this.store
      .allMyAccessibleTasks()
      .filter((t) => (ws === 'ALL' ? true : t.workspaceId === ws))
      .filter((t) => (st === 'ALL' ? true : t.status === st));
  });

  onWsFilter(e: Event): void {
    this.wsFilter.set((e.target as HTMLSelectElement).value);
  }

  onStatusFilter(e: Event): void {
    this.statusFilter.set((e.target as HTMLSelectElement).value as TaskStatus | 'ALL');
  }

  getStatusClass(status: TaskStatus): string {
    switch (status) {
      case TaskStatus.TODO: return 'badge-todo';
      case TaskStatus.IN_PROGRESS: return 'badge-progress';
      case TaskStatus.IN_REVIEW: return 'badge-review';
      case TaskStatus.DONE: return 'badge-done';
    }
  }
}
