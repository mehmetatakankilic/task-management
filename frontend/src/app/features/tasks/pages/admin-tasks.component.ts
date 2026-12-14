import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ArrowLeft, GitBranch, LucideAngularModule, Plus, X } from 'lucide-angular';
import {
  ProjectRole,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
  TaskPriority,
  TaskStatus,
  TaskType,
} from '../../../core/models';
import { TaskApiService } from '../../../core/api';
import { ApiSyncService } from '../../../core/services/api-sync.service';
import { AuthService } from '../../../core/services/auth.service';
import { LayoutService } from '../../../core/services/layout.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-admin-tasks',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './admin-tasks.component.html',
  styleUrl: './admin-tasks.component.scss',
})
export class AdminTasksComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
  private readonly auth = inject(AuthService);
  private readonly taskApi = inject(TaskApiService);
  private readonly apiSync = inject(ApiSyncService);
  private readonly layout = inject(LayoutService);
  private readonly fb = inject(FormBuilder);

  readonly backIcon = ArrowLeft;
  readonly plusIcon = Plus;
  readonly closeIcon = X;
  readonly branchIcon = GitBranch;

  readonly TaskStatus = TaskStatus;
  readonly statuses = Object.values(TaskStatus);
  readonly priorities = Object.values(TaskPriority);
  readonly taskTypes = Object.values(TaskType);
  readonly statusLabels = TASK_STATUS_LABELS;
  readonly priorityLabels = TASK_PRIORITY_LABELS;
  readonly typeLabels = TASK_TYPE_LABELS;

  readonly wsId = computed(() => this.store.activeWorkspaceId());
  readonly scopedProject = computed(() => this.store.activeProject());

  readonly statusFilter = signal<TaskStatus | 'ALL'>('ALL');
  readonly selectedProjectFilter = signal<string>('ALL');
  readonly showModal = signal(false);

  readonly form = this.fb.nonNullable.group({
    projectId: [
      this.store.activeProjectId() ?? this.store.contentAccessibleProjects()[0]?.id ?? 'proj-1',
      Validators.required,
    ],
    title: ['', [Validators.required, Validators.minLength(4)]],
    description: ['', [Validators.required, Validators.minLength(6)]],
    taskType: [TaskType.SOFTWARE, Validators.required],
    priority: [TaskPriority.MEDIUM, Validators.required],
    assigneeId: [''],
    reviewerId: [''],
    dueDate: ['2026-12-20'],
  });

  readonly baseTasks = computed(() => {
    const activePid = this.store.activeProjectId();
    if (activePid) {
      return this.store.getTasksByProject(activePid);
    }
    const visibleIds = new Set(this.store.visibleProjects().map((p) => p.id));
    const projFilter = this.selectedProjectFilter();
    return this.store.tasks().filter((t) => {
      if (!visibleIds.has(t.projectId)) return false;
      return projFilter === 'ALL' ? true : t.projectId === projFilter;
    });
  });

  readonly filteredTasks = computed(() => {
    const st = this.statusFilter();
    const q = this.layout.searchQuery().trim().toLowerCase();
    return this.baseTasks()
      .filter((t) => (st === 'ALL' ? true : t.status === st))
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.taskKey.toLowerCase().includes(q) ||
          (t.sourceBranch?.toLowerCase().includes(q) ?? false)
        );
      });
  });

  readonly modalProjectDevelopers = computed(() =>
    this.getProjectDevelopers(this.form.controls.projectId.value)
  );

  readonly modalProjectMentors = computed(() =>
    this.store
      .getProjectMembers(this.form.controls.projectId.value)
      .filter(
        (pm) =>
          pm.role === ProjectRole.TECH_LEAD ||
          pm.role === ProjectRole.PROJECT_MANAGER ||
          pm.role === ProjectRole.PROJECT_ADMIN
      )
  );

  getProjectDevelopers(projectId: string) {
    return this.store
      .getProjectMembers(projectId)
      .filter((pm) => pm.role === ProjectRole.DEVELOPER || pm.role === ProjectRole.TECH_LEAD);
  }

  onProjectFilterChange(event: Event): void {
    this.selectedProjectFilter.set((event.target as HTMLSelectElement).value);
  }

  onAssignChange(taskId: string, event: Event): void {
    const value = (event.target as HTMLSelectElement).value || null;
    const task = this.store.getTaskById(taskId);
    if (this.auth.apiMode() && task) {
      const pm = value
        ? this.store.getProjectMembers(task.projectId).find((m) => m.userId === value || m.id === value)
        : null;
      this.taskApi
        .assign(task.workspaceId, task.projectId, task.id, task.version, pm?.id ?? null)
        .subscribe({
          next: () => this.apiSync.syncProject(task.workspaceId, task.projectId).subscribe(),
        });
      return;
    }
    this.store.assignTask(taskId, value);
  }

  openModal(): void {
    this.form.controls.projectId.setValue(
      this.store.activeProjectId() ?? this.store.visibleProjects()[0]?.id ?? ''
    );
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form.reset({
      projectId: this.store.activeProjectId() ?? this.store.contentAccessibleProjects()[0]?.id ?? '',
      title: '',
      description: '',
      taskType: TaskType.SOFTWARE,
      priority: TaskPriority.MEDIUM,
      assigneeId: '',
      reviewerId: '',
      dueDate: '2026-12-20',
    });
  }

  submitTask(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    if (this.auth.apiMode()) {
      const wsId = this.store.activeWorkspaceId();
      const projId = raw.projectId || this.store.activeProjectId() || '';
      if (!wsId || !projId) return;
      this.taskApi
        .create(wsId, projId, {
          title: raw.title.trim(),
          description: raw.description.trim(),
          taskType: raw.taskType,
          priority: raw.priority,
          dueDate: raw.dueDate || null,
        })
        .subscribe({
          next: () => {
            this.apiSync.syncProject(wsId, projId).subscribe();
            this.closeModal();
          },
        });
      return;
    }
    this.store.addTask(raw);
    this.closeModal();
  }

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
