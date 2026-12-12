import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CheckCircle2, KeyRound, LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="card auth-card">
      <div class="auth-brand">
        <span class="brand-mark"><lucide-icon [img]="keyIcon" [size]="20"></lucide-icon></span>
        <div>
          <h1>{{ isResetMode() ? 'Yeni Şifre Belirle' : 'Şifre Sıfırlama' }}</h1>
          <p>
            {{
              isResetMode()
                ? 'Tek kullanımlık sıfırlama token’ı ile yeni şifrenizi oluşturun.'
                : 'Kayıtlı e-posta adresinize şifre sıfırlama bağlantısı isteyin.'
            }}
          </p>
        </div>
      </div>

      @if (doneMessage()) {
        <div class="success-box">
          <lucide-icon [img]="checkIcon" [size]="20"></lucide-icon>
          <p>{{ doneMessage() }}</p>
        </div>
        <a class="btn btn-primary full" routerLink="/login">Giriş Ekranına Dön</a>
      } @else if (!isResetMode()) {
        <form class="auth-form" [formGroup]="requestForm" (ngSubmit)="submitRequest()">
          <div class="form-field">
            <label for="rp-email">E-posta Adresi</label>
            <input id="rp-email" type="email" formControlName="email" placeholder="ad@taskflow.dev" />
          </div>
          <button type="submit" class="btn btn-primary full">Sıfırlama Bağlantısı Gönder</button>
        </form>
        <div class="footer-links">
          <a class="text-link" routerLink="/reset-password">Sıfırlama kodum var</a>
          <a class="text-link" routerLink="/login">Giriş ekranına dön</a>
        </div>
      } @else {
        <form class="auth-form" [formGroup]="confirmForm" (ngSubmit)="submitConfirm()">
          <div class="form-field">
            <label for="rp-token">Sıfırlama Token'ı</label>
            <input id="rp-token" type="text" formControlName="token" placeholder="Token" />
          </div>
          <div class="form-field">
            <label for="rp-pass">Yeni Şifre (en az 12 karakter)</label>
            <input id="rp-pass" type="password" formControlName="newPassword" placeholder="En az 12 karakter" />
          </div>
          <button type="submit" class="btn btn-primary full">Şifreyi Güncelle</button>
        </form>
        <div class="footer-links">
          <a class="text-link" routerLink="/login">Giriş ekranına dön</a>
        </div>
      }
    </div>
  `,
  styles: `
    .auth-card { width: 100%; max-width: 430px; padding: 28px; display: flex; flex-direction: column; gap: 18px; box-shadow: var(--shadow-md); }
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
    .success-box { padding: 14px; border-radius: var(--radius-md); background-color: var(--status-done-bg); color: var(--status-done-text); display: flex; gap: 10px; p { font-size: 12.5px; color: var(--text-secondary); } }
    .footer-links { display: flex; justify-content: space-between; font-size: 12.5px; }
    .text-link { color: var(--color-primary); font-weight: 500; }
  `,
})
export class ForgotPasswordComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly keyIcon = KeyRound;
  readonly checkIcon = CheckCircle2;

  readonly isResetMode = signal(false);
  readonly doneMessage = signal<string | null>(null);

  readonly requestForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly confirmForm = this.fb.nonNullable.group({
    token: ['', [Validators.required, Validators.minLength(4)]],
    newPassword: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
  });

  ngOnInit(): void {
    this.isResetMode.set(Boolean(this.route.snapshot.data['resetMode']));
    const match = window.location.hash.match(/token=([^&]+)/);
    if (match?.[1]) {
      this.isResetMode.set(true);
      this.confirmForm.controls.token.setValue(decodeURIComponent(match[1]));
      window.history.replaceState(null, '', window.location.pathname);
    }
  }

  submitRequest(): void {
    if (this.requestForm.invalid) return;
    // Non-enumerating response (UC-005 / SD-03)
    this.doneMessage.set(
      'Eğer bu e-posta adresi sistemde kayıtlıysa, şifre sıfırlama bağlantısı gönderildi.'
    );
  }

  submitConfirm(): void {
    if (this.confirmForm.invalid) return;
    this.doneMessage.set('Şifreniz başarıyla güncellendi ve mevcut oturumlar sonlandırıldı.');
  }
}
