import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CheckCircle2, LucideAngularModule, Save, User } from 'lucide-angular';
import { ACCOUNT_STATUS_LABELS, WORKSPACE_ROLE_LABELS } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent {
  readonly auth = inject(AuthService);
  readonly store = inject(WorkspaceStoreService);
  private readonly fb = inject(FormBuilder);

  readonly userIcon = User;
  readonly saveIcon = Save;
  readonly checkIcon = CheckCircle2;

  readonly statusLabels = ACCOUNT_STATUS_LABELS;
  readonly wsRoleLabels = WORKSPACE_ROLE_LABELS;
  readonly user = this.auth.currentUser;
  readonly saved = signal(false);

  readonly memberships = computed(() =>
    this.store.userWorkspaces().map((workspace) => ({
      workspace,
      role: this.store.getWorkspaceRole(workspace.id),
    }))
  );

  readonly form = this.fb.nonNullable.group({
    fullName: [
      this.user().fullName,
      [Validators.required, Validators.minLength(2), Validators.maxLength(160)],
    ],
  });

  save(): void {
    if (this.form.invalid) return;
    const fullName = this.form.controls.fullName.value.trim();

    if (this.auth.apiMode()) {
      this.auth.updateProfileWithApi(fullName).subscribe({
        next: () => {
          this.saved.set(true);
          setTimeout(() => this.saved.set(false), 2500);
        },
      });
      return;
    }

    this.store.updateProfile(fullName);
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2500);
  }
}
