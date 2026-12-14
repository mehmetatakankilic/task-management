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
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  LucideAngularModule,
} from 'lucide-angular';
import { AuthService } from '../../../core/services/auth.service';

function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
  const pw = group.get('password')?.value ?? '';
  const confirm = group.get('confirmPassword')?.value ?? '';
  if (!confirm) return null;
  return pw === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

  readonly brandIcon = Layers;
  readonly arrowIcon = ArrowRight;
  readonly checkIcon = CheckCircle2;
  readonly tickIcon = Check;
  readonly eyeIcon = Eye;
  readonly eyeOffIcon = EyeOff;

  readonly submitted = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly emailLocked = signal(false);

  readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
      password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator }
  );

  ngOnInit(): void {
    const email = this.route.snapshot.queryParamMap.get('email');
    const locked = this.route.snapshot.queryParamMap.get('locked') === '1';
    if (email) {
      this.form.controls.email.setValue(email.trim());
      if (locked) {
        this.emailLocked.set(true);
      }
    }
  }

  get passwordValue(): string {
    return this.form.controls.password.value;
  }

  get hasMinLength(): boolean {
    return this.passwordValue.length >= 12;
  }

  get hasUpperAndLower(): boolean {
    return /[A-Z]/.test(this.passwordValue) && /[a-z]/.test(this.passwordValue);
  }

  get hasDigit(): boolean {
    return /\d/.test(this.passwordValue);
  }

  get hasPunctuation(): boolean {
    return /[^A-Za-z0-9\s]/.test(this.passwordValue);
  }

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage.set(null);
    this.submitting.set(true);

    const { fullName, email, password } = this.form.getRawValue();
    this.auth.registerWithApi({ fullName, email, password }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.submitted.set(true);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        if (err.status === 0 || err.status === 502 || err.status === 504) {
          this.errorMessage.set('Backend sunucusuna ulaşılamıyor. Sunucunun çalıştığını kontrol edin.');
          return;
        }
        this.errorMessage.set(err.error?.detail ?? err.message ?? 'Kayıt işlemi tamamlanamadı.');
      },
    });
  }
}
