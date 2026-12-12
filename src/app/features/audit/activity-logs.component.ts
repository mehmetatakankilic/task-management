import { Component, inject } from '@angular/core';
import { Activity, LucideAngularModule } from 'lucide-angular';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-activity-logs',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './activity-logs.component.html',
  styleUrl: './activity-logs.component.scss',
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
