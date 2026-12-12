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
  template: `
    <div class="create-page">
      <a class="back-link" [routerLink]="['/workspaces', wsId(), 'projects']">
        <lucide-icon [img]="backIcon" [size]="15"></lucide-icon>
        <span>Projelere Dön</span>
      </a>

      <form class="create-layout" [formGroup]="form" (ngSubmit)="submit()">
        <section class="card form-card">
          <div class="section-header">
            <h2>Yeni Proje Oluştur</h2>
            <p>Aktif Workspace ({{ store.activeWorkspace().name }}) içinde yeni proje oluşturun.</p>
          </div>

          <div class="form-grid">
            <div class="form-field span-2">
              <label for="name">Proje Adı *</label>
              <input id="name" type="text" formControlName="name" placeholder="Ör: ClimateTogether" />
            </div>
            <div class="form-field">
              <label for="code">Proje Kodu *</label>
              <input id="code" type="text" formControlName="code" placeholder="Ör: CT" maxlength="16" />
            </div>
            <div class="form-field span-3">
              <label for="description">Açıklama *</label>
              <textarea id="description" rows="3" formControlName="description"></textarea>
            </div>
            <div class="form-field">
              <label for="startDate">Başlangıç</label>
              <input id="startDate" type="date" formControlName="startDate" />
            </div>
            <div class="form-field">
              <label for="endDate">Bitiş</label>
              <input id="endDate" type="date" formControlName="endDate" />
            </div>
            <div class="form-field">
              <label for="defaultTargetBranch">Hedef Branch</label>
              <input id="defaultTargetBranch" type="text" formControlName="defaultTargetBranch" placeholder="main" />
            </div>
            <div class="form-field span-2">
              <label for="repositoryUrl">Repository URL</label>
              <input id="repositoryUrl" type="url" formControlName="repositoryUrl" placeholder="https://gitlab.com/..." />
            </div>
            <div class="form-field">
              <label>Renk</label>
              <div class="color-picker">
                @for (c of colors; track c) {
                  <button
                    type="button"
                    class="swatch"
                    [style.background-color]="c"
                    [class.selected]="form.controls.color.value === c"
                    (click)="form.controls.color.setValue(c)"
                  ></button>
                }
              </div>
            </div>
          </div>
        </section>

        <section class="card members-card">
          <div class="section-header">
            <h3>Proje Üyeleri ({{ selectedMembers().size }} seçili)</h3>
            <p>Yalnızca bu Workspace'in üyeleri projeye dahil edilebilir.</p>
          </div>

          <div class="member-list">
            @for (wm of store.workspaceUsers(); track wm.user.id) {
              @let pRole = selectedMembers().get(wm.user.id);
              <div class="member-row" [class.selected]="!!pRole" (click)="toggle(wm.user.id)">
                <span class="avatar" [style.background-color]="wm.user.avatarColor ?? '#4f46e5'">
                  {{ wm.user.avatarInitials }}
                </span>
                <div class="info">
                  <strong>{{ wm.user.fullName }}</strong>
                  <span>{{ wm.user.title }}</span>
                </div>
                @if (pRole) {
                  <select
                    class="role-sel"
                    [value]="pRole"
                    (click)="$event.stopPropagation()"
                    (change)="setRole(wm.user.id, $event)"
                  >
                    @for (r of projectRoles; track r) {
                      <option [value]="r">{{ roleLabels[r] }}</option>
                    }
                  </select>
                } @else {
                  <span class="add-hint">+ Ekle</span>
                }
              </div>
            }
          </div>

          <div class="submit-bar">
            <a class="btn btn-secondary" [routerLink]="['/workspaces', wsId(), 'projects']">Vazgeç</a>
            <button type="submit" class="btn btn-primary">Projeyi Oluştur</button>
          </div>
        </section>
      </form>
    </div>
  `,
  styles: `
    .create-page { display: flex; flex-direction: column; gap: 16px; }
    .back-link { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text-secondary); }
    .create-layout { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 18px; align-items: start; }
    .form-card, .members-card { padding: 22px; display: flex; flex-direction: column; gap: 16px; }
    .section-header { h2 { font-size: 17px; } h3 { font-size: 15px; } p { margin-top: 2px; font-size: 12.5px; color: var(--text-muted); } }
    .form-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 13px; }
    .span-2 { grid-column: span 2; }
    .span-3 { grid-column: span 3; }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12.5px; font-weight: 500; color: var(--text-secondary); }
      input, textarea {
        padding: 8px 11px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-default);
        background-color: var(--bg-surface);
        font-size: 13px;
      }
    }
    .color-picker { display: flex; gap: 8px; padding-top: 4px; }
    .swatch {
      width: 24px;
      height: 24px;
      border-radius: var(--radius-full);
      border: 2px solid transparent;
      &.selected { box-shadow: 0 0 0 2px var(--bg-surface), 0 0 0 4px var(--text-primary); }
    }
    .member-list { display: flex; flex-direction: column; gap: 8px; }
    .member-row {
      padding: 10px 12px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-default);
      background-color: var(--bg-canvas);
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      &.selected { border-color: var(--color-primary); background-color: var(--color-primary-soft); }
    }
    .avatar {
      width: 30px;
      height: 30px;
      border-radius: var(--radius-full);
      color: #ffffff;
      font-size: 10.5px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .info { flex: 1; min-width: 0; display: flex; flex-direction: column; strong { font-size: 12.5px; } span { font-size: 11px; color: var(--text-muted); } }
    .role-sel { height: 28px; padding: 0 6px; border-radius: var(--radius-sm); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 11.5px; }
    .add-hint { font-size: 12px; color: var(--color-primary); font-weight: 600; }
    .submit-bar { padding-top: 10px; border-top: 1px solid var(--border-subtle); display: flex; justify-content: flex-end; gap: 8px; }
    @media (max-width: 1024px) { .create-layout { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } .span-2, .span-3 { grid-column: span 1; } }
  `,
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
