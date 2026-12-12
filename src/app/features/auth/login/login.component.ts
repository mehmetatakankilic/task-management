import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ArrowRight, Layers, LucideAngularModule } from 'lucide-angular';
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
  private readonly store = inject(WorkspaceStoreService);
  private readonly router = inject(Router);

  readonly brandIcon = Layers;
  readonly arrowIcon = ArrowRight;

  readonly demoAccounts = [
    {
      id: 'usr-1',
      name: 'Mehmet Atakan',
      initials: 'MA',
      color: '#4f46e5',
      summary: 'Platform Admin · TaskFlow Owner · 3G Vakfı Tech Lead',
    },
    {
      id: 'usr-2',
      name: 'Zeynep Kaya',
      initials: 'ZK',
      color: '#0ea5e9',
      summary: 'TaskFlow Admin · 3G Vakfı Owner · ClimateTogether PM',
    },
    {
      id: 'usr-3',
      name: 'Emre Yılmaz',
      initials: 'EY',
      color: '#10b981',
      summary: 'TaskFlow & 3G Vakfı Member · Geliştirici',
    },
  ];

  readonly form = this.fb.nonNullable.group({
    email: ['mehmet@taskflow.dev', [Validators.required, Validators.email]],
    password: ['123456', [Validators.required, Validators.minLength(6)]],
  });

  onSubmit(): void {
    if (this.form.invalid) return;
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password);
    this.navigateToDefaultWorkspace();
  }

  quickLogin(userId: string): void {
    this.auth.loginAs(userId);
    this.navigateToDefaultWorkspace();
  }

  private navigateToDefaultWorkspace(): void {
    const wsId = this.store.getDefaultWorkspaceId();
    this.store.setActiveWorkspace(wsId);
    this.store.setActiveProject(null);
    this.router.navigate(['/workspaces', wsId, 'dashboard']);
  }
}
