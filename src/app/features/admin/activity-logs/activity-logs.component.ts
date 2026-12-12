import { Component, inject } from '@angular/core';
import { Activity, LucideAngularModule } from 'lucide-angular';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-activity-logs',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="card logs-card">
      <div class="logs-header">
        <div>
          <h2>Aktivite Geçmişi</h2>
          <p>{{ store.activeWorkspace().name }} çalışma alanındaki görev, teslim ve ayar hareketleri.</p>
        </div>
        <span class="count-pill">{{ store.workspaceActivities().length }} kayıt</span>
      </div>

      <div class="log-list">
        @for (item of store.workspaceActivities(); track item.id) {
          @let actor = store.getUserById(item.actorId);
          <div class="log-row">
            <span class="avatar" [style.background-color]="actor?.avatarColor ?? '#4f46e5'">
              {{ actor?.avatarInitials ?? 'TF' }}
            </span>
            <div class="log-body">
              <p>
                <strong>{{ actor?.fullName ?? 'Sistem' }}</strong>
                {{ item.detail }}
              </p>
              <span class="log-meta">{{ item.action }} · {{ formatDate(item.occurredAt) }}</span>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .logs-card { overflow: hidden; }
    .logs-header {
      padding: 18px 22px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      h2 { font-size: 16px; }
      p { margin-top: 2px; font-size: 12.5px; color: var(--text-muted); }
    }
    .count-pill {
      padding: 4px 10px;
      border-radius: var(--radius-full);
      background-color: var(--bg-subtle);
      color: var(--text-secondary);
      font-size: 12px;
      font-weight: 600;
    }
    .log-row {
      padding: 14px 22px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: flex-start;
      gap: 12px;
      &:last-child { border-bottom: none; }
    }
    .avatar {
      width: 30px;
      height: 30px;
      border-radius: var(--radius-full);
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .log-body {
      display: flex;
      flex-direction: column;
      gap: 3px;
      p { font-size: 13px; color: var(--text-secondary); strong { color: var(--text-primary); } }
    }
    .log-meta { font-size: 11.5px; color: var(--text-muted); }
  `,
})
export class ActivityLogsComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly activityIcon = Activity;

  formatDate(iso: string): string {
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
