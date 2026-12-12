import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ArrowRight, Layers, LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="card login-card">
      <div class="login-brand">
        <span class="brand-mark">
          <lucide-icon [img]="brandIcon" [size]="20" [strokeWidth]="2.2"></lucide-icon>
        </span>
        <div>
          <h1>TaskFlow</h1>
          <p>Multi-Tenant Proje ve Görev Yönetimi</p>
        </div>
      </div>

      <form class="login-form" [formGroup]="form" (ngSubmit)="onSubmit()">
        <div class="form-field">
          <label for="email">E-posta</label>
          <input id="email" type="email" formControlName="email" placeholder="ad@taskflow.dev" />
        </div>

        <div class="form-field">
          <label for="password">Şifre</label>
          <input id="password" type="password" formControlName="password" placeholder="••••••••" />
        </div>

        <button type="submit" class="btn btn-primary submit-btn">
          <span>Giriş Yap</span>
          <lucide-icon [img]="arrowIcon" [size]="15"></lucide-icon>
        </button>

        <div class="auth-links-row">
          <a routerLink="/register">Hesap Oluştur</a>
          <a routerLink="/forgot-password">Şifremi Unuttum</a>
          <a routerLink="/invitations/accept">Davet Kodu</a>
        </div>
      </form>

      <div class="demo-section">
        <span class="demo-title">Hızlı Demo Hesapları (Tek Hesap, Çoklu Workspace)</span>
        <div class="demo-users">
          @for (item of demoAccounts; track item.id) {
            <button type="button" class="demo-user-btn" (click)="quickLogin(item.id)">
              <span class="avatar" [style.background-color]="item.color">{{ item.initials }}</span>
              <span class="demo-meta">
                <strong>{{ item.name }}</strong>
                <small>{{ item.summary }}</small>
              </span>
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styles: `
    .login-card {
      width: 100%;
      max-width: 440px;
      padding: 28px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      box-shadow: var(--shadow-md);
    }
    .login-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      h1 { font-size: 18px; font-weight: 700; }
      p { font-size: 12.5px; color: var(--text-muted); }
    }
    .brand-mark {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-md);
      background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .login-form { display: flex; flex-direction: column; gap: 13px; }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12.5px; font-weight: 500; color: var(--text-secondary); }
      input {
        height: 38px;
        padding: 0 12px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-default);
        background-color: var(--bg-surface);
        font-size: 13.5px;
        outline: none;
        &:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-soft); }
      }
    }
    .submit-btn { width: 100%; height: 38px; }
    .auth-links-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      a { color: var(--color-primary); font-weight: 500; &:hover { text-decoration: underline; } }
    }
    .demo-section { padding-top: 14px; border-top: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 9px; }
    .demo-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
    .demo-users { display: flex; flex-direction: column; gap: 6px; }
    .demo-user-btn {
      width: 100%;
      padding: 8px 10px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-default);
      background-color: var(--bg-canvas);
      display: flex;
      align-items: center;
      gap: 10px;
      text-align: left;
      &:hover { background-color: var(--bg-surface); border-color: var(--color-primary-border); }
    }
    .avatar {
      width: 30px;
      height: 30px;
      border-radius: var(--radius-full);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .demo-meta {
      display: flex;
      flex-direction: column;
      strong { font-size: 12.5px; }
      small { font-size: 11px; color: var(--text-muted); }
    }
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly store = inject(WorkspaceStoreService);
  private readonly router = inject(Router);

  readonly brandIcon = Layers;
  readonly arrowIcon = ArrowRight;

  readonly demoAccounts = [
    {
      id: 'usr-1',
      name: 'Mehmet Atakan',
      initials: 'MA',
      color: '#4f46e5',
      summary: 'Platform Admin · TaskFlow Owner · 3G Vakfı Tech Lead',
    },
    {
      id: 'usr-2',
      name: 'Zeynep Kaya',
      initials: 'ZK',
      color: '#0ea5e9',
      summary: 'TaskFlow Admin · 3G Vakfı Owner · ClimateTogether PM',
    },
    {
      id: 'usr-3',
      name: 'Emre Yılmaz',
      initials: 'EY',
      color: '#10b981',
      summary: 'TaskFlow & 3G Vakfı Member · Geliştirici',
    },
  ];

  readonly form = this.fb.nonNullable.group({
    email: ['mehmet@taskflow.dev', [Validators.required, Validators.email]],
    password: ['123456', [Validators.required, Validators.minLength(6)]],
  });

  onSubmit(): void {
    if (this.form.invalid) return;
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password);
    this.navigateToDefaultWorkspace();
  }

  quickLogin(userId: string): void {
    this.auth.loginAs(userId);
    this.navigateToDefaultWorkspace();
  }

  private navigateToDefaultWorkspace(): void {
    const wsId = this.store.getDefaultWorkspaceId();
    this.store.setActiveWorkspace(wsId);
    this.store.setActiveProject(null);
    this.router.navigate(['/workspaces', wsId, 'dashboard']);
  }
}
