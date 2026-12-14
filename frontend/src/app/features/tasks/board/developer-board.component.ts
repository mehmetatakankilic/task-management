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
import { TaskApiService } from '../../../core/api';
import { ApiSyncService } from '../../../core/services/api-sync.service';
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
  templateUrl: './developer-board.component.html',
  styleUrl: './developer-board.component.scss',
})
export class DeveloperBoardComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly auth = inject(AuthService);
  readonly permissions = inject(PermissionService);
  private readonly taskApi = inject(TaskApiService);
  private readonly apiSync = inject(ApiSyncService);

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
    if (this.auth.apiMode()) {
      this.taskApi.claim(task.workspaceId, task.projectId, task.id, task.version).subscribe({
        next: () => {
          this.apiSync.syncProject(task.workspaceId, task.projectId).subscribe();
          this.showFeedback(`${task.taskKey} üstlenildi ve Devam Ediyor kolonuna taşındı.`, false);
        },
        error: (err) => this.showFeedback(err?.message ?? 'Görev üstlenilemedi.', true),
      });
      return;
    }
    const res = this.store.claimTask(task.id, task.version);
    this.showFeedback(
      res.ok ? `${task.taskKey} üstlenildi ve Devam Ediyor kolonuna taşındı.` : (res.error ?? 'Hata'),
      !res.ok
    );
  }

  start(task: Task): void {
    if (this.auth.apiMode()) {
      this.taskApi.start(task.workspaceId, task.projectId, task.id, task.version).subscribe({
        next: () => {
          this.apiSync.syncProject(task.workspaceId, task.projectId).subscribe();
          this.showFeedback(`${task.taskKey} başlatıldı.`, false);
        },
        error: (err) => this.showFeedback(err?.message ?? 'Görev başlatılamadı.', true),
      });
      return;
    }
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
