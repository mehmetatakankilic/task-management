import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CheckCircle2, LucideAngularModule, MailCheck } from 'lucide-angular';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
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
