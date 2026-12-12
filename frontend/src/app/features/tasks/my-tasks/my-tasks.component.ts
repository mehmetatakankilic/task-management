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
  templateUrl: './my-tasks.component.html',
  styleUrl: './my-tasks.component.scss',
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
