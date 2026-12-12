import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ArrowUpRight,
  CheckCircle2,
  FolderKanban,
  GitBranch,
  GitPullRequest,
  ListTodo,
  LucideAngularModule,
} from 'lucide-angular';
import {
  PROJECT_ROLE_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TaskPriority,
  TaskStatus,
} from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { PermissionService } from '../../core/services/permission.service';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly auth = inject(AuthService);
  readonly permissions = inject(PermissionService);

  readonly todoIcon = ListTodo;
  readonly reviewIcon = GitPullRequest;
  readonly doneIcon = CheckCircle2;
  readonly folderIcon = FolderKanban;
  readonly branchIcon = GitBranch;
  readonly arrowIcon = ArrowUpRight;

  readonly statusLabels = TASK_STATUS_LABELS;
  readonly priorityLabels = TASK_PRIORITY_LABELS;
  readonly projectRoleLabels = PROJECT_ROLE_LABELS;

  readonly wsId = computed(() => this.store.activeWorkspaceId());

  readonly stats = computed(() => {
    const tasks = this.store.workspaceTasks();
    return {
      members: this.store.workspaceUsers().length,
      total: tasks.length,
      inProgress: tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length,
      inReview: tasks.filter((t) => t.status === TaskStatus.IN_REVIEW).length,
      done: tasks.filter((t) => t.status === TaskStatus.DONE).length,
    };
  });

  readonly recentActivities = computed(() => this.store.workspaceActivities().slice(0, 5));

  readonly projectSummaries = computed(() =>
    this.store.visibleProjects().map((project) => ({
      project,
      metrics: this.store.getProjectMetrics(project.id),
      myRole: this.store.getProjectRole(project.id),
    }))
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

  getPriorityClass(priority: TaskPriority): string {
    return `priority-${priority.toLowerCase()}`;
  }

  formatDate(iso?: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
  }
}
