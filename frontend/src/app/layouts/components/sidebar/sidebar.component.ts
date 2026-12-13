import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  Activity,
  ArrowLeft,
  Building2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  GitPullRequest,
  LayoutDashboard,
  LayoutGrid,
  Layers,
  ListTodo,
  LucideAngularModule,
  LucideIconData,
  MailPlus,
  Plus,
  Settings,
  Shield,
  Sliders,
  UserCog,
  Users,
  X,
} from 'lucide-angular';
import { AuthService } from '../../../core/services/auth.service';
import { LayoutService } from '../../../core/services/layout.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

export type SidebarScope = 'platform' | 'workspace' | 'project';

interface NavItem {
  label: string;
  route: string[];
  icon: LucideIconData;
  badge?: number;
  badgeVariant?: 'neutral' | 'warning';
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LucideAngularModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  readonly scope = input<SidebarScope>('workspace');

  readonly layout = inject(LayoutService);
  readonly store = inject(WorkspaceStoreService);
  readonly auth = inject(AuthService);
  readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);

  readonly brandIcon = Layers;
  readonly collapseIcon = ChevronLeft;
  readonly expandIcon = ChevronRight;
  readonly closeIcon = X;
  readonly backIcon = ArrowLeft;
  readonly plusIcon = Plus;
  readonly shieldIcon = Shield;

  readonly activeWorkspace = computed(() => this.store.activeWorkspace());
  readonly activeProject = computed(() => this.store.activeProject());

  readonly sectionTitle = computed(() => {
    switch (this.scope()) {
      case 'platform':
        return 'PLATFORM YÖNETİMİ';
      case 'project':
        return 'PROJE';
      default:
        return 'ÇALIŞMA ALANI';
    }
  });

  readonly primaryNav = computed<NavItem[]>(() => {
    const wsId = this.store.activeWorkspaceId();
    const projId = this.store.activeProjectId();

    if (this.scope() === 'platform') {
      return [
        { label: 'Platform Özeti', route: ['/platform', 'dashboard'], icon: LayoutDashboard },
        { label: 'Çalışma Alanları', route: ['/platform', 'workspaces'], icon: Building2 },
        { label: 'Tüm Kullanıcılar', route: ['/platform', 'users'], icon: UserCog },
      ];
    }

    if (this.scope() === 'project' && projId) {
      const hasContent = this.permissions.canAccessProjectContent(projId);
      const items: NavItem[] = [];

      if (hasContent) {
        items.push(
          {
            label: 'Genel Bakış',
            route: ['/workspaces', wsId, 'projects', projId, 'overview'],
            icon: LayoutDashboard,
          },
          {
            label: 'Görev Panosu',
            route: ['/workspaces', wsId, 'projects', projId, 'board'],
            icon: LayoutGrid,
          },
          {
            label: 'Görev Listesi',
            route: ['/workspaces', wsId, 'projects', projId, 'tasks'],
            icon: ListTodo,
          },
          {
            label: 'Görevlerim',
            route: ['/workspaces', wsId, 'projects', projId, 'my-tasks'],
            icon: CheckSquare,
            badge: this.store.myTasks().length || undefined,
            badgeVariant: 'neutral',
          }
        );
      }

      if (hasContent || this.permissions.canManageProjectMembers(projId)) {
        items.push(
          {
            label: 'Üyeler',
            route: ['/workspaces', wsId, 'projects', projId, 'members'],
            icon: Users,
          },
          {
            label: 'Davetler',
            route: ['/workspaces', wsId, 'projects', projId, 'invitations'],
            icon: MailPlus,
          }
        );
      }

      if (hasContent && this.permissions.canApproveTask(projId)) {
        items.push({
          label: 'İncelemeler',
          route: ['/workspaces', wsId, 'projects', projId, 'reviews'],
          icon: GitPullRequest,
          badge: this.store.pendingReviewTasks().length || undefined,
          badgeVariant: 'warning',
        });
      }

      if (this.permissions.canManageProjectSettings(projId)) {
        items.push({
          label: 'Proje Ayarları',
          route: ['/workspaces', wsId, 'projects', projId, 'settings'],
          icon: Sliders,
        });
      }

      return items;
    }

    // Workspace scope: if the user has no workspaces yet, only show non-workspace routes
    if (!wsId || this.store.userWorkspaces().length === 0) {
      return [
        { label: 'Profilim', route: ['/profile'], icon: UserCog },
        { label: 'Tüm Görevlerim', route: ['/my-tasks'], icon: CheckSquare },
        { label: 'Workspace Oluştur', route: ['/workspaces', 'create'], icon: Plus },
        { label: 'Davet Kodu', route: ['/invitations', 'accept'], icon: MailPlus },
      ];
    }

    const wsItems: NavItem[] = [
      { label: 'Genel Bakış', route: ['/workspaces', wsId, 'dashboard'], icon: LayoutDashboard },
      { label: 'Projeler', route: ['/workspaces', wsId, 'projects'], icon: FolderKanban },
      { label: 'Tüm Görevlerim', route: ['/my-tasks'], icon: CheckSquare },
      { label: 'Üyeler', route: ['/workspaces', wsId, 'members'], icon: Users },
    ];

    if (this.permissions.canManageWorkspaceMembers(wsId)) {
      wsItems.push({
        label: 'Davetler',
        route: ['/workspaces', wsId, 'invitations'],
        icon: MailPlus,
      });
    }

    wsItems.push({
      label: 'Aktivite Geçmişi',
      route: ['/workspaces', wsId, 'activity'],
      icon: Activity,
    });

    if (this.permissions.canManageWorkspaceSettings(wsId)) {
      wsItems.push({
        label: 'Workspace Ayarları',
        route: ['/workspaces', wsId, 'settings'],
        icon: Settings,
      });
    }

    return wsItems;
  });

  onWorkspaceChange(event: Event): void {
    const wsId = (event.target as HTMLSelectElement).value;
    this.store.setActiveWorkspace(wsId);
    this.store.setActiveProject(null);
    this.layout.closeMobileSidebar();
    this.router.navigate(['/workspaces', wsId, 'dashboard']);
  }

  onNavClick(): void {
    this.layout.closeMobileSidebar();
  }
}
