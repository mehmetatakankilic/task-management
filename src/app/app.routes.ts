import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { platformGuard, projectGuard, workspaceGuard } from './core/guards/scoped.guards';
import { AuthLayoutComponent } from './layout/auth-layout/auth-layout.component';
import { PlatformLayoutComponent } from './layouts/platform-layout/platform-layout.component';
import { ProjectLayoutComponent } from './layouts/project-layout/project-layout.component';
import { WorkspaceLayoutComponent } from './layouts/workspace-layout/workspace-layout.component';
import { PagePlaceholderComponent } from './shared/components/page-placeholder/page-placeholder.component';

export const routes: Routes = [
  /* ================= Auth Scope ================= */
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
        component: PagePlaceholderComponent,
        data: {
          title: 'Kayıt Ol',
          phase: 'Sıradaki Adım — Kayıt & Davet',
          description: 'Yeni hesap oluşturma ve ilk Workspace kurulumu ekranı.',
        },
      },
    ],
  },
  {
    path: 'invitations/:token',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        component: PagePlaceholderComponent,
        data: {
          title: 'Davet Kabulü',
          phase: 'Sıradaki Adım — Workspace Daveti',
          description: 'Davet linkiyle Workspace üyeliğini onaylama ekranı.',
        },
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
          import('./features/members/members.component').then((m) => m.MembersComponent),
        data: { title: 'Platform Kullanıcıları', subtitle: 'Hesap Yönetimi' },
      },
    ],
  },

  /* ================= Project Scope (Nested under Workspace) ================= */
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
          import('./features/developer/board/developer-board.component').then(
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
          import('./features/developer/my-tasks/my-tasks.component').then(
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
        path: 'reviews',
        loadComponent: () =>
          import('./features/admin/reviews/review-center.component').then(
            (m) => m.ReviewCenterComponent
          ),
        data: { title: 'İncelemeler', subtitle: 'Onay & Revizyon' },
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/project/settings/project-settings.component').then(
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
        path: 'projects/create',
        loadComponent: () =>
          import('./features/projects/project-create/project-create.component').then(
            (m) => m.ProjectCreateComponent
          ),
        data: { title: 'Yeni Proje', subtitle: 'Proje Oluştur' },
      },
      {
        path: 'members',
        loadComponent: () =>
          import('./features/members/members.component').then((m) => m.MembersComponent),
        data: { title: 'Üyeler', subtitle: 'Workspace Üyeliği' },
      },
      {
        path: 'activity',
        loadComponent: () =>
          import('./features/admin/activity-logs/activity-logs.component').then(
            (m) => m.ActivityLogsComponent
          ),
        data: { title: 'Aktivite Geçmişi', subtitle: 'Workspace Kayıtları' },
      },
      {
        path: 'settings',
        component: PagePlaceholderComponent,
        data: {
          title: 'Workspace Ayarları',
          subtitle: 'Çalışma Alanı Yapılandırması',
          phase: 'Workspace Yönetimi',
          description: 'Workspace adı, slug, davet politikaları ve genel ayarlar.',
        },
      },
    ],
  },

  { path: '', redirectTo: 'workspaces/ws-1/dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'workspaces/ws-1/dashboard' },
];
