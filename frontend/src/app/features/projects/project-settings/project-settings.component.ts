import { Component, computed, inject, signal } from '@angular/core';
import { LucideAngularModule, ShieldCheck, Sliders } from 'lucide-angular';
import { ProjectApiService } from '../../../core/api';
import { ProjectSettings } from '../../../core/models';
import { ApiSyncService } from '../../../core/services/api-sync.service';
import { AuthService } from '../../../core/services/auth.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

interface SettingToggleItem {
  key: keyof ProjectSettings;
  label: string;
  description: string;
}

const WORKFLOW_KEYS = new Set<keyof ProjectSettings>([
  'requireBranch',
  'requireMergeRequest',
  'reviewRequired',
  'submissionNotesRequired',
  'allowDeveloperClaim',
  'allowDeveloperRelease',
  'allowDeveloperViewOthers',
]);

@Component({
  selector: 'app-project-settings',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './project-settings.component.html',
  styleUrl: './project-settings.component.scss',
})
export class ProjectSettingsComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
  private readonly auth = inject(AuthService);
  private readonly projectApi = inject(ProjectApiService);
  private readonly apiSync = inject(ApiSyncService);

  readonly shieldIcon = ShieldCheck;
  readonly slidersIcon = Sliders;
  readonly savedNotice = signal(false);

  readonly project = computed(() => this.store.activeProject());
  readonly canEdit = computed(() =>
    this.permissions.canManageProjectSettings(this.project()?.id)
  );

  readonly permissionToggles: SettingToggleItem[] = [
    { key: 'allowManagerInvite', label: 'Proje Yöneticisi dış davet gönderebilir', description: 'PROJECT_MANAGER (DEVELOPER/VIEWER ile sınırlı)' },
    { key: 'allowTechLeadInvite', label: 'Teknik Lider dış davet gönderebilir', description: 'TECH_LEAD (DEVELOPER/VIEWER ile sınırlı — AD-03)' },
    { key: 'allowManagerAddMember', label: 'Proje Yöneticisi üye ekleyebilir', description: 'Mevcut Workspace üyelerini projeye dahil edebilir' },
    { key: 'allowTechLeadAddMember', label: 'Teknik Lider üye ekleyebilir', description: 'Mevcut Workspace üyelerini projeye dahil edebilir' },
    { key: 'allowDeveloperCreateTask', label: 'Geliştirici görev oluşturabilir', description: 'DEVELOPER rolü yeni görev açabilir' },
    { key: 'allowAdminWork', label: 'Proje Yöneticisi (Admin) görev üstlenebilir', description: 'PROJECT_ADMIN rolü görev alıp teslim edebilir' },
    { key: 'allowManagerWork', label: 'Proje Yöneticisi görev üstlenebilir', description: 'PROJECT_MANAGER rolü görev alıp teslim edebilir' },
    { key: 'allowTechLeadWork', label: 'Teknik Lider görev üstlenebilir', description: 'TECH_LEAD rolü görev alıp teslim edebilir' },
    { key: 'allowTechLeadReview', label: 'Teknik Lider görev onaylayabilir', description: 'İnceleme kuyruğunda onay/revizyon verebilir' },
    { key: 'allowTechLeadAuditView', label: 'Teknik Lider proje denetim kaydını görebilir', description: 'Proje audit loglarına okuma erişimi' },
    { key: 'allowDeveloperClaim', label: 'Geliştirici boştaki görevi üstlenebilir', description: 'Atanmamış TODO görevlerini havuzdan alabilir' },
    { key: 'allowDeveloperRelease', label: 'Geliştirici görevini bırakabilir', description: 'IN_PROGRESS görevi tekrar TODO havuzuna bırakabilir' },
    { key: 'allowDeveloperViewOthers', label: 'Geliştirici diğer görevleri görebilir', description: 'Kapalıysa yalnızca kendi ve boştaki görevleri görür' },
  ];

  readonly workflowToggles: SettingToggleItem[] = [
    { key: 'reviewRequired', label: 'Görev tamamlamak için onay zorunlu', description: 'Kapalıysa teslim edilen görev AUTO_COMPLETED ile DONE olur' },
    { key: 'submissionNotesRequired', label: 'Teslim notu zorunlu', description: 'Kontrole gönderirken teslim açıklaması girilmesini zorunlu kılar' },
    { key: 'requireBranch', label: 'Branch bilgisi zorunlu (Yazılım)', description: 'SOFTWARE görevlerde sourceBranch zorunlu olur' },
    { key: 'requireMergeRequest', label: 'Merge Request bağlantısı zorunlu (Yazılım)', description: 'SOFTWARE görevlerde geçerli MR/PR URL zorunlu olur' },
  ];

  onToggle(key: keyof ProjectSettings, event: Event): void {
    const proj = this.project();
    if (!proj) return;
    const checked = (event.target as HTMLInputElement).checked;

    if (this.auth.apiMode()) {
      const req$ = WORKFLOW_KEYS.has(key)
        ? this.projectApi.updateWorkflowSettings(proj.workspaceId, proj.id, { [key]: checked })
        : this.projectApi.updatePermissionSettings(proj.workspaceId, proj.id, { [key]: checked });
      req$.subscribe({
        next: () => {
          this.apiSync.syncProject(proj.workspaceId, proj.id).subscribe();
          this.savedNotice.set(true);
          setTimeout(() => this.savedNotice.set(false), 2000);
        },
      });
      return;
    }

    this.store.updateProjectSettings(proj.id, { [key]: checked });
    this.savedNotice.set(true);
    setTimeout(() => this.savedNotice.set(false), 2000);
  }
}
