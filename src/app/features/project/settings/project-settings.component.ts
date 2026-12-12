import { Component, computed, inject, signal } from '@angular/core';
import { LucideAngularModule, ShieldCheck, Sliders } from 'lucide-angular';
import { ProjectSettings } from '../../../core/models';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

interface SettingToggleItem {
  key: keyof ProjectSettings;
  label: string;
  description: string;
}

@Component({
  selector: 'app-project-settings',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    @if (project(); as proj) {
      <div class="settings-page">
        <div class="header-bar">
          <div>
            <h2>Proje Yapılandırması — {{ proj.name }}</h2>
            <p class="subtitle">
              Bu kurallar yalnızca <strong>{{ proj.name }}</strong> ({{ proj.code }}) projesini etkiler. Yalnızca <strong>PROJECT_ADMIN</strong> değiştirebilir.
            </p>
          </div>
          @if (savedNotice()) {
            <span class="saved-pill">Ayar güncellendi</span>
          }
        </div>

        <div class="settings-grid">
          <!-- Permissions (13 OpenAPI toggles) -->
          <section class="card settings-card">
            <div class="card-head">
              <span class="head-icon"><lucide-icon [img]="shieldIcon" [size]="17"></lucide-icon></span>
              <div>
                <h3>Yetki Kuralları (Permissions — 13 Kural)</h3>
                <p>PATCH /settings/permissions kontratına karşılık gelir.</p>
              </div>
            </div>

            <div class="toggle-list">
              @for (item of permissionToggles; track item.key) {
                <label class="toggle-row">
                  <div class="toggle-text">
                    <strong>{{ item.label }}</strong>
                    <span>{{ item.description }}</span>
                  </div>
                  <input
                    type="checkbox"
                    class="switch-input"
                    [checked]="proj.settings[item.key]"
                    [disabled]="!canEdit()"
                    (change)="onToggle(item.key, $event)"
                  />
                </label>
              }
            </div>
          </section>

          <!-- Workflow (4 OpenAPI toggles) -->
          <section class="card settings-card">
            <div class="card-head">
              <span class="head-icon"><lucide-icon [img]="slidersIcon" [size]="17"></lucide-icon></span>
              <div>
                <h3>İş Akışı Kuralları (Workflow — 4 Kural)</h3>
                <p>PATCH /settings/workflow kontratına karşılık gelir.</p>
              </div>
            </div>

            <div class="toggle-list">
              @for (item of workflowToggles; track item.key) {
                <label class="toggle-row">
                  <div class="toggle-text">
                    <strong>{{ item.label }}</strong>
                    <span>{{ item.description }}</span>
                  </div>
                  <input
                    type="checkbox"
                    class="switch-input"
                    [checked]="proj.settings[item.key]"
                    [disabled]="!canEdit()"
                    (change)="onToggle(item.key, $event)"
                  />
                </label>
              }
            </div>
          </section>
        </div>
      </div>
    }
  `,
  styles: `
    .settings-page { display: flex; flex-direction: column; gap: 18px; }
    .header-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      h2 { font-size: 19px; }
      .subtitle { margin-top: 3px; font-size: 13px; color: var(--text-secondary); }
    }
    .saved-pill {
      padding: 4px 11px;
      border-radius: var(--radius-full);
      background-color: var(--status-done-bg);
      color: var(--status-done-text);
      font-size: 12px;
      font-weight: 600;
    }
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
      align-items: start;
    }
    .settings-card { overflow: hidden; }
    .card-head {
      padding: 18px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      gap: 12px;
      h3 { font-size: 15px; }
      p { margin-top: 2px; font-size: 12px; color: var(--text-muted); }
    }
    .head-icon {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-md);
      background-color: var(--color-primary-soft);
      color: var(--color-primary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .toggle-list { display: flex; flex-direction: column; }
    .toggle-row {
      padding: 13px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      cursor: pointer;
      &:last-child { border-bottom: none; }
      &:hover { background-color: var(--bg-canvas); }
    }
    .toggle-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
      strong { font-size: 13px; font-weight: 500; color: var(--text-primary); }
      span { font-size: 11.5px; color: var(--text-muted); }
    }
    .switch-input {
      appearance: none;
      width: 40px;
      height: 22px;
      border-radius: var(--radius-full);
      background-color: var(--border-strong);
      position: relative;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color var(--transition-fast);
      &::after {
        content: '';
        position: absolute;
        top: 3px;
        left: 3px;
        width: 16px;
        height: 16px;
        border-radius: var(--radius-full);
        background-color: #ffffff;
        transition: transform var(--transition-fast);
      }
      &:checked {
        background-color: var(--color-primary);
        &::after { transform: translateX(18px); }
      }
    }
    @media (max-width: 980px) { .settings-grid { grid-template-columns: 1fr; } }
  `,
})
export class ProjectSettingsComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);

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
    this.store.updateProjectSettings(proj.id, { [key]: checked });
    this.savedNotice.set(true);
    setTimeout(() => this.savedNotice.set(false), 2000);
  }
}
