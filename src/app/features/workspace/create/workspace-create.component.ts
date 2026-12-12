import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ArrowLeft, Building2, LucideAngularModule } from 'lucide-angular';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-workspace-create',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="ws-create-page">
      <a class="back-link" [routerLink]="['/workspaces', store.activeWorkspaceId(), 'dashboard']">
        <lucide-icon [img]="backIcon" [size]="15"></lucide-icon>
        <span>Çalışma Alanına Dön</span>
      </a>

      <section class="card create-card">
        <div class="card-head">
          <span class="head-icon"><lucide-icon [img]="wsIcon" [size]="20"></lucide-icon></span>
          <div>
            <h2>Yeni Workspace Oluştur</h2>
            <p>Oluşturduğunuz çalışma alanında otomatik olarak <strong>OWNER</strong> rolünü alırsınız.</p>
          </div>
        </div>

        <form class="create-form" [formGroup]="form" (ngSubmit)="submit()">
          <div class="form-field">
            <label for="ws-name">Çalışma Alanı Adı *</label>
            <input id="ws-name" type="text" formControlName="name" placeholder="Ör: Acme Mühendislik" />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <span class="error">En az 3 karakter girin.</span>
            }
          </div>

          <div class="form-field">
            <label for="ws-desc">Açıklama</label>
            <textarea id="ws-desc" rows="3" formControlName="description" placeholder="Bu çalışma alanının amacı..."></textarea>
          </div>

          <div class="form-field">
            <label>Renk Etiketi</label>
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

          <div class="actions">
            <a class="btn btn-secondary" [routerLink]="['/workspaces', store.activeWorkspaceId(), 'dashboard']">Vazgeç</a>
            <button type="submit" class="btn btn-primary">Workspace Oluştur</button>
          </div>
        </form>
      </section>
    </div>
  `,
  styles: `
    .ws-create-page { display: flex; flex-direction: column; gap: 16px; max-width: 560px; margin: 0 auto; }
    .back-link { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text-secondary); }
    .create-card { padding: 24px; display: flex; flex-direction: column; gap: 20px; }
    .card-head { display: flex; align-items: center; gap: 12px; h2 { font-size: 18px; } p { margin-top: 2px; font-size: 12.5px; color: var(--text-muted); } }
    .head-icon { width: 40px; height: 40px; border-radius: var(--radius-md); background-color: var(--color-primary-soft); color: var(--color-primary); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .create-form { display: flex; flex-direction: column; gap: 14px; }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12.5px; font-weight: 500; color: var(--text-secondary); }
      input, textarea {
        padding: 9px 12px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-default);
        background-color: var(--bg-surface);
        font-size: 13.5px;
        outline: none;
        &:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-soft); }
      }
    }
    .error { font-size: 11.5px; color: var(--status-danger-text); }
    .color-picker { display: flex; gap: 8px; }
    .swatch {
      width: 26px;
      height: 26px;
      border-radius: var(--radius-full);
      border: 2px solid transparent;
      &.selected { box-shadow: 0 0 0 2px var(--bg-surface), 0 0 0 4px var(--text-primary); }
    }
    .actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 8px; }
  `,
})
export class WorkspaceCreateComponent {
  readonly store = inject(WorkspaceStoreService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  readonly backIcon = ArrowLeft;
  readonly wsIcon = Building2;
  readonly colors = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
    description: [''],
    color: ['#4f46e5'],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const created = this.store.createWorkspace(this.form.getRawValue());
    this.router.navigate(['/workspaces', created.id, 'dashboard']);
  }
}
