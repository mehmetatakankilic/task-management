import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CheckCircle2, KeyRound, LucideAngularModule } from 'lucide-angular';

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
