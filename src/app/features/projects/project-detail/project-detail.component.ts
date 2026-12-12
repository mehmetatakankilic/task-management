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
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.scss',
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
