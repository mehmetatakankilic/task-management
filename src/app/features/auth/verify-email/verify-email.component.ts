import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CheckCircle2, LucideAngularModule, MailCheck } from 'lucide-angular';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="card auth-card">
      <div class="auth-brand">
        <span class="brand-mark">
          <lucide-icon [img]="mailIcon" [size]="20"></lucide-icon>
        </span>
        <div>
          <h1>E-posta Doğrulama</h1>
          <p>Hesabınızı aktifleştirmek için doğrulama kodunu onaylayın.</p>
        </div>
      </div>

      @if (verified()) {
        <div class="success-box">
          <lucide-icon [img]="checkIcon" [size]="20"></lucide-icon>
          <div>
            <strong>E-posta adresiniz doğrulandı</strong>
            <p>Hesabınız artık aktif. Giriş yaparak çalışma alanlarına erişebilirsiniz.</p>
          </div>
        </div>
        <a class="btn btn-primary full" routerLink="/login">Giriş Yap</a>
      } @else {
        <form class="auth-form" [formGroup]="form" (ngSubmit)="verify()">
          <div class="form-field">
            <label for="token">Doğrulama Token'ı</label>
            <input
              id="token"
              type="text"
              formControlName="token"
              placeholder="Bağlantıdan gelen tek kullanımlık token"
            />
          </div>
          <button type="submit" class="btn btn-primary full">Doğrulamayı Tamamla</button>
        </form>

        @if (resent()) {
          <p class="info-note">Yeni doğrulama bağlantısı talep edildi (genel yanıt).</p>
        }

        <div class="footer-links">
          <button type="button" class="link-btn" (click)="resent.set(true)">
            Doğrulama e-postasını yeniden gönder
          </button>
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
    .success-box { padding: 14px; border-radius: var(--radius-md); background-color: var(--status-done-bg); color: var(--status-done-text); display: flex; gap: 10px; p { margin-top: 3px; font-size: 12.5px; color: var(--text-secondary); } }
    .info-note { font-size: 12px; color: var(--status-progress-text); text-align: center; }
    .footer-links { display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 12.5px; }
    .link-btn { border: none; background: transparent; color: var(--text-secondary); font-size: 12.5px; &:hover { color: var(--text-primary); text-decoration: underline; } }
    .text-link { color: var(--color-primary); font-weight: 500; }
  `,
})
export class VerifyEmailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly mailIcon = MailCheck;
  readonly checkIcon = CheckCircle2;

  readonly verified = signal(false);
  readonly resent = signal(false);

  readonly form = this.fb.nonNullable.group({
    token: ['', [Validators.required, Validators.minLength(4)]],
  });

  ngOnInit(): void {
    // SD-01: Read token from URL fragment (#token=...) and clear history
    const hash = window.location.hash;
    const match = hash.match(/token=([^&]+)/);
    if (match?.[1]) {
      this.form.controls.token.setValue(decodeURIComponent(match[1]));
      window.history.replaceState(null, '', window.location.pathname);
    }
  }

  verify(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.verified.set(true);
  }
}
