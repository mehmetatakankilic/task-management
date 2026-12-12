import { Injectable, computed, inject } from '@angular/core';
import {
  DEFAULT_PROJECT_SETTINGS,
  PROJECT_ROLE_LABELS,
  ProjectRole,
  SubmissionStatus,
  WORKSPACE_ROLE_LABELS,
  WorkspaceRole,
} from '../models';
import { AuthService } from './auth.service';
import { WorkspaceStoreService } from './workspace-store.service';

/**
 * docs/09-rbac-permission-matrix.md ile birebir uyumlu Scoped RBAC yetki servisi.
 * - Roller kapsamlar arası otomatik taşınmaz (AD-01: Workspace OWNER/ADMIN != Proje içeriği).
 * - Kendi teslimini onaylama/revizyon yasaktır (ST-05).
 */
@Injectable({
  providedIn: 'root',
})
export class PermissionService {
  private readonly auth = inject(AuthService);
  private readonly store = inject(WorkspaceStoreService);

  readonly isPlatformAdmin = computed(() => this.auth.isPlatformAdmin());

  readonly activeWorkspaceRole = computed(() =>
    this.store.getWorkspaceRole(this.store.activeWorkspaceId())
  );

  readonly activeProjectRole = computed(() =>
    this.store.getProjectRole(this.store.activeProjectId() ?? undefined)
  );

  readonly activeRoleLabel = computed(() => {
    const pRole = this.activeProjectRole();
    if (pRole) return PROJECT_ROLE_LABELS[pRole];
    const wsRole = this.activeWorkspaceRole();
    if (wsRole) return WORKSPACE_ROLE_LABELS[wsRole];
    return this.isPlatformAdmin() ? 'Platform Yöneticisi' : 'Kullanıcı';
  });

  /* ================= Workspace Scope ================= */

  isWorkspaceAdminOrOwner(workspaceId?: string): boolean {
    const role = this.store.getWorkspaceRole(workspaceId);
    return role === WorkspaceRole.OWNER || role === WorkspaceRole.ADMIN;
  }

  canManageWorkspaceMembers(workspaceId?: string): boolean {
    return this.isWorkspaceAdminOrOwner(workspaceId);
  }

  canCreateProject(workspaceId?: string): boolean {
    return this.isWorkspaceAdminOrOwner(workspaceId);
  }

  canManageWorkspaceSettings(workspaceId?: string): boolean {
    return this.isWorkspaceAdminOrOwner(workspaceId);
  }

  canTransferWorkspaceOwnership(workspaceId?: string): boolean {
    return this.store.getWorkspaceRole(workspaceId) === WorkspaceRole.OWNER;
  }

  /* ================= Project Scope (AD-01 + 17 ProjectSettings Toggles) ================= */

  canAccessProjectContent(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return false;
    return this.store.isProjectContentAccessible(pid);
  }

  /** PROJECT_SETTINGS_UPDATE & PROJECT_PERMISSIONS_UPDATE — Sadece PROJECT_ADMIN (docs/09) */
  canManageProjectSettings(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return false;
    return this.store.getProjectRole(pid) === ProjectRole.PROJECT_ADMIN;
  }

  /** Workspace OWNER/ADMIN (metadata yönetimi) + PROJECT_ADMIN + (K: PM / TL) */
  canManageProjectMembers(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return false;
    const proj = this.store.getProjectById(pid);
    if (!proj) return false;
    if (this.isWorkspaceAdminOrOwner(proj.workspaceId)) return true;
    const pRole = this.store.getProjectRole(pid);
    if (pRole === ProjectRole.PROJECT_ADMIN) return true;
    if (pRole === ProjectRole.PROJECT_MANAGER) return proj.settings.allowManagerAddMember;
    if (pRole === ProjectRole.TECH_LEAD) return proj.settings.allowTechLeadAddMember;
    return false;
  }

  canCreateTask(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return false;
    const proj = this.store.getProjectById(pid);
    if (!proj) return false;
    const pRole = this.store.getProjectRole(pid);
    if (
      pRole === ProjectRole.PROJECT_ADMIN ||
      pRole === ProjectRole.PROJECT_MANAGER ||
      pRole === ProjectRole.TECH_LEAD
    ) {
      return true;
    }
    if (pRole === ProjectRole.DEVELOPER) return proj.settings.allowDeveloperCreateTask;
    return false;
  }

  canAssignTask(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return false;
    const pRole = this.store.getProjectRole(pid);
    return (
      pRole === ProjectRole.PROJECT_ADMIN ||
      pRole === ProjectRole.PROJECT_MANAGER ||
      pRole === ProjectRole.TECH_LEAD
    );
  }

  /** Geliştirme / görev üstlenme-başlatma-teslim yetkisi (allowAdminWork/ManagerWork/TechLeadWork) */
  canWorkOnProjectTasks(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return false;
    const proj = this.store.getProjectById(pid);
    const settings = proj?.settings ?? DEFAULT_PROJECT_SETTINGS;
    const pRole = this.store.getProjectRole(pid);
    if (pRole === ProjectRole.DEVELOPER) return true;
    if (pRole === ProjectRole.PROJECT_ADMIN) return settings.allowAdminWork;
    if (pRole === ProjectRole.PROJECT_MANAGER) return settings.allowManagerWork;
    if (pRole === ProjectRole.TECH_LEAD) return settings.allowTechLeadWork;
    return false;
  }

  canClaimTask(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return false;
    const proj = this.store.getProjectById(pid);
    const settings = proj?.settings ?? DEFAULT_PROJECT_SETTINGS;
    const pRole = this.store.getProjectRole(pid);
    if (pRole === ProjectRole.DEVELOPER) return settings.allowDeveloperClaim;
    return this.canWorkOnProjectTasks(pid);
  }

  canReleaseTask(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return false;
    const proj = this.store.getProjectById(pid);
    if (!proj) return false;
    const pRole = this.store.getProjectRole(pid);
    if (
      pRole === ProjectRole.PROJECT_ADMIN ||
      pRole === ProjectRole.PROJECT_MANAGER ||
      pRole === ProjectRole.TECH_LEAD
    ) {
      return true;
    }
    if (pRole === ProjectRole.DEVELOPER) return proj.settings.allowDeveloperRelease;
    return false;
  }

  canApproveTask(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return false;
    const proj = this.store.getProjectById(pid);
    if (!proj) return false;
    const pRole = this.store.getProjectRole(pid);
    if (pRole === ProjectRole.PROJECT_ADMIN || pRole === ProjectRole.PROJECT_MANAGER) return true;
    if (pRole === ProjectRole.TECH_LEAD) return proj.settings.allowTechLeadReview;
    return false;
  }

  /** ST-05: Yetkili inceleyici olmalı VE teslimi yapan kişi kendisi olmamalı */
  canDecideTaskReview(taskId: string): boolean {
    const task = this.store.getTaskById(taskId);
    if (!task || !this.canApproveTask(task.projectId)) return false;
    const pendingSub = this.store
      .getTaskSubmissions(taskId)
      .find((s) => s.status === SubmissionStatus.PENDING_REVIEW);
    if (!pendingSub) return false;
    return pendingSub.submittedById !== this.auth.currentUser().id;
  }

  canViewOtherTasks(projectId?: string): boolean {
    const pid = projectId ?? this.store.activeProjectId();
    if (!pid) return true;
    const proj = this.store.getProjectById(pid);
    if (!proj) return true;
    const pRole = this.store.getProjectRole(pid);
    if (pRole !== ProjectRole.DEVELOPER) return true;
    return proj.settings.allowDeveloperViewOthers;
  }
}
