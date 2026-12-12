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
import { LayoutService } from '../../../core/services/layout.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-admin-tasks',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="tasks-page">
      @if (scopedProject(); as proj) {
        <div class="scoped-bar">
          <a
            class="back-link"
            [routerLink]="['/workspaces', wsId(), 'projects', proj.id, 'overview']"
          >
            <lucide-icon [img]="backIcon" [size]="15"></lucide-icon>
            <span>{{ proj.name }} Özetine Dön</span>
          </a>
        </div>
      }

      <div class="toolbar">
        <div class="filter-group">
          <div class="tabs">
            <button
              type="button"
              class="tab-btn"
              [class.active]="statusFilter() === 'ALL'"
              (click)="statusFilter.set('ALL')"
            >
              Tümü ({{ baseTasks().length }})
            </button>
            @for (st of statuses; track st) {
              <button
                type="button"
                class="tab-btn"
                [class.active]="statusFilter() === st"
                (click)="statusFilter.set(st)"
              >
                {{ statusLabels[st] }}
              </button>
            }
          </div>

          @if (!scopedProject()) {
            <select
              class="project-select"
              [value]="selectedProjectFilter()"
              (change)="onProjectFilterChange($event)"
            >
              <option value="ALL">Tüm Projeler</option>
              @for (p of store.contentAccessibleProjects(); track p.id) {
                <option [value]="p.id">{{ p.code }} — {{ p.name }}</option>
              }
            </select>
          }
        </div>

        @if (permissions.canCreateTask(scopedProject()?.id)) {
          <button type="button" class="btn btn-primary" (click)="openModal()">
            <lucide-icon [img]="plusIcon" [size]="15"></lucide-icon>
            <span>Yeni Görev</span>
          </button>
        }
      </div>

      <div class="card table-card">
        <table class="tasks-table">
          <thead>
            <tr>
              <th>Kod</th>
              <th>Görev Başlığı</th>
              <th>Proje</th>
              <th>Öncelik</th>
              <th>Durum</th>
              <th>Atanan Geliştirici</th>
              <th>Teslim</th>
            </tr>
          </thead>
          <tbody>
            @for (task of filteredTasks(); track task.id) {
              @let proj = store.getProjectById(task.projectId);
              <tr>
                <td class="code-cell">
                  <a [routerLink]="['/workspaces', wsId(), 'projects', task.projectId, 'tasks', task.id]">
                    {{ task.taskKey }}
                  </a>
                </td>
                <td>
                  <div class="title-cell">
                    <a
                      class="task-link"
                      [routerLink]="['/workspaces', wsId(), 'projects', task.projectId, 'tasks', task.id]"
                    >
                      {{ task.title }}
                    </a>
                    @if (task.sourceBranch) {
                      <span class="branch-chip">
                        <lucide-icon [img]="branchIcon" [size]="11"></lucide-icon>
                        {{ task.sourceBranch }}
                      </span>
                    }
                  </div>
                </td>
                <td>
                  <span class="proj-chip">
                    <span class="dot" [style.background-color]="proj?.color ?? '#4f46e5'"></span>
                    {{ proj?.code ?? '—' }}
                  </span>
                </td>
                <td>
                  <span class="priority-pill" [class]="'priority-' + task.priority.toLowerCase()">
                    {{ priorityLabels[task.priority] }}
                  </span>
                </td>
                <td>
                  <span class="badge" [class]="getStatusClass(task.status)">
                    {{ statusLabels[task.status] }}
                  </span>
                </td>
                <td>
                  <select
                    class="assignee-select"
                    [value]="task.assigneeId ?? ''"
                    (change)="onAssignChange(task.id, $event)"
                    [disabled]="!permissions.canAssignTask(task.projectId) || task.status !== TaskStatus.TODO"
                  >
                    <option value="">Atanmadı (Boşta)</option>
                    @for (m of getProjectDevelopers(task.projectId); track m.user.id) {
                      <option [value]="m.user.id">{{ m.user.fullName }}</option>
                    }
                  </select>
                </td>
                <td class="date-cell">{{ formatDate(task.dueDate) }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="empty">Bu filtreye uygun görev bulunamadı.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Yeni Görev Modal -->
      @if (showModal()) {
        <div class="modal-backdrop" (click)="closeModal()">
          <div class="card modal-panel" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <div>
                <h3>Yeni Görev Oluştur</h3>
                <p>Görevi bir geliştiriciye atayabilir veya üstlenilmesi için boşta bırakabilirsiniz.</p>
              </div>
              <button type="button" class="close-btn" (click)="closeModal()">
                <lucide-icon [img]="closeIcon" [size]="18"></lucide-icon>
              </button>
            </div>

            <form class="modal-form" [formGroup]="form" (ngSubmit)="submitTask()">
              @if (!scopedProject()) {
                <div class="form-field">
                  <label for="t-proj">Proje *</label>
                  <select id="t-proj" formControlName="projectId">
                    @for (p of store.contentAccessibleProjects(); track p.id) {
                      <option [value]="p.id">{{ p.code }} — {{ p.name }}</option>
                    }
                  </select>
                </div>
              }

              <div class="form-field">
                <label for="t-title">Görev Başlığı *</label>
                <input
                  id="t-title"
                  type="text"
                  formControlName="title"
                  placeholder="Ör: Çoklu dil desteği altyapısının kurulması"
                />
              </div>

              <div class="form-field">
                <label for="t-desc">Açıklama *</label>
                <textarea
                  id="t-desc"
                  rows="3"
                  formControlName="description"
                  placeholder="Kabul kriterleri ve teknik detaylar..."
                ></textarea>
              </div>

              <div class="form-row">
                <div class="form-field flex-1">
                  <label for="t-type">Görev Tipi</label>
                  <select id="t-type" formControlName="taskType">
                    @for (tt of taskTypes; track tt) {
                      <option [value]="tt">{{ typeLabels[tt] }}</option>
                    }
                  </select>
                </div>

                <div class="form-field flex-1">
                  <label for="t-priority">Öncelik</label>
                  <select id="t-priority" formControlName="priority">
                    @for (p of priorities; track p) {
                      <option [value]="p">{{ priorityLabels[p] }}</option>
                    }
                  </select>
                </div>

                <div class="form-field flex-1">
                  <label for="t-due">Hedef Tarih</label>
                  <input id="t-due" type="date" formControlName="dueDate" />
                </div>
              </div>

              <div class="form-row">
                <div class="form-field flex-1">
                  <label for="t-assignee">Atanan Geliştirici (Opsiyonel)</label>
                  <select id="t-assignee" formControlName="assigneeId">
                    <option value="">Atanmadı (Geliştirici üstlensin)</option>
                    @for (m of modalProjectDevelopers(); track m.user.id) {
                      <option [value]="m.user.id">{{ m.user.fullName }}</option>
                    }
                  </select>
                </div>

                <div class="form-field flex-1">
                  <label for="t-reviewer">İnceleyici / Mentor</label>
                  <select id="t-reviewer" formControlName="reviewerId">
                    <option value="">Seçilmedi</option>
                    @for (m of modalProjectMentors(); track m.user.id) {
                      <option [value]="m.user.id">{{ m.user.fullName }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" (click)="closeModal()">Vazgeç</button>
                <button type="submit" class="btn btn-primary">Görevi Oluştur</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .tasks-page { display: flex; flex-direction: column; gap: 16px; }
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 500;
      color: var(--text-secondary);
      &:hover { color: var(--text-primary); }
    }

    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .filter-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .tabs {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 4px;
      padding: 4px;
      background-color: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
    }

    .tab-btn {
      height: 28px;
      padding: 0 10px;
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-secondary);
      font-size: 12px;
      font-weight: 500;
      &.active {
        background-color: var(--color-primary-soft);
        color: var(--color-primary);
        font-weight: 600;
      }
    }

    .project-select {
      height: 36px;
      padding: 0 10px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-default);
      background-color: var(--bg-surface);
      font-size: 12.5px;
    }

    .table-card { overflow-x: auto; }
    .tasks-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 780px;

      th {
        text-align: left;
        padding: 12px 16px;
        font-size: 11.5px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--text-muted);
        border-bottom: 1px solid var(--border-default);
        background-color: var(--bg-canvas);
      }

      td {
        padding: 12px 16px;
        border-bottom: 1px solid var(--border-subtle);
        font-size: 13px;
        vertical-align: middle;
      }

      tbody tr:last-child td { border-bottom: none; }
      tbody tr:hover { background-color: var(--bg-canvas); }
    }

    .code-cell { font-size: 12px; font-weight: 600; color: var(--text-muted); white-space: nowrap; }

    .title-cell {
      display: flex;
      flex-direction: column;
      gap: 4px;
      strong { font-size: 13px; font-weight: 500; color: var(--text-primary); }
    }

    .branch-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      width: fit-content;
      padding: 1px 7px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-subtle);
      color: var(--text-secondary);
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 11px;
    }

    .proj-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .dot { width: 8px; height: 8px; border-radius: var(--radius-full); }

    .priority-pill {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: var(--radius-xs);
      &.priority-critical { background-color: var(--status-danger-bg); color: var(--status-danger-text); }
      &.priority-high { background-color: #fff7ed; color: #c2410c; }
      &.priority-medium { background-color: var(--status-progress-bg); color: var(--status-progress-text); }
      &.priority-low { background-color: var(--bg-subtle); color: var(--text-secondary); }
    }

    .assignee-select {
      height: 30px;
      padding: 0 8px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-default);
      background-color: var(--bg-surface);
      font-size: 12px;
    }

    .date-cell { font-size: 12px; color: var(--text-muted); white-space: nowrap; }
    .empty { text-align: center; padding: 32px; color: var(--text-muted); }

    .modal-backdrop {
      position: fixed;
      inset: 0;
      background-color: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: var(--z-modal);
    }

    .modal-panel { width: 100%; max-width: 540px; box-shadow: var(--shadow-lg); }
    .modal-header {
      padding: 18px 22px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      h3 { font-size: 16px; }
      p { margin-top: 2px; font-size: 12.5px; color: var(--text-muted); }
    }

    .close-btn {
      width: 28px;
      height: 28px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      border-radius: var(--radius-sm);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .modal-form { padding: 18px 22px; display: flex; flex-direction: column; gap: 14px; }
    .form-row { display: flex; gap: 12px; }
    .flex-1 { flex: 1; }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12.5px; font-weight: 500; color: var(--text-secondary); }
      input, textarea, select {
        padding: 8px 11px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-default);
        background-color: var(--bg-surface);
        font-size: 13px;
        outline: none;
        &:focus {
          border-color: var(--color-primary);
          box-shadow: 0 0 0 3px var(--color-primary-soft);
        }
      }
    }

    .modal-footer { display: flex; justify-content: flex-end; gap: 8px; padding-top: 6px; }

    @media (max-width: 640px) {
      .form-row { flex-direction: column; }
    }
  `,
})
export class AdminTasksComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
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
    const value = (event.target as HTMLSelectElement).value;
    this.store.assignTask(taskId, value || null);
  }

  openModal(): void {
    this.form.controls.projectId.setValue(
      this.store.activeProjectId() ?? this.store.visibleProjects()[0]?.id ?? 'proj-1'
    );
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form.reset({
      projectId: this.store.activeProjectId() ?? this.store.contentAccessibleProjects()[0]?.id ?? 'proj-1',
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
    this.store.addTask(this.form.getRawValue());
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
