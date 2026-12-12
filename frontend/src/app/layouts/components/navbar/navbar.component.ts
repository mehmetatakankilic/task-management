import { Component, DestroyRef, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import {
  ArrowLeftRight,
  ChevronDown,
  LogOut,
  LucideAngularModule,
  Menu,
  Moon,
  Search,
  Sun,
} from 'lucide-angular';
import { AuthService } from '../../../core/services/auth.service';
import { LayoutService } from '../../../core/services/layout.service';
import { PermissionService } from '../../../core/services/permission.service';
import { ThemeService } from '../../../core/services/theme.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
})
export class NavbarComponent {
  readonly layout = inject(LayoutService);
  readonly auth = inject(AuthService);
  readonly permissions = inject(PermissionService);
  readonly theme = inject(ThemeService);
  readonly store = inject(WorkspaceStoreService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly menuIcon = Menu;
  readonly searchIcon = Search;
  readonly chevronDownIcon = ChevronDown;
  readonly logOutIcon = LogOut;
  readonly sunIcon = Sun;
  readonly moonIcon = Moon;
  readonly switchIcon = ArrowLeftRight;

  readonly quickSwitchUsers = this.store.users().slice(0, 4);

  readonly pageTitle = signal('Genel Bakış');
  readonly pageSubtitle = signal<string | null>(null);
  readonly userMenuOpen = signal(false);

  constructor() {
    this.syncRouteMetadata();
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.syncRouteMetadata();
        this.closeMenus();
      });
  }

  onSearchInput(event: Event): void {
    this.layout.setSearchQuery((event.target as HTMLInputElement).value);
  }

  toggleUserMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.userMenuOpen.update((open) => !open);
  }

  switchDemoUser(userId: string): void {
    this.auth.loginAs(userId, this.store.users());
    const defaultWs = this.store.getDefaultWorkspaceId();
    this.store.setActiveWorkspace(defaultWs);
    this.store.setActiveProject(null);
    this.closeMenus();
    this.router.navigate(['/workspaces', defaultWs, 'dashboard']);
  }

  logout(): void {
    this.auth.logout();
    this.closeMenus();
    this.router.navigateByUrl('/login');
  }

  closeMenus(): void {
    this.userMenuOpen.set(false);
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeMenus();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closeMenus();
  }

  private syncRouteMetadata(): void {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    const data = route?.data ?? {};
    this.pageTitle.set(data['title'] ?? 'Genel Bakış');
    this.pageSubtitle.set(data['subtitle'] ?? null);
  }
}
