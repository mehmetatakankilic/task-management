import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ArrowLeft, Check, GitBranch, LucideAngularModule } from 'lucide-angular';
import { PROJECT_ROLE_LABELS, ProjectRole } from '../../../core/models';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-project-create',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './project-create.component.html',
  styleUrl: './project-create.component.scss',
})
export class ProjectCreateComponent {
  readonly store = inject(WorkspaceStoreService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly backIcon = ArrowLeft;
  readonly checkIcon = Check;
  readonly branchIcon = GitBranch;
  readonly projectRoles = Object.values(ProjectRole);
  readonly roleLabels = PROJECT_ROLE_LABELS;
  readonly colors = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  readonly wsId = computed(() => this.store.activeWorkspaceId());
  readonly selectedMembers = signal<Map<string, ProjectRole>>(new Map());

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9]{1,15}$/)]],
    description: ['', [Validators.required, Validators.minLength(8)]],
    startDate: ['2026-12-10'],
    endDate: ['2027-03-31'],
    repositoryUrl: [''],
    defaultTargetBranch: ['main'],
    color: ['#4f46e5'],
  });

  toggle(userId: string): void {
    this.selectedMembers.update((m) => {
      const next = new Map(m);
      if (next.has(userId)) next.delete(userId);
      else next.set(userId, ProjectRole.DEVELOPER);
      return next;
    });
  }

  setRole(userId: string, event: Event): void {
    const role = (event.target as HTMLSelectElement).value as ProjectRole;
    this.selectedMembers.update((m) => {
      const next = new Map(m);
      next.set(userId, role);
      return next;
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const members = Array.from(this.selectedMembers().entries()).map(([userId, role]) => ({
      userId,
      role,
    }));
    const created = this.store.addProject({
      workspaceId: this.wsId(),
      ...this.form.getRawValue(),
      members,
    });
    this.router.navigate(['/workspaces', this.wsId(), 'projects', created.id, 'overview']);
  }
}
