import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowRight, Building2, FolderKanban, LucideAngularModule, Users } from 'lucide-angular';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-platform-dashboard',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './platform-dashboard.component.html',
  styleUrl: './platform-dashboard.component.scss',
})
export class PlatformDashboardComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly wsIcon = Building2;
  readonly projIcon = FolderKanban;
  readonly usersIcon = Users;
  readonly arrowIcon = ArrowRight;
}
