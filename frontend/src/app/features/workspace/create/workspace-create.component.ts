import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ArrowLeft, Building2, LucideAngularModule } from 'lucide-angular';
import { WorkspaceApiService } from '../../../core/api';
import { ApiSyncService } from '../../../core/services/api-sync.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-workspace-create',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './workspace-create.component.html',
  styleUrl: './workspace-create.component.scss',
})
export class WorkspaceCreateComponent {
  readonly store = inject(WorkspaceStoreService);
  private readonly auth = inject(AuthService);
  private readonly workspaceApi = inject(WorkspaceApiService);
  private readonly apiSync = inject(ApiSyncService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly backIcon = ArrowLeft;
  readonly wsIcon = Building2;
  readonly colors = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
  readonly submitting = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(160)]],
    description: [''],
    color: ['#4f46e5'],
  });

  submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const { name } = this.form.getRawValue();

    if (this.auth.apiMode()) {
      this.submitting.set(true);
      this.workspaceApi.create(name.trim()).subscribe({
        next: (created) => {
          this.apiSync.syncWorkspaces().subscribe({
            next: () => {
              this.submitting.set(false);
              this.store.setActiveWorkspace(created.id);
              this.router.navigate(['/workspaces', created.id, 'dashboard']);
            },
            error: () => {
              this.submitting.set(false);
              this.router.navigate(['/workspaces', created.id, 'dashboard']);
            },
          });
        },
        error: () => this.submitting.set(false),
      });
      return;
    }

    const created = this.store.createWorkspace(this.form.getRawValue());
    this.router.navigate(['/workspaces', created.id, 'dashboard']);
  }
}
