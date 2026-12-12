import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertCircle, CheckCircle2, LucideAngularModule, MailOpen } from 'lucide-angular';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-accept-invitation',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="card auth-card">
      <div class="auth-brand">
        <span class="brand-mark"><lucide-icon [img]="inviteIcon" [size]="20"></lucide-icon></span>
        <div>
          <h1>Davet Kabulü</h1>
          <p>Workspace veya proje davetinizi güvenli biçimde onaylayın.</p>
        </div>
      </div>

      @if (errorMsg()) {
        <div class="alert error">
          <lucide-icon [img]="alertIcon" [size]="16"></lucide-icon>
          <span>{{ errorMsg() }}</span>
        </div>
      }

      @if (tokenValid() === true) {
        <div class="alert success">
          <lucide-icon [img]="checkIcon" [size]="16"></lucide-icon>
          <span>Davet token’ı geçerli. Özel içerik yalnızca kabul edildikten sonra açılır.</span>
        </div>

        @if (auth.isAuthenticated()) {
          <p class="signed-in-note">
            Aktif hesap: <strong>{{ auth.currentUser().fullName }}</strong> ({{ auth.currentUser().email }})
          </p>
          <button type="button" class="btn btn-primary full" (click)="accept()">
            Daveti Kabul Et ve Katıl
          </button>
        } @else {
          <p class="signed-in-note">Devam etmek için giriş yapın veya hesap oluşturun.</p>
          <div class="auth-actions">
            <a class="btn btn-primary" routerLink="/login">Giriş Yap</a>
            <a class="btn btn-secondary" routerLink="/register">Kayıt Ol</a>
          </div>
        }
      } @else {
        <form class="auth-form" [formGroup]="form" (ngSubmit)="validate()">
          <div class="form-field">
            <label for="inv-token">Davet Token'ı</label>
            <input
              id="inv-token"
              type="text"
              formControlName="token"
              placeholder="Ör: inv-token-001"
            />
          </div>
          <button type="submit" class="btn btn-primary full">Daveti Doğrula</button>
        </form>
      }

      <div class="footer-links">
        <a class="text-link" routerLink="/login">Giriş ekranına dön</a>
      </div>
    </div>
  `,
  styles: `
    .auth-card { width: 100%; max-width: 440px; padding: 28px; display: flex; flex-direction: column; gap: 18px; box-shadow: var(--shadow-md); }
    .auth-brand { display: flex; align-items: center; gap: 12px; h1 { font-size: 18px; } p { font-size: 12.5px; color: var(--text-muted); } }
    .brand-mark { width: 40px; height: 40px; border-radius: var(--radius-md); background-color: var(--color-primary-soft); color: var(--color-primary); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .auth-form { display: flex; flex-direction: column; gap: 13px; }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12.5px; font-weight: 500; color: var(--text-secondary); }
      input { height: 38px; padding: 0 12px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 13px; }
    }
    .full { width: 100%; height: 38px; }
    .alert {
      padding: 12px 14px;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      &.success { background-color: var(--status-done-bg); color: var(--status-done-text); }
      &.error { background-color: var(--status-danger-bg); color: var(--status-danger-text); }
    }
    .signed-in-note { font-size: 12.5px; color: var(--text-secondary); }
    .auth-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .footer-links { text-align: center; font-size: 12.5px; }
    .text-link { color: var(--color-primary); font-weight: 500; }
  `,
})
export class AcceptInvitationComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly store = inject(WorkspaceStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly inviteIcon = MailOpen;
  readonly checkIcon = CheckCircle2;
  readonly alertIcon = AlertCircle;

  readonly tokenValid = signal<boolean | null>(null);
  readonly errorMsg = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    token: ['', [Validators.required, Validators.minLength(4)]],
  });

  ngOnInit(): void {
    // SD-07: Prefer URL fragment (#token=...), fallback to route param
    const hashMatch = window.location.hash.match(/token=([^&]+)/);
    const routeToken = this.route.snapshot.paramMap.get('token');
    const token = hashMatch?.[1] ? decodeURIComponent(hashMatch[1]) : routeToken;
    if (token) {
      this.form.controls.token.setValue(token);
      if (hashMatch) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      this.validate();
    }
  }

  validate(): void {
    this.errorMsg.set(null);
    const token = this.form.controls.token.value.trim();
    const res = this.store.validateInvitationToken(token);
    this.tokenValid.set(res.valid);
    if (!res.valid) {
      this.errorMsg.set('Davet bağlantısı geçersiz, iptal edilmiş veya süresi dolmuş.');
    }
  }

  accept(): void {
    const token = this.form.controls.token.value.trim();
    const res = this.store.acceptInvitation(token);
    if (!res.ok) {
      this.errorMsg.set(res.error ?? 'Davet kabul edilemedi.');
      return;
    }
    if (res.workspaceId && res.projectId) {
      this.router.navigate(['/workspaces', res.workspaceId, 'projects', res.projectId, 'overview']);
    } else if (res.workspaceId) {
      this.router.navigate(['/workspaces', res.workspaceId, 'dashboard']);
    }
  }
}
