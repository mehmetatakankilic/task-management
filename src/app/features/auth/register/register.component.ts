import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ArrowRight, CheckCircle2, Layers, LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="card auth-card">
      <div class="auth-brand">
        <span class="brand-mark">
          <lucide-icon [img]="brandIcon" [size]="20" [strokeWidth]="2.2"></lucide-icon>
        </span>
        <div>
          <h1>Hesap Oluştur</h1>
          <p>Tek hesapla birden fazla Workspace ve projeye katılın.</p>
        </div>
      </div>

      @if (submitted()) {
        <div class="success-box">
          <lucide-icon [img]="checkIcon" [size]="22"></lucide-icon>
          <div>
            <strong>Doğrulama bağlantısı gönderildi</strong>
            <p>
              Eğer bu e-posta adresiyle kayıt işlemi uygunsa, doğrulama bağlantısı gelen kutunuza iletilmiştir.
              Hesabınızı doğruladıktan sonra giriş yapabilirsiniz.
            </p>
          </div>
        </div>
        <div class="footer-links">
          <a class="btn btn-primary full" routerLink="/verify-email">E-postayı Doğrula</a>
          <a class="text-link" routerLink="/login">Giriş ekranına dön</a>
        </div>
      } @else {
        <form class="auth-form" [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="form-field">
            <label for="fullName">Ad Soyad *</label>
            <input id="fullName" type="text" formControlName="fullName" placeholder="Ör: Mehmet Atakan" />
            @if (form.controls.fullName.touched && form.controls.fullName.invalid) {
              <span class="error">Ad soyad en az 3 karakter olmalıdır.</span>
            }
          </div>

          <div class="form-field">
            <label for="email">E-posta *</label>
            <input id="email" type="email" formControlName="email" placeholder="ad.soyad@ornek.com" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <span class="error">Geçerli bir e-posta adresi girin.</span>
            }
          </div>

          <div class="form-field">
            <label for="password">Şifre (en az 12 karakter) *</label>
            <input id="password" type="password" formControlName="password" placeholder="En az 12 karakter" />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <span class="error">Güvenlik gereği şifre 12–128 karakter arasında olmalıdır.</span>
            }
          </div>

          <button type="submit" class="btn btn-primary full">
            <span>Kayıt Ol</span>
            <lucide-icon [img]="arrowIcon" [size]="15"></lucide-icon>
          </button>
        </form>

        <div class="footer-links">
          <span>Zaten hesabınız var mı? <a class="text-link" routerLink="/login">Giriş Yap</a></span>
        </div>
      }
    </div>
  `,
  styles: `
    .auth-card { width: 100%; max-width: 440px; padding: 28px; display: flex; flex-direction: column; gap: 20px; box-shadow: var(--shadow-md); }
    .auth-brand { display: flex; align-items: center; gap: 12px; h1 { font-size: 18px; } p { font-size: 12.5px; color: var(--text-muted); } }
    .brand-mark { width: 40px; height: 40px; border-radius: var(--radius-md); background: linear-gradient(135deg, #4f46e5, #6366f1); color: #fff; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .auth-form { display: flex; flex-direction: column; gap: 14px; }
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
    .error { font-size: 11.5px; color: var(--status-danger-text); }
    .full { width: 100%; height: 38px; }
    .success-box {
      padding: 14px;
      border-radius: var(--radius-md);
      background-color: var(--status-done-bg);
      color: var(--status-done-text);
      display: flex;
      gap: 10px;
      align-items: flex-start;
      p { margin-top: 4px; font-size: 12.5px; color: var(--text-secondary); line-height: 1.5; }
    }
    .footer-links { display: flex; flex-direction: column; align-items: center; gap: 10px; font-size: 12.5px; color: var(--text-secondary); }
    .text-link { color: var(--color-primary); font-weight: 500; &:hover { text-decoration: underline; } }
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  readonly brandIcon = Layers;
  readonly arrowIcon = ArrowRight;
  readonly checkIcon = CheckCircle2;

  readonly submitted = signal(false);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    // Non-enumerating 202 response per docs/14 & SD-01
    this.submitted.set(true);
  }
}
