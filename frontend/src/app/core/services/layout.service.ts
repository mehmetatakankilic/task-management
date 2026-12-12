import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class LayoutService {
  /** Masaüstü sol sidebar daraltılmış mı? */
  readonly sidebarCollapsed = signal(false);

  /** Mobil/tablet görünümde sidebar çekmecesi açık mı? */
  readonly mobileSidebarOpen = signal(false);

  /** Üst navbar arama kutusu sorgusu */
  readonly searchQuery = signal('');

  toggleSidebarCollapse(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  toggleMobileSidebar(): void {
    this.mobileSidebarOpen.update((open) => !open);
  }

  closeMobileSidebar(): void {
    this.mobileSidebarOpen.set(false);
  }

  setSearchQuery(query: string): void {
    this.searchQuery.set(query);
  }
}
