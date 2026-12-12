import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowRight, FolderKanban, GitBranch, Lock, LucideAngularModule, Plus } from 'lucide-angular';
import { PROJECT_ROLE_LABELS } from '../../../core/models';
import { LayoutService } from '../../../core/services/layout.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-projects-list',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './projects-list.component.html',
  styleUrl: './projects-list.component.scss',
})
export class ProjectsListComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
  private readonly layout = inject(LayoutService);

  readonly plusIcon = Plus;
  readonly folderIcon = FolderKanban;
  readonly branchIcon = GitBranch;
  readonly arrowIcon = ArrowRight;
  readonly lockIcon = Lock;
  readonly projectRoleLabels = PROJECT_ROLE_LABELS;

  readonly wsId = computed(() => this.store.activeWorkspaceId());

  readonly filteredProjects = computed(() => {
    const query = this.layout.searchQuery().trim().toLowerCase();
    return this.store
      .visibleProjects()
      .filter((p) => {
        if (!query) return true;
        return (
          p.name.toLowerCase().includes(query) ||
          p.code.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query)
        );
      })
      .map((project) => {
        const contentAccessible = this.store.isProjectContentAccessible(project.id);
        return {
          project,
          contentAccessible,
          metrics: this.store.getProjectMetrics(project.id),
          projectRole: this.store.getProjectRole(project.id),
        };
      });
  });
}
