import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertCircle, CheckCircle2, LucideAngularModule, MailOpen } from 'lucide-angular';
import { switchMap } from 'rxjs';
import { InvitationApiService } from '../../../core/api';
import { CsrfService } from '../../../core/http/csrf.service';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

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
  private readonly csrf = inject(CsrfService);
  private readonly store = inject(WorkspaceStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly inviteIcon = MailOpen;
  readonly checkIcon = CheckCircle2;
  readonly alertIcon = AlertCircle;

  readonly tokenValid = signal<boolean | null>(null);
  readonly errorMsg = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    token: ['', [Validators.required, Validators.minLength(4)]],
  });

  ngOnInit(): void {
    // SD-07: Prefer URL fragment (#token=...), fallback to route param
    const hashMatch = window.location.hash.match(/token=([^&]+)/);
    const routeToken = this.route.snapshot.paramMap.get('token');
    const token = hashMatch?.[1] ? decodeURIComponent(hashMatch[1]) : routeToken;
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
          if (!res.valid) {
            this.errorMsg.set('Davet bağlantısı geçersiz, iptal edilmiş veya süresi dolmuş.');
          }
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === 0 || err.status === 502 || err.status === 504) {
            const res = this.store.validateInvitationToken(token);
            this.tokenValid.set(res.valid);
            if (!res.valid) {
              this.errorMsg.set('Davet bağlantısı geçersiz, iptal edilmiş veya süresi dolmuş.');
            }
            return;
          }
          this.tokenValid.set(false);
          this.errorMsg.set(err.error?.detail ?? 'Davet doğrulanamadı.');
        },
      });
  }

  accept(): void {
    const token = this.form.controls.token.value.trim();
    this.errorMsg.set(null);

    this.invitationApi.acceptInvitation(token).subscribe({
      next: (res) => {
        if (res.workspaceId && res.projectId) {
          this.router.navigate(['/workspaces', res.workspaceId, 'projects', res.projectId, 'overview']);
        } else if (res.workspaceId) {
          this.router.navigate(['/workspaces', res.workspaceId, 'dashboard']);
        }
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 0 || err.status === 502 || err.status === 504) {
          const res = this.store.acceptInvitation(token);
          if (!res.ok) {
            this.errorMsg.set(res.error ?? 'Davet kabul edilemedi.');
            return;
          }
          if (res.workspaceId && res.projectId) {
            this.router.navigate(['/workspaces', res.workspaceId, 'projects', res.projectId, 'overview']);
          } else if (res.workspaceId) {
            this.router.navigate(['/workspaces', res.workspaceId, 'dashboard']);
          }
          return;
        }
        this.errorMsg.set(err.error?.detail ?? 'Davet kabul edilemedi.');
      },
    });
  }
}
