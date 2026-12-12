import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowRight, Building2, FolderKanban, LucideAngularModule, Users } from 'lucide-angular';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-platform-dashboard',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="platform-page">
      <section class="stats-grid">
        <div class="card stat-card">
          <span class="label">Toplam Workspace</span>
          <strong>{{ store.workspaces().length }}</strong>
        </div>
        <div class="card stat-card">
          <span class="label">Toplam Proje</span>
          <strong>{{ store.projects().length }}</strong>
        </div>
        <div class="card stat-card">
          <span class="label">Kayıtlı Kullanıcı</span>
          <strong>{{ store.users().length }}</strong>
        </div>
        <div class="card stat-card">
          <span class="label">Toplam Görev</span>
          <strong>{{ store.tasks().length }}</strong>
        </div>
      </section>

      <section class="card list-card">
        <div class="panel-header">
          <h3>Platformdaki Çalışma Alanları</h3>
        </div>
        @for (ws of store.workspaces(); track ws.id) {
          <div class="ws-row">
            <span class="ws-dot" [style.background-color]="ws.color"></span>
            <div class="ws-info">
              <strong>{{ ws.name }}</strong>
              <span>{{ ws.description }}</span>
            </div>
            <span class="slug">{{ ws.slug }}</span>
            <a class="btn btn-secondary sm" [routerLink]="['/workspaces', ws.id, 'dashboard']">
              <span>Workspace'i Aç</span>
              <lucide-icon [img]="arrowIcon" [size]="13"></lucide-icon>
            </a>
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .platform-page { display: flex; flex-direction: column; gap: 18px; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .stat-card {
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      .label { font-size: 12.5px; color: var(--text-secondary); }
      strong { font-size: 26px; font-weight: 700; }
    }
    .panel-header { padding: 16px 20px; border-bottom: 1px solid var(--border-subtle); h3 { font-size: 15px; } }
    .ws-row {
      padding: 15px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      gap: 14px;
      &:last-child { border-bottom: none; }
    }
    .ws-dot { width: 10px; height: 10px; border-radius: var(--radius-full); flex-shrink: 0; }
    .ws-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      strong { font-size: 14px; }
      span { font-size: 12px; color: var(--text-muted); }
    }
    .slug { font-family: monospace; font-size: 12px; color: var(--text-muted); }
    .btn.sm { height: 30px; font-size: 12px; }
    @media (max-width: 900px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
  `,
})
export class PlatformDashboardComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly wsIcon = Building2;
  readonly projIcon = FolderKanban;
  readonly usersIcon = Users;
  readonly arrowIcon = ArrowRight;
}
