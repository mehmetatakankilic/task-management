import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { platformGuard, projectGuard, workspaceGuard } from './core/guards/scoped.guards';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { PlatformLayoutComponent } from './layouts/platform-layout/platform-layout.component';
import { ProjectLayoutComponent } from './layouts/project-layout/project-layout.component';
import { WorkspaceLayoutComponent } from './layouts/workspace-layout/workspace-layout.component';

export const routes: Routes = [
  /* ================= Auth & Public Scope ================= */
  {
    path: 'login',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/login/login.component').then((m) => m.LoginComponent),
        data: { title: 'Giriş Yap' },
      },
    ],
  },
  {
    path: 'register',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
        data: { title: 'Kayıt Ol' },
      },
    ],
  },
  {
    path: 'verify-email',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/verify-email/verify-email.component').then(
            (m) => m.VerifyEmailComponent
          ),
        data: { title: 'E-posta Doğrulama' },
      },
    ],
  },
  {
    path: 'forgot-password',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/forgot-password/forgot-password.component').then(
            (m) => m.ForgotPasswordComponent
          ),
        data: { title: 'Şifre Sıfırlama', resetMode: false },
      },
    ],
  },
  {
    path: 'reset-password',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/forgot-password/forgot-password.component').then(
            (m) => m.ForgotPasswordComponent
          ),
        data: { title: 'Yeni Şifre Belirle', resetMode: true },
      },
    ],
  },
  {
    path: 'invitations/accept',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/accept-invitation/accept-invitation.component').then(
            (m) => m.AcceptInvitationComponent
          ),
        data: { title: 'Davet Kabulü' },
      },
    ],
  },
  {
    path: 'invitations/:token',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/auth/accept-invitation/accept-invitation.component').then(
            (m) => m.AcceptInvitationComponent
          ),
        data: { title: 'Davet Kabulü' },
      },
    ],
  },

  /* ================= Personal Scope (Cross-Workspace) ================= */
  {
    path: 'profile',
    component: WorkspaceLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
        data: { title: 'Profilim', subtitle: 'Hesap ve Üyelikler' },
      },
    ],
  },
  {
    path: 'my-tasks',
    component: WorkspaceLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/tasks/pages/global-my-tasks.component').then(
            (m) => m.GlobalMyTasksComponent
          ),
        data: { title: 'Tüm Görevlerim', subtitle: 'Tüm Çalışma Alanları' },
      },
    ],
  },
  {
    path: 'workspaces/create',
    component: WorkspaceLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/workspace/create/workspace-create.component').then(
            (m) => m.WorkspaceCreateComponent
          ),
        data: { title: 'Yeni Workspace', subtitle: 'Çalışma Alanı Oluştur' },
      },
    ],
  },

  /* ================= Platform Scope ================= */
  {
    path: 'platform',
    component: PlatformLayoutComponent,
    canActivate: [authGuard, platformGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/platform/platform-dashboard.component').then(
            (m) => m.PlatformDashboardComponent
          ),
        data: { title: 'Platform Özeti', subtitle: 'Sistem Yönetimi' },
      },
      {
        path: 'workspaces',
        loadComponent: () =>
          import('./features/platform/platform-dashboard.component').then(
            (m) => m.PlatformDashboardComponent
          ),
        data: { title: 'Çalışma Alanları', subtitle: 'Tüm Workspace Kayıtları' },
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/platform/platform-accounts.component').then(
            (m) => m.PlatformAccountsComponent
          ),
        data: { title: 'Platform Hesapları', subtitle: 'Askıya Alma & Geri Yükleme' },
      },
    ],
  },

  /* ================= Project Create (must precede :projectId) ================= */
  {
    path: 'workspaces/:workspaceId/projects/create',
    component: WorkspaceLayoutComponent,
    canActivate: [authGuard, workspaceGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/projects/project-create/project-create.component').then(
            (m) => m.ProjectCreateComponent
          ),
        data: { title: 'Yeni Proje', subtitle: 'Proje Oluştur' },
      },
    ],
  },

  /* ================= Project Scope ================= */
  {
    path: 'workspaces/:workspaceId/projects/:projectId',
    component: ProjectLayoutComponent,
    canActivate: [authGuard, projectGuard],
    children: [
      { path: '', redirectTo: 'overview', pathMatch: 'full' },
      {
        path: 'overview',
        loadComponent: () =>
          import('./features/projects/project-detail/project-detail.component').then(
            (m) => m.ProjectDetailComponent
          ),
        data: { title: 'Proje Özeti', subtitle: 'Genel Bakış' },
      },
      {
        path: 'board',
        loadComponent: () =>
          import('./features/tasks/board/developer-board.component').then(
            (m) => m.DeveloperBoardComponent
          ),
        data: { title: 'Görev Panosu', subtitle: 'Kanban' },
      },
      {
        path: 'tasks',
        loadComponent: () =>
          import('./features/tasks/pages/admin-tasks.component').then(
            (m) => m.AdminTasksComponent
          ),
        data: { title: 'Görev Listesi', subtitle: 'Oluşturma & Atama' },
      },
      {
        path: 'tasks/:taskId',
        loadComponent: () =>
          import('./features/tasks/pages/task-detail.component').then(
            (m) => m.TaskDetailComponent
          ),
        data: { title: 'Görev Detayı', subtitle: 'Yaşam Döngüsü' },
      },
      {
        path: 'my-tasks',
        loadComponent: () =>
          import('./features/tasks/my-tasks/my-tasks.component').then(
            (m) => m.MyTasksComponent
          ),
        data: { title: 'Görevlerim', subtitle: 'Üstlendiğim Görevler' },
      },
      {
        path: 'members',
        loadComponent: () =>
          import('./features/projects/project-members/project-members.component').then(
            (m) => m.ProjectMembersComponent
          ),
        data: { title: 'Proje Üyeleri', subtitle: 'Proje Rolleri' },
      },
      {
        path: 'invitations',
        loadComponent: () =>
          import('./features/invitations/invitations.component').then(
            (m) => m.InvitationsComponent
          ),
        data: { title: 'Proje Davetleri', subtitle: 'Davet Yönetimi' },
      },
      {
        path: 'reviews',
        loadComponent: () =>
          import('./features/reviews/review-center.component').then(
            (m) => m.ReviewCenterComponent
          ),
        data: { title: 'İncelemeler', subtitle: 'Onay & Revizyon' },
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/projects/project-settings/project-settings.component').then(
            (m) => m.ProjectSettingsComponent
          ),
        data: { title: 'Proje Ayarları', subtitle: 'Yetki & İş Akışı Yapılandırması' },
      },
    ],
  },

  /* ================= Workspace Scope ================= */
  {
    path: 'workspaces/:workspaceId',
    component: WorkspaceLayoutComponent,
    canActivate: [authGuard, workspaceGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
        data: { title: 'Genel Bakış', subtitle: 'Workspace Özeti' },
      },
      {
        path: 'projects',
        loadComponent: () =>
          import('./features/projects/projects-list/projects-list.component').then(
            (m) => m.ProjectsListComponent
          ),
        data: { title: 'Projeler', subtitle: 'Workspace Projeleri' },
      },
      {
        path: 'members',
        loadComponent: () =>
          import('./features/members/members.component').then((m) => m.MembersComponent),
        data: { title: 'Üyeler', subtitle: 'Workspace Üyeliği' },
      },
      {
        path: 'invitations',
        loadComponent: () =>
          import('./features/invitations/invitations.component').then(
            (m) => m.InvitationsComponent
          ),
        data: { title: 'Davetler', subtitle: 'Workspace Davet Yönetimi' },
      },
      {
        path: 'activity',
        loadComponent: () =>
          import('./features/audit/activity-logs.component').then(
            (m) => m.ActivityLogsComponent
          ),
        data: { title: 'Aktivite Geçmişi', subtitle: 'Workspace Kayıtları' },
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/workspace/settings/workspace-settings.component').then(
            (m) => m.WorkspaceSettingsComponent
          ),
        data: { title: 'Workspace Ayarları', subtitle: 'Çalışma Alanı Yapılandırması' },
      },
    ],
  },

  { path: '', redirectTo: 'profile', pathMatch: 'full' },
  { path: '**', redirectTo: 'profile' },
];
