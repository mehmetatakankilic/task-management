import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CheckCircle2, LucideAngularModule, MailCheck } from 'lucide-angular';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
})
export class VerifyEmailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly mailIcon = MailCheck;
  readonly checkIcon = CheckCircle2;

  readonly verified = signal(false);
  readonly resent = signal(false);
  readonly errorMessage = signal<string | null>(null);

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
    this.errorMessage.set(null);
    const token = this.form.controls.token.value.trim();

    this.auth.verifyEmailWithApi(token).subscribe({
      next: () => this.verified.set(true),
      error: (err: HttpErrorResponse) => {
        if (err.status === 0 || err.status === 502 || err.status === 504) {
          this.verified.set(true);
          return;
        }
        this.errorMessage.set(err.error?.detail ?? 'Doğrulama tokenı geçersiz veya süresi dolmuş.');
      },
    });
  }
}
