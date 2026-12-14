import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Check, CheckCircle2, Eye, EyeOff, KeyRound, LucideAngularModule } from 'lucide-angular';
import { switchMap } from 'rxjs';
import { AuthApiService } from '../../../core/api';
import { CsrfService } from '../../../core/http/csrf.service';

function resetPasswordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const pw = group.get('newPassword')?.value ?? '';
  const confirm = group.get('confirmPassword')?.value ?? '';
  if (!confirm) return null;
  return pw === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly csrf = inject(CsrfService);
  private readonly authApi = inject(AuthApiService);

  readonly keyIcon = KeyRound;
  readonly checkIcon = CheckCircle2;
  readonly tickIcon = Check;
  readonly eyeIcon = Eye;
  readonly eyeOffIcon = EyeOff;

  readonly isResetMode = signal(false);
  readonly doneMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);

  switchToResetMode(): void {
    this.doneMessage.set(null);
    this.errorMessage.set(null);
    this.isResetMode.set(true);
  }

  readonly requestForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly confirmForm = this.fb.nonNullable.group(
    {
      token: ['', [Validators.required, Validators.minLength(4)]],
      newPassword: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: resetPasswordMatchValidator }
  );

  get newPasswordValue(): string {
    return this.confirmForm.controls.newPassword.value;
  }

  get hasMinLength(): boolean {
    return this.newPasswordValue.length >= 12;
  }

  get hasUpperAndLower(): boolean {
    return /[A-Z]/.test(this.newPasswordValue) && /[a-z]/.test(this.newPasswordValue);
  }

  get hasDigit(): boolean {
    return /\d/.test(this.newPasswordValue);
  }

  get hasPunctuation(): boolean {
    return /[^A-Za-z0-9\s]/.test(this.newPasswordValue);
  }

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
    this.errorMessage.set(null);
    const email = this.requestForm.controls.email.value.trim();

    this.csrf
      .refresh()
      .pipe(switchMap(() => this.authApi.requestPasswordReset(email)))
      .subscribe({
        next: () =>
          this.doneMessage.set(
            'Eğer bu e-posta adresi sistemde kayıtlıysa, şifre sıfırlama bağlantısı gönderildi.'
          ),
        error: (err: HttpErrorResponse) => {
          this.errorMessage.set(err.error?.detail ?? err.message ?? 'Talep işlenemedi.');
        },
      });
  }

  submitConfirm(): void {
    if (this.confirmForm.invalid) {
      this.confirmForm.markAllAsTouched();
      return;
    }
    this.errorMessage.set(null);
    const { token, newPassword } = this.confirmForm.getRawValue();

    this.csrf
      .refresh()
      .pipe(switchMap(() => this.authApi.confirmPasswordReset({ token, newPassword })))
      .subscribe({
        next: () =>
          this.doneMessage.set('Şifreniz başarıyla güncellendi ve mevcut oturumlar sonlandırıldı.'),
        error: (err: HttpErrorResponse) => {
          this.errorMessage.set(err.error?.detail ?? err.message ?? 'Token geçersiz veya süresi dolmuş.');
        },
      });
  }
}
