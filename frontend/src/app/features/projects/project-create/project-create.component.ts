import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ArrowLeft, Check, GitBranch, LucideAngularModule } from 'lucide-angular';
import { ProjectApiService } from '../../../core/api';
import { PROJECT_ROLE_LABELS, ProjectRole } from '../../../core/models';
import { ApiSyncService } from '../../../core/services/api-sync.service';
import { AuthService } from '../../../core/services/auth.service';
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
  private readonly auth = inject(AuthService);
  private readonly projectApi = inject(ProjectApiService);
  private readonly apiSync = inject(ApiSyncService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly backIcon = ArrowLeft;
  readonly checkIcon = Check;
  readonly branchIcon = GitBranch;
  readonly projectRoles = Object.values(ProjectRole);
  readonly roleLabels = PROJECT_ROLE_LABELS;
  readonly colors = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  readonly wsId = computed(
    () =>
      this.route.snapshot.paramMap.get('workspaceId') ??
      this.route.parent?.snapshot.paramMap.get('workspaceId') ??
      this.store.activeWorkspaceId()
  );
  readonly selectedMembers = signal<Map<string, ProjectRole>>(new Map());
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(160)]],
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z][A-Za-z0-9]{1,15}$/)]],
    description: ['', [Validators.maxLength(10000)]],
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
    this.errorMessage.set(null);
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const wsId = this.wsId();
    const raw = this.form.getRawValue();

    if (this.auth.apiMode()) {
      this.submitting.set(true);
      this.projectApi
        .create(wsId, {
          code: raw.code.trim().toUpperCase(),
          name: raw.name.trim(),
          description: raw.description.trim(),
          repositoryUrl: raw.repositoryUrl.trim() || null,
          defaultTargetBranch: raw.defaultTargetBranch.trim() || null,
          personalProfile: false,
        })
        .subscribe({
          next: (created) => {
            this.apiSync.syncWorkspace(wsId).subscribe({
              next: () => {
                this.submitting.set(false);
                this.router.navigate(['/workspaces', wsId, 'projects', created.id, 'overview']);
              },
              error: () => {
                this.submitting.set(false);
                this.router.navigate(['/workspaces', wsId, 'projects', created.id, 'overview']);
              },
            });
          },
          error: (err) => {
            this.submitting.set(false);
            this.errorMessage.set(err?.message ?? err?.error?.detail ?? 'Proje oluşturulamadı.');
          },
        });
      return;
    }

    const members = Array.from(this.selectedMembers().entries()).map(([userId, role]) => ({
      userId,
      role,
    }));
    const created = this.store.addProject({
      workspaceId: wsId,
      ...raw,
      members,
    });
    this.router.navigate(['/workspaces', wsId, 'projects', created.id, 'overview']);
  }
}
