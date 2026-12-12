import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowRight, CheckSquare, GitBranch, LucideAngularModule } from 'lucide-angular';
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, TaskStatus } from '../../../core/models';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-global-my-tasks',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './global-my-tasks.component.html',
  styleUrl: './global-my-tasks.component.scss',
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
