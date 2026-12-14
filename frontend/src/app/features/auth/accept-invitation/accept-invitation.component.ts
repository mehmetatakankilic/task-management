import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertCircle, CheckCircle2, LucideAngularModule, MailOpen } from 'lucide-angular';
import { switchMap } from 'rxjs';
import { InvitationApiService } from '../../../core/api';
import { CsrfService } from '../../../core/http/csrf.service';
import { ApiSyncService } from '../../../core/services/api-sync.service';
import { AuthService } from '../../../core/services/auth.service';

export const PENDING_INVITE_TOKEN_KEY = 'taskflow_pending_invite_token';

@Component({
  selector: 'app-accept-invitation',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './accept-invitation.component.html',
  styleUrl: './accept-invitation.component.scss',
})
export class AcceptInvitationComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly invitationApi = inject(InvitationApiService);
  private readonly apiSync = inject(ApiSyncService);
  private readonly csrf = inject(CsrfService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly inviteIcon = MailOpen;
  readonly checkIcon = CheckCircle2;
  readonly alertIcon = AlertCircle;

  readonly tokenValid = signal<boolean | null>(null);
  readonly invitedEmail = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    token: ['', [Validators.required, Validators.minLength(4)]],
  });

  ngOnInit(): void {
    const hashMatch = window.location.hash.match(/token=([^&]+)/);
    const routeToken = this.route.snapshot.paramMap.get('token');
    const savedToken = sessionStorage.getItem(PENDING_INVITE_TOKEN_KEY);
    const token = hashMatch?.[1]
      ? decodeURIComponent(hashMatch[1])
      : (routeToken ?? savedToken);

    if (token) {
      this.form.controls.token.setValue(token);
      if (hashMatch) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      this.validate();
    }
  }

  validate(): void {
    this.errorMsg.set(null);
    const token = this.form.controls.token.value.trim();

    this.csrf
      .refresh()
      .pipe(switchMap(() => this.invitationApi.validateToken(token)))
      .subscribe({
        next: (res) => {
          this.tokenValid.set(res.valid);
          this.invitedEmail.set(res.email ?? null);
          if (res.valid) {
            sessionStorage.setItem(PENDING_INVITE_TOKEN_KEY, token);
          } else {
            sessionStorage.removeItem(PENDING_INVITE_TOKEN_KEY);
            this.errorMsg.set('Davet bağlantısı geçersiz, iptal edilmiş veya süresi dolmuş.');
          }
        },
        error: (err: HttpErrorResponse) => {
          this.tokenValid.set(false);
          this.invitedEmail.set(null);
          this.errorMsg.set(err.error?.detail ?? err.message ?? 'Davet doğrulanamadı.');
        },
      });
  }

  goToAuth(path: '/login' | '/register'): void {
    const token = this.form.controls.token.value.trim();
    if (token) {
      sessionStorage.setItem(PENDING_INVITE_TOKEN_KEY, token);
    }
    const email = this.invitedEmail();
    this.router.navigate([path], {
      queryParams: email ? { email, locked: '1' } : undefined,
    });
  }

  accept(): void {
    const token = this.form.controls.token.value.trim();
    this.errorMsg.set(null);

    this.invitationApi.acceptInvitation(token).subscribe({
      next: (res) => {
        sessionStorage.removeItem(PENDING_INVITE_TOKEN_KEY);
        this.apiSync.syncWorkspaces().subscribe({
          next: () => {
            if (res.workspaceId && res.projectId) {
              this.apiSync.syncWorkspace(res.workspaceId).subscribe(() => {
                this.router.navigate([
                  '/workspaces',
                  res.workspaceId,
                  'projects',
                  res.projectId,
                  'overview',
                ]);
              });
            } else if (res.workspaceId) {
              this.router.navigate(['/workspaces', res.workspaceId, 'dashboard']);
            }
          },
          error: () => this.router.navigate(['/profile']),
        });
      },
      error: (err: HttpErrorResponse) => {
        this.errorMsg.set(err.error?.detail ?? err.message ?? 'Davet kabul edilemedi.');
      },
    });
  }
}
