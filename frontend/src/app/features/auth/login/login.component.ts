import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  GitPullRequest,
  Layers,
  LucideAngularModule,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-angular';
import { ApiSyncService } from '../../../core/services/api-sync.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly apiSync = inject(ApiSyncService);
  private readonly store = inject(WorkspaceStoreService);
  private readonly router = inject(Router);

  readonly brandIcon = Layers;
  readonly arrowIcon = ArrowRight;
  readonly alertIcon = AlertCircle;
  readonly eyeIcon = Eye;
  readonly eyeOffIcon = EyeOff;

  readonly showPassword = signal(false);

  readonly highlights = [
    {
      icon: ShieldCheck,
      title: 'Kapsam Bazlı Yetkilendirme (Scoped RBAC)',
      desc: 'Tek hesapla birden fazla Workspace ve projede izole rollerle güvenli çalışma.',
    },
    {
      icon: SlidersHorizontal,
      title: 'Projeye Özel 17 İş Akışı Kuralı',
      desc: 'Onay zorunluluğu, teslim notu, branch/MR politikaları ve rol izinleri her proje için ayrı.',
    },
    {
      icon: GitPullRequest,
      title: 'Kontrollü Görev ve İnceleme Yaşam Döngüsü',
      desc: 'Optimistic locking, denetim geçmişi ve bağımsız inceleme garantisiyle uçtan uca takip.',
    },
  ];

  readonly errorMessage = signal<string | null>(null);
  readonly submitting = signal(false);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  onSubmit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage.set(null);
    this.submitting.set(true);
    const { email, password } = this.form.getRawValue();

    this.auth.loginWithApi(email, password).subscribe({
      next: () => {
        this.submitting.set(false);
        this.apiSync.syncWorkspaces().subscribe({
          next: (workspaces) => {
            const firstWs = workspaces[0];
            if (firstWs) {
              this.apiSync.syncWorkspace(firstWs.id).subscribe();
              this.router.navigate(['/workspaces', firstWs.id, 'dashboard']);
            } else {
              this.router.navigate(['/profile']);
            }
          },
          error: () => this.router.navigate(['/profile']),
        });
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        if (err.status === 0 || err.status === 502 || err.status === 504) {
          this.errorMessage.set('Backend sunucusuna ulaşılamıyor. Sunucunun çalıştığını kontrol edin.');
          return;
        }
        this.errorMessage.set(err.error?.detail ?? 'E-posta veya şifre hatalı.');
      },
    });
  }
}
