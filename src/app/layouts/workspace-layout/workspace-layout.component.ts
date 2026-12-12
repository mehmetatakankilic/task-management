import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LayoutService } from '../../core/services/layout.service';
import { NavbarComponent } from '../../layout/navbar/navbar.component';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';

@Component({
  selector: 'app-workspace-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, NavbarComponent],
  template: `
    <div class="app-shell" [class.sidebar-collapsed]="layout.sidebarCollapsed()">
      <app-sidebar scope="workspace" />
      @if (layout.mobileSidebarOpen()) {
        <div class="mobile-backdrop" (click)="layout.closeMobileSidebar()" aria-hidden="true"></div>
      }
      <div class="app-main">
        <app-navbar />
        <main class="app-content">
          <div class="content-container">
            <router-outlet />
          </div>
        </main>
      </div>
    </div>
  `,
  styleUrl: '../../layout/main-layout/main-layout.component.scss',
})
export class WorkspaceLayoutComponent {
  readonly layout = inject(LayoutService);
}
