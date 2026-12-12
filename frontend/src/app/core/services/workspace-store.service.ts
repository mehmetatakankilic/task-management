import { Injectable, computed, inject, signal } from '@angular/core';
import {
  ALLOWED_TASK_STATUS_TRANSITIONS,
  AccountStatus,
  Activity,
  AuditScope,
  DEFAULT_PROJECT_SETTINGS,
  DeliveryStatus,
  Invitation,
  InvitationScope,
  InvitationStatus,
  MembershipStatus,
  PlatformRole,
  ProgressNote,
  Project,
  ProjectMember,
  ProjectRole,
  ProjectSettings,
  ReviewDecision,
  SubmissionStatus,
  Task,
  TaskPriority,
  TaskReview,
  TaskStatus,
  TaskSubmission,
  TaskType,
  User,
  Workspace,
  WorkspaceMember,
  WorkspaceRole,
  WorkspaceSettings,
} from '../models';
import {
  MOCK_ACTIVITIES,
  MOCK_INVITATIONS,
  MOCK_PROJECTS,
  MOCK_PROJECT_MEMBERS,
  MOCK_REVIEWS,
  MOCK_SUBMISSIONS,
  MOCK_TASKS,
  MOCK_USERS,
  MOCK_WORKSPACES,
  MOCK_WORKSPACE_MEMBERS,
} from '../../mocks';
import { AuthService } from './auth.service';
import { LayoutService } from './layout.service';

@Injectable({
  providedIn: 'root',
})
export class WorkspaceStoreService {
  private readonly auth = inject(AuthService);
  private readonly layout = inject(LayoutService);

  readonly users = signal<User[]>(MOCK_USERS);
  readonly workspaces = signal<Workspace[]>(MOCK_WORKSPACES);
  readonly workspaceMembers = signal<WorkspaceMember[]>(MOCK_WORKSPACE_MEMBERS);
  readonly invitations = signal<Invitation[]>(MOCK_INVITATIONS);
  readonly projects = signal<Project[]>(MOCK_PROJECTS);
  readonly projectMembers = signal<ProjectMember[]>(MOCK_PROJECT_MEMBERS);
  readonly tasks = signal<Task[]>(MOCK_TASKS);
  readonly submissions = signal<TaskSubmission[]>(MOCK_SUBMISSIONS);
  readonly reviews = signal<TaskReview[]>(MOCK_REVIEWS);
  readonly activities = signal<Activity[]>(MOCK_ACTIVITIES);

  readonly activeWorkspaceId = signal<string>(MOCK_WORKSPACES[0].id);
  readonly activeProjectId = signal<string | null>(null);

  /** Kullanıcının aktif üyesi olduğu Workspace'ler (PLATFORM_ADMIN sadece metadata görür) */
  readonly userWorkspaces = computed(() => {
    const uid = this.auth.currentUser().id;
    const allowed = new Set(
      this.workspaceMembers()
        .filter((wm) => wm.userId === uid && wm.status === MembershipStatus.ACTIVE)
        .map((wm) => wm.workspaceId)
    );
    return this.workspaces().filter((w) => allowed.has(w.id));
  });

  readonly activeWorkspace = computed(
    () =>
      this.workspaces().find((w) => w.id === this.activeWorkspaceId()) ??
      this.userWorkspaces()[0] ??
      this.workspaces()[0]
  );

  readonly activeProject = computed(() => {
    const pid = this.activeProjectId();
    return pid ? this.getProjectById(pid) : undefined;
  });

  getWorkspaceRole(workspaceId?: string, userId?: string): WorkspaceRole | null {
    const wsId = workspaceId ?? this.activeWorkspaceId();
    const uid = userId ?? this.auth.currentUser().id;
    const found = this.workspaceMembers().find(
      (wm) =>
        wm.workspaceId === wsId &&
        wm.userId === uid &&
        wm.status === MembershipStatus.ACTIVE
    );
    return found?.role ?? null;
  }

  getProjectRole(projectId?: string, userId?: string): ProjectRole | null {
    const pid = projectId ?? this.activeProjectId();
    if (!pid) return null;
    const uid = userId ?? this.auth.currentUser().id;
    const found = this.projectMembers().find(
      (pm) =>
        pm.projectId === pid &&
        pm.userId === uid &&
        pm.status === MembershipStatus.ACTIVE
    );
    return found?.role ?? null;
  }

  /** AD-01: Proje içeriğine (görevler, teslimler, ayarlar) yalnızca aktif proje üyeleri erişebilir */
  isProjectContentAccessible(projectId: string, userId?: string): boolean {
    return this.getProjectRole(projectId, userId) !== null;
  }

  /**
   * Aktif Workspace projeleri:
   * - Workspace OWNER/ADMIN tüm projeleri listeler (ancak üye olmadıklarında contentAccessible = false!)
   * - Workspace MEMBER yalnızca aktif üyesi olduğu projeleri görür.
   */
  readonly visibleProjects = computed(() => {
    const wsId = this.activeWorkspaceId();
    const wsProjects = this.projects().filter((p) => p.workspaceId === wsId);
    const wsRole = this.getWorkspaceRole(wsId);

    if (wsRole === WorkspaceRole.OWNER || wsRole === WorkspaceRole.ADMIN) {
      return wsProjects;
    }

    const uid = this.auth.currentUser().id;
    const memberProjectIds = new Set(
      this.projectMembers()
        .filter((pm) => pm.userId === uid && pm.status === MembershipStatus.ACTIVE)
        .map((pm) => pm.projectId)
    );
    return wsProjects.filter((p) => memberProjectIds.has(p.id));
  });

  readonly contentAccessibleProjects = computed(() =>
    this.visibleProjects().filter((p) => this.isProjectContentAccessible(p.id))
  );

  readonly workspaceUsers = computed(() => {
    const wsId = this.activeWorkspaceId();
    return this.workspaceMembers()
      .filter((wm) => wm.workspaceId === wsId && wm.status === MembershipStatus.ACTIVE)
      .map((wm) => {
        const user = this.getUserById(wm.userId);
        return user ? { ...wm, user } : null;
      })
      .filter((x): x is WorkspaceMember & { user: User } => x !== null);
  });

  readonly workspaceTasks = computed(() => {
    const accessibleIds = new Set(this.contentAccessibleProjects().map((p) => p.id));
    return this.tasks().filter((t) => accessibleIds.has(t.projectId));
  });

  readonly myTasks = computed(() => {
    const uid = this.auth.currentUser().id;
    const pid = this.activeProjectId();
    return this.workspaceTasks().filter(
      (t) => t.assigneeId === uid && t.status !== TaskStatus.DONE && (!pid || t.projectId === pid)
    );
  });

  /** Cross-project kişisel görevler (GET /me/tasks karşılığı) */
  readonly allMyAccessibleTasks = computed(() => {
    const uid = this.auth.currentUser().id;
    const myProjectIds = new Set(
      this.projectMembers()
        .filter((pm) => pm.userId === uid && pm.status === MembershipStatus.ACTIVE)
        .map((pm) => pm.projectId)
    );
    return this.tasks().filter((t) => myProjectIds.has(t.projectId) && t.assigneeId === uid);
  });

  readonly pendingReviewTasks = computed(() => {
    const pid = this.activeProjectId();
    return this.workspaceTasks().filter(
      (t) => t.status === TaskStatus.IN_REVIEW && (!pid || t.projectId === pid)
    );
  });

  readonly workspaceActivities = computed(() => {
    const wsId = this.activeWorkspaceId();
    return this.activities().filter((a) => a.workspaceId === wsId);
  });

  setActiveWorkspace(workspaceId: string): void {
    if (this.activeWorkspaceId() !== workspaceId) {
      this.activeWorkspaceId.set(workspaceId);
      this.layout.setSearchQuery(''); // NFR-030 scope isolation reset
    }
  }

  setActiveProject(projectId: string | null): void {
    if (this.activeProjectId() !== projectId) {
      this.activeProjectId.set(projectId);
      this.layout.setSearchQuery(''); // NFR-030 scope isolation reset
    }
    if (projectId) {
      const proj = this.getProjectById(projectId);
      if (proj && proj.workspaceId !== this.activeWorkspaceId()) {
        this.activeWorkspaceId.set(proj.workspaceId);
      }
    }
  }

  getDefaultWorkspaceId(): string {
    return this.userWorkspaces()[0]?.id ?? this.workspaces()[0].id;
  }

  getUserById(id?: string | null): User | undefined {
    if (!id) return undefined;
    return this.users().find((u) => u.id === id);
  }

  getWorkspaceById(id?: string | null): Workspace | undefined {
    if (!id) return undefined;
    return this.workspaces().find((w) => w.id === id);
  }

  getProjectById(id?: string | null): Project | undefined {
    if (!id) return undefined;
    return this.projects().find((p) => p.id === id);
  }

  getTaskById(id?: string | null): Task | undefined {
    if (!id) return undefined;
    return this.tasks().find((t) => t.id === id);
  }

  getProjectMembers(projectId: string): Array<ProjectMember & { user: User }> {
    return this.projectMembers()
      .filter((pm) => pm.projectId === projectId && pm.status === MembershipStatus.ACTIVE)
      .map((pm) => {
        const user = this.getUserById(pm.userId);
        return user ? { ...pm, user } : null;
      })
      .filter((item): item is ProjectMember & { user: User } => item !== null);
  }

  getTasksByProject(projectId: string): Task[] {
    return this.tasks().filter((t) => t.projectId === projectId);
  }

  getTaskSubmissions(taskId: string): TaskSubmission[] {
    return this.submissions()
      .filter((s) => s.taskId === taskId)
      .sort((a, b) => b.attemptNumber - a.attemptNumber);
  }

  getTaskReviews(taskId: string): TaskReview[] {
    return this.reviews().filter((r) => r.taskId === taskId);
  }

  getTaskActivities(taskId: string): Activity[] {
    return this.activities().filter((a) => a.taskId === taskId);
  }

  getProjectMetrics(projectId: string) {
    const members = this.projectMembers().filter(
      (pm) => pm.projectId === projectId && pm.status === MembershipStatus.ACTIVE
    );
    const list = this.getTasksByProject(projectId);
    const uid = this.auth.currentUser().id;
    const done = list.filter((t) => t.status === TaskStatus.DONE).length;
    return {
      members: members.length,
      developers: members.filter((m) => m.role === ProjectRole.DEVELOPER).length,
      total: list.length,
      todo: list.filter((t) => t.status === TaskStatus.TODO).length,
      available: list.filter((t) => t.status === TaskStatus.TODO && !t.assigneeId).length,
      inProgress: list.filter((t) => t.status === TaskStatus.IN_PROGRESS).length,
      inReview: list.filter((t) => t.status === TaskStatus.IN_REVIEW).length,
      done,
      myTasks: list.filter((t) => t.assigneeId === uid && t.status !== TaskStatus.DONE).length,
      percent: list.length === 0 ? 0 : Math.round((done / list.length) * 100),
    };
  }

  canTransition(from: TaskStatus, to: TaskStatus): boolean {
    if (from === to) return true;
    return ALLOWED_TASK_STATUS_TRANSITIONS[from].includes(to);
  }

  /* ================= Workspace & Account Mutations ================= */

  createWorkspace(input: { name: string; description: string; color: string }): Workspace {
    const now = new Date().toISOString();
    const slug = input.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created: Workspace = {
      id: `ws-${Date.now()}`,
      name: input.name.trim(),
      slug,
      description: input.description.trim(),
      color: input.color,
      ownerId: this.auth.currentUser().id,
      settings: { name: input.name.trim(), allowExternalProjectInvitations: false },
      createdAt: now,
      updatedAt: now,
    };
    this.workspaces.update((list) => [...list, created]);
    this.workspaceMembers.update((list) => [
      ...list,
      {
        id: `wm-${Date.now()}`,
        workspaceId: created.id,
        userId: this.auth.currentUser().id,
        role: WorkspaceRole.OWNER,
        status: MembershipStatus.ACTIVE,
        joinedAt: now,
        removedAt: null,
      },
    ]);
    this.activeWorkspaceId.set(created.id);
    return created;
  }

  updateWorkspaceSettings(workspaceId: string, patch: Partial<WorkspaceSettings>): void {
    const now = new Date().toISOString();
    this.workspaces.update((list) =>
      list.map((w) =>
        w.id === workspaceId
          ? {
              ...w,
              name: patch.name?.trim() || w.name,
              settings: { ...w.settings, ...patch, name: patch.name?.trim() || w.settings.name },
              updatedAt: now,
            }
          : w
      )
    );
  }

  addWorkspaceMember(input: {
    workspaceId: string;
    fullName: string;
    email: string;
    title: string;
    role: WorkspaceRole;
  }): User {
    const now = new Date().toISOString();
    const parts = input.fullName.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : input.fullName.slice(0, 2).toUpperCase();
    const palette = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
    const user: User = {
      id: `usr-${Date.now()}`,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      title: input.title.trim(),
      status: AccountStatus.ACTIVE,
      platformRole: PlatformRole.USER,
      emailVerifiedAt: now,
      avatarInitials: initials,
      avatarColor: palette[this.users().length % palette.length],
      createdAt: now,
      updatedAt: now,
    };
    this.users.update((list) => [user, ...list]);
    this.workspaceMembers.update((list) => [
      ...list,
      {
        id: `wm-${Date.now()}`,
        workspaceId: input.workspaceId,
        userId: user.id,
        role: input.role,
        status: MembershipStatus.ACTIVE,
        joinedAt: now,
        removedAt: null,
      },
    ]);
    return user;
  }

  updateWorkspaceMemberRole(workspaceId: string, userId: string, role: WorkspaceRole): void {
    this.workspaceMembers.update((list) =>
      list.map((wm) =>
        wm.workspaceId === workspaceId &&
        wm.userId === userId &&
        wm.status === MembershipStatus.ACTIVE
          ? { ...wm, role }
          : wm
      )
    );
  }

  /** Sahiplik devri (OWNER -> hedef aktif üye) */
  transferWorkspaceOwnership(
    workspaceId: string,
    targetUserId: string
  ): { ok: boolean; error?: string } {
    const uid = this.auth.currentUser().id;
    if (this.getWorkspaceRole(workspaceId, uid) !== WorkspaceRole.OWNER) {
      return { ok: false, error: 'Sahiplik devri yalnızca mevcut Workspace Sahibi tarafından yapılabilir.' };
    }
    if (targetUserId === uid) {
      return { ok: false, error: 'Zaten bu Workspace’in sahibisiniz.' };
    }
    const targetMember = this.workspaceMembers().find(
      (wm) =>
        wm.workspaceId === workspaceId &&
        wm.userId === targetUserId &&
        wm.status === MembershipStatus.ACTIVE
    );
    if (!targetMember) {
      return { ok: false, error: 'Hedef kullanıcı aktif Workspace üyesi değil.' };
    }

    const now = new Date().toISOString();
    this.workspaceMembers.update((list) =>
      list.map((wm) => {
        if (wm.workspaceId !== workspaceId || wm.status !== MembershipStatus.ACTIVE) return wm;
        if (wm.userId === uid) return { ...wm, role: WorkspaceRole.ADMIN };
        if (wm.userId === targetUserId) return { ...wm, role: WorkspaceRole.OWNER };
        return wm;
      })
    );
    this.workspaces.update((list) =>
      list.map((w) => (w.id === workspaceId ? { ...w, ownerId: targetUserId, updatedAt: now } : w))
    );
    this.logActivity(
      AuditScope.WORKSPACE,
      workspaceId,
      null,
      null,
      'WORKSPACE_OWNERSHIP_TRANSFERRED',
      'WORKSPACE',
      workspaceId,
      `Workspace sahipliğini ${this.getUserById(targetUserId)?.fullName ?? targetUserId} kullanıcısına devretti.`
    );
    return { ok: true };
  }

  /** Workspace'ten ayrılma (son OWNER engellenir; proje üyelikleri de REMOVED olur — ST-10) */
  leaveWorkspace(workspaceId: string): { ok: boolean; error?: string } {
    const uid = this.auth.currentUser().id;
    const role = this.getWorkspaceRole(workspaceId, uid);
    if (!role) return { ok: false, error: 'Bu Workspace’in üyesi değilsiniz.' };
    if (role === WorkspaceRole.OWNER) {
      const ownerCount = this.workspaceMembers().filter(
        (wm) =>
          wm.workspaceId === workspaceId &&
          wm.status === MembershipStatus.ACTIVE &&
          wm.role === WorkspaceRole.OWNER
      ).length;
      if (ownerCount <= 1) {
        return {
          ok: false,
          error: 'Son Workspace Sahibi ayrılmadan önce sahipliği başka bir üyeye devretmelidir.',
        };
      }
    }

    const now = new Date().toISOString();
    this.workspaceMembers.update((list) =>
      list.map((wm) =>
        wm.workspaceId === workspaceId && wm.userId === uid && wm.status === MembershipStatus.ACTIVE
          ? { ...wm, status: MembershipStatus.REMOVED, removedAt: now }
          : wm
      )
    );
    this.projectMembers.update((list) =>
      list.map((pm) =>
        pm.workspaceId === workspaceId && pm.userId === uid && pm.status === MembershipStatus.ACTIVE
          ? { ...pm, status: MembershipStatus.REMOVED, removedAt: now }
          : pm
      )
    );
    return { ok: true };
  }

  /* ================= Invitations (docs/08 SM-G02, docs/12 SD-06/07) ================= */

  getInvitations(workspaceId: string, projectId?: string | null): Invitation[] {
    return this.invitations().filter((inv) => {
      if (inv.workspaceId !== workspaceId) return false;
      if (projectId) return inv.scope === InvitationScope.PROJECT && inv.projectId === projectId;
      return inv.scope === InvitationScope.WORKSPACE;
    });
  }

  issueInvitation(input: {
    workspaceId: string;
    projectId: string | null;
    scope: InvitationScope;
    email: string;
    workspaceRole: WorkspaceRole | null;
    projectRole: ProjectRole | null;
  }): { ok: boolean; invitation?: Invitation; error?: string } {
    const email = input.email.trim().toLowerCase();
    if (!email) return { ok: false, error: 'Geçerli bir e-posta adresi girin.' };

    const inviterWm = this.workspaceMembers().find(
      (wm) =>
        wm.workspaceId === input.workspaceId &&
        wm.userId === this.auth.currentUser().id &&
        wm.status === MembershipStatus.ACTIVE
    );
    const now = new Date();
    const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const created: Invitation = {
      id: `inv-${Date.now()}`,
      workspaceId: input.workspaceId,
      projectId: input.projectId,
      scope: input.scope,
      email,
      workspaceRole: input.workspaceRole,
      projectRole: input.projectRole,
      invitedByMemberId: inviterWm?.id ?? 'wm-1',
      status: InvitationStatus.PENDING,
      deliveryStatus: DeliveryStatus.SENT,
      token: `inv-${Math.random().toString(36).slice(2, 10)}`,
      expiresAt: expires.toISOString(),
      createdAt: now.toISOString(),
      acceptedAt: null,
      revokedAt: null,
    };
    this.invitations.update((list) => [created, ...list]);
    this.logActivity(
      input.projectId ? AuditScope.PROJECT : AuditScope.WORKSPACE,
      input.workspaceId,
      input.projectId,
      null,
      'INVITATION_ISSUED',
      'INVITATION',
      created.id,
      `${email} adresine davet gönderdi.`
    );
    return { ok: true, invitation: created };
  }

  revokeInvitation(invitationId: string): void {
    const now = new Date().toISOString();
    this.invitations.update((list) =>
      list.map((inv) =>
        inv.id === invitationId && inv.status === InvitationStatus.PENDING
          ? { ...inv, status: InvitationStatus.REVOKED, revokedAt: now }
          : inv
      )
    );
  }

  resendInvitation(invitationId: string): Invitation | null {
    const old = this.invitations().find((i) => i.id === invitationId);
    if (!old) return null;
    this.revokeInvitation(invitationId);
    const res = this.issueInvitation({
      workspaceId: old.workspaceId,
      projectId: old.projectId,
      scope: old.scope,
      email: old.email,
      workspaceRole: old.workspaceRole,
      projectRole: old.projectRole,
    });
    return res.invitation ?? null;
  }

  validateInvitationToken(token: string): { valid: boolean } {
    const inv = this.invitations().find((i) => i.token === token.trim());
    if (!inv || inv.status !== InvitationStatus.PENDING) return { valid: false };
    if (new Date(inv.expiresAt).getTime() < Date.now()) return { valid: false };
    return { valid: true };
  }

  acceptInvitation(token: string): {
    ok: boolean;
    workspaceId?: string;
    projectId?: string | null;
    error?: string;
  } {
    const inv = this.invitations().find((i) => i.token === token.trim());
    if (!inv || inv.status !== InvitationStatus.PENDING) {
      return { ok: false, error: 'Davet geçersiz, iptal edilmiş veya daha önce kullanılmış.' };
    }
    if (new Date(inv.expiresAt).getTime() < Date.now()) {
      return { ok: false, error: 'Davetin süresi dolmuş.' };
    }
    const user = this.auth.currentUser();
    if (user.status !== AccountStatus.ACTIVE) {
      return { ok: false, error: 'Daveti kabul etmek için hesabınızın doğrulanmış ve aktif olması gerekir.' };
    }

    const now = new Date().toISOString();
    // Workspace membership idempotent ensure
    let wm = this.workspaceMembers().find(
      (m) =>
        m.workspaceId === inv.workspaceId &&
        m.userId === user.id &&
        m.status === MembershipStatus.ACTIVE
    );
    if (!wm) {
      wm = {
        id: `wm-${Date.now()}`,
        workspaceId: inv.workspaceId,
        userId: user.id,
        role: inv.workspaceRole ?? WorkspaceRole.MEMBER,
        status: MembershipStatus.ACTIVE,
        joinedAt: now,
        removedAt: null,
      };
      this.workspaceMembers.update((list) => [...list, wm!]);
    }

    // Project membership if project-scoped
    if (inv.scope === InvitationScope.PROJECT && inv.projectId && inv.projectRole) {
      const existingPm = this.projectMembers().find(
        (m) =>
          m.projectId === inv.projectId &&
          m.userId === user.id &&
          m.status === MembershipStatus.ACTIVE
      );
      if (!existingPm) {
        this.projectMembers.update((list) => [
          ...list,
          {
            id: `pm-${Date.now()}`,
            workspaceId: inv.workspaceId,
            projectId: inv.projectId!,
            workspaceMemberId: wm!.id,
            userId: user.id,
            role: inv.projectRole!,
            status: MembershipStatus.ACTIVE,
            joinedAt: now,
            removedAt: null,
          },
        ]);
      }
    }

    this.invitations.update((list) =>
      list.map((i) =>
        i.id === inv.id ? { ...i, status: InvitationStatus.ACCEPTED, acceptedAt: now } : i
      )
    );
    return { ok: true, workspaceId: inv.workspaceId, projectId: inv.projectId };
  }

  suspendAccount(userId: string, reason: string): void {
    const now = new Date().toISOString();
    this.users.update((list) =>
      list.map((u) => (u.id === userId ? { ...u, status: AccountStatus.SUSPENDED, updatedAt: now } : u))
    );
    this.logActivity(AuditScope.PLATFORM, null, null, null, 'ACCOUNT_SUSPENDED', 'USER', userId, `Kullanıcıyı askıya aldı: ${reason}`);
  }

  restoreAccount(userId: string): void {
    const now = new Date().toISOString();
    this.users.update((list) =>
      list.map((u) => (u.id === userId ? { ...u, status: AccountStatus.ACTIVE, updatedAt: now } : u))
    );
    this.logActivity(AuditScope.PLATFORM, null, null, null, 'ACCOUNT_RESTORED', 'USER', userId, 'Kullanıcı hesabını tekrar aktifleştirdi.');
  }

  updateProfile(fullName: string): void {
    const uid = this.auth.currentUser().id;
    const now = new Date().toISOString();
    this.users.update((list) =>
      list.map((u) => (u.id === uid ? { ...u, fullName: fullName.trim(), updatedAt: now } : u))
    );
    const updated = this.getUserById(uid);
    if (updated) this.auth.updateCurrentUser(updated);
  }

  /* ================= Project Mutations ================= */

  addProject(input: {
    workspaceId: string;
    name: string;
    code: string;
    description: string;
    startDate?: string;
    endDate?: string;
    repositoryUrl?: string;
    defaultTargetBranch?: string;
    color: string;
    members: Array<{ userId: string; role: ProjectRole }>;
  }): Project {
    const now = new Date().toISOString();
    const created: Project = {
      id: `proj-${Date.now()}`,
      workspaceId: input.workspaceId,
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      description: input.description.trim(),
      leadId: this.auth.currentUser().id,
      color: input.color,
      startDate: input.startDate || undefined,
      endDate: input.endDate || undefined,
      repositoryUrl: input.repositoryUrl?.trim() || null,
      defaultTargetBranch: input.defaultTargetBranch?.trim() || 'main',
      nextTaskNumber: 1,
      settings: { ...DEFAULT_PROJECT_SETTINGS },
      createdAt: now,
      updatedAt: now,
    };
    this.projects.update((list) => [created, ...list]);

    const initialMembers: ProjectMember[] = input.members.map((m) => {
      const wm = this.workspaceMembers().find(
        (x) =>
          x.workspaceId === input.workspaceId &&
          x.userId === m.userId &&
          x.status === MembershipStatus.ACTIVE
      );
      return {
        id: `pm-${created.id}-${m.userId}`,
        workspaceId: input.workspaceId,
        projectId: created.id,
        workspaceMemberId: wm?.id ?? `wm-${m.userId}`,
        userId: m.userId,
        role: m.role,
        status: MembershipStatus.ACTIVE,
        joinedAt: now,
        removedAt: null,
      };
    });

    const uid = this.auth.currentUser().id;
    if (!initialMembers.some((m) => m.userId === uid)) {
      const wm = this.workspaceMembers().find(
        (x) => x.workspaceId === input.workspaceId && x.userId === uid
      );
      initialMembers.unshift({
        id: `pm-${created.id}-${uid}`,
        workspaceId: input.workspaceId,
        projectId: created.id,
        workspaceMemberId: wm?.id ?? `wm-${uid}`,
        userId: uid,
        role: ProjectRole.PROJECT_ADMIN,
        status: MembershipStatus.ACTIVE,
        joinedAt: now,
        removedAt: null,
      });
    }

    this.projectMembers.update((list) => [...list, ...initialMembers]);
    return created;
  }

  setProjectMembers(
    projectId: string,
    selections: Array<{ userId: string; role: ProjectRole }>
  ): void {
    const proj = this.getProjectById(projectId);
    if (!proj) return;
    const now = new Date().toISOString();
    this.projectMembers.update((list) => {
      const others = list.filter((pm) => pm.projectId !== projectId);
      const updated: ProjectMember[] = selections.map((sel) => {
        const wm = this.workspaceMembers().find(
          (x) =>
            x.workspaceId === proj.workspaceId &&
            x.userId === sel.userId &&
            x.status === MembershipStatus.ACTIVE
        );
        return {
          id: `pm-${projectId}-${sel.userId}`,
          workspaceId: proj.workspaceId,
          projectId,
          workspaceMemberId: wm?.id ?? `wm-${sel.userId}`,
          userId: sel.userId,
          role: sel.role,
          status: MembershipStatus.ACTIVE,
          joinedAt: now,
          removedAt: null,
        };
      });
      return [...others, ...updated];
    });
  }

  updateProjectSettings(projectId: string, patch: Partial<ProjectSettings>): void {
    const proj = this.getProjectById(projectId);
    if (!proj) return;
    const now = new Date().toISOString();
    this.projects.update((list) =>
      list.map((p) =>
        p.id === projectId
          ? { ...p, settings: { ...p.settings, ...patch }, updatedAt: now }
          : p
      )
    );
    this.logActivity(
      AuditScope.PROJECT,
      proj.workspaceId,
      projectId,
      null,
      'PROJECT_SETTINGS_UPDATED',
      'PROJECT',
      projectId,
      `${proj.name} proje yapılandırma kurallarını güncelledi.`
    );
  }

  /* ================= Task Lifecycle Commands (docs/08, 12, 14) ================= */

  addTask(input: {
    projectId: string;
    title: string;
    description: string;
    taskType: TaskType;
    priority: TaskPriority;
    assigneeId?: string | null;
    reviewerId?: string | null;
    dueDate?: string | null;
  }): Task {
    const project = this.getProjectById(input.projectId)!;
    const taskNumber = project.nextTaskNumber;
    const taskKey = `${project.code}-${taskNumber}`;
    const now = new Date().toISOString();

    this.projects.update((list) =>
      list.map((p) => (p.id === project.id ? { ...p, nextTaskNumber: taskNumber + 1 } : p))
    );

    const created: Task = {
      id: `task-${Date.now()}`,
      taskNumber,
      taskKey,
      workspaceId: project.workspaceId,
      projectId: project.id,
      title: input.title.trim(),
      description: input.description.trim(),
      taskType: input.taskType,
      status: TaskStatus.TODO,
      priority: input.priority,
      assigneeId: input.assigneeId || null,
      reviewerId: input.reviewerId || null,
      reporterId: this.auth.currentUser().id,
      sourceBranch: null,
      targetBranch: input.taskType === TaskType.SOFTWARE ? (project.defaultTargetBranch ?? 'main') : null,
      mergeRequestUrl: null,
      dueDate: input.dueDate || null,
      startedAt: null,
      completedAt: null,
      version: 0,
      progressNotes: [],
      createdAt: now,
      updatedAt: now,
    };
    this.tasks.update((list) => [created, ...list]);
    this.logActivity(
      AuditScope.PROJECT,
      project.workspaceId,
      project.id,
      created.id,
      'TASK_CREATED',
      'TASK',
      created.id,
      `${created.taskKey} görevini oluşturdu.`
    );
    return created;
  }

  /** Atama sadece TODO aşamasında yapılır ve durumu değiştirmez (docs/08) */
  assignTask(
    taskId: string,
    assigneeId: string | null,
    expectedVersion?: number
  ): { ok: boolean; error?: string } {
    const task = this.getTaskById(taskId);
    if (!task) return { ok: false, error: 'Görev bulunamadı.' };
    if (expectedVersion !== undefined && task.version !== expectedVersion) {
      return { ok: false, error: 'Görev başka biri tarafından güncellendi (409 Version Conflict).' };
    }
    if (task.status !== TaskStatus.TODO) {
      return { ok: false, error: 'Atama yalnızca Yapılacak (TODO) aşamasındaki görevlerde yapılabilir.' };
    }
    const now = new Date().toISOString();
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? { ...t, assigneeId: assigneeId || null, version: t.version + 1, updatedAt: now }
          : t
      )
    );
    const assignee = this.getUserById(assigneeId);
    this.logActivity(
      AuditScope.PROJECT,
      task.workspaceId,
      task.projectId,
      taskId,
      'TASK_ASSIGNED',
      'TASK',
      taskId,
      assignee
        ? `${task.taskKey} görevini ${assignee.fullName} kullanıcısına atadı.`
        : `${task.taskKey} görevinin atamasını kaldırdı.`
    );
    return { ok: true };
  }

  /** Boştaki TODO -> IN_PROGRESS (SD-11) */
  claimTask(taskId: string, expectedVersion?: number): { ok: boolean; error?: string } {
    const task = this.getTaskById(taskId);
    if (!task) return { ok: false, error: 'Görev bulunamadı.' };
    if (expectedVersion !== undefined && task.version !== expectedVersion) {
      return { ok: false, error: 'Görev başka biri tarafından güncellendi (409 Version Conflict).' };
    }
    const project = this.getProjectById(task.projectId);
    if (project && !project.settings.allowDeveloperClaim && this.getProjectRole(project.id) === ProjectRole.DEVELOPER) {
      return { ok: false, error: 'Bu projede geliştiricilerin boştaki görevi üstlenmesi kapalı.' };
    }
    if (task.status !== TaskStatus.TODO || task.assigneeId) {
      return { ok: false, error: 'Yalnızca Yapılacak durumundaki boştaki görevler üstlenilebilir.' };
    }
    const now = new Date().toISOString();
    const uid = this.auth.currentUser().id;
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? {
              ...t,
              assigneeId: uid,
              status: TaskStatus.IN_PROGRESS,
              startedAt: now,
              version: t.version + 1,
              updatedAt: now,
            }
          : t
      )
    );
    this.logActivity(
      AuditScope.PROJECT,
      task.workspaceId,
      task.projectId,
      taskId,
      'TASK_CLAIMED',
      'TASK',
      taskId,
      `${task.taskKey} görevini üstlendi ve geliştirmeye başladı.`
    );
    return { ok: true };
  }

  /** Kendisine önceden atanmış TODO -> IN_PROGRESS (UC-031) */
  startTask(taskId: string, expectedVersion?: number): { ok: boolean; error?: string } {
    const task = this.getTaskById(taskId);
    if (!task) return { ok: false, error: 'Görev bulunamadı.' };
    if (expectedVersion !== undefined && task.version !== expectedVersion) {
      return { ok: false, error: 'Görev başka biri tarafından güncellendi (409 Version Conflict).' };
    }
    if (task.status !== TaskStatus.TODO || task.assigneeId !== this.auth.currentUser().id) {
      return { ok: false, error: 'Yalnızca size atanmış Yapılacak görevleri başlatabilirsiniz.' };
    }
    const now = new Date().toISOString();
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: TaskStatus.IN_PROGRESS,
              startedAt: t.startedAt ?? now,
              version: t.version + 1,
              updatedAt: now,
            }
          : t
      )
    );
    this.logActivity(
      AuditScope.PROJECT,
      task.workspaceId,
      task.projectId,
      taskId,
      'TASK_STARTED',
      'TASK',
      taskId,
      `${task.taskKey} görevini başlattı.`
    );
    return { ok: true };
  }

  /** IN_PROGRESS -> TODO (UC-035) */
  releaseTask(taskId: string, expectedVersion?: number): { ok: boolean; error?: string } {
    const task = this.getTaskById(taskId);
    if (!task) return { ok: false, error: 'Görev bulunamadı.' };
    if (expectedVersion !== undefined && task.version !== expectedVersion) {
      return { ok: false, error: 'Görev başka biri tarafından güncellendi (409 Version Conflict).' };
    }
    const project = this.getProjectById(task.projectId);
    const uid = this.auth.currentUser().id;
    if (
      task.assigneeId === uid &&
      this.getProjectRole(task.projectId) === ProjectRole.DEVELOPER &&
      project &&
      !project.settings.allowDeveloperRelease
    ) {
      return { ok: false, error: 'Bu proje ayarlarında görevi bırakma kapalı.' };
    }
    if (task.status !== TaskStatus.IN_PROGRESS) {
      return { ok: false, error: 'Yalnızca Devam Ediyor durumundaki görevler bırakılabilir.' };
    }
    const now = new Date().toISOString();
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? { ...t, assigneeId: null, status: TaskStatus.TODO, version: t.version + 1, updatedAt: now }
          : t
      )
    );
    this.logActivity(
      AuditScope.PROJECT,
      task.workspaceId,
      task.projectId,
      taskId,
      'TASK_RELEASED',
      'TASK',
      taskId,
      `${task.taskKey} görevini bıraktı (Yapılacak durumuna alındı).`
    );
    return { ok: true };
  }

  updateTechnicalInfo(
    taskId: string,
    sourceBranch: string | null,
    targetBranch: string | null,
    mergeRequestUrl: string | null
  ): { ok: boolean; error?: string } {
    const task = this.getTaskById(taskId);
    if (!task) return { ok: false, error: 'Görev bulunamadı.' };
    if (task.taskType !== TaskType.SOFTWARE) {
      return { ok: false, error: 'Teknik bilgiler yalnızca Yazılım (SOFTWARE) görevlerinde düzenlenir.' };
    }
    const now = new Date().toISOString();
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? {
              ...t,
              sourceBranch: sourceBranch?.trim() || null,
              targetBranch: targetBranch?.trim() || t.targetBranch,
              mergeRequestUrl: mergeRequestUrl?.trim() || null,
              version: t.version + 1,
              updatedAt: now,
            }
          : t
      )
    );
    this.logActivity(
      AuditScope.PROJECT,
      task.workspaceId,
      task.projectId,
      taskId,
      'TASK_TECHNICAL_INFO_UPDATED',
      'TASK',
      taskId,
      `${task.taskKey} için teknik branch/MR bilgilerini güncelledi.`
    );
    return { ok: true };
  }

  addProgressNote(taskId: string, body: string): void {
    const trimmed = body.trim();
    if (!trimmed) return;
    const task = this.getTaskById(taskId);
    if (!task || task.status !== TaskStatus.IN_PROGRESS) return;
    const now = new Date().toISOString();
    const note: ProgressNote = {
      id: `note-${Date.now()}`,
      taskId,
      authorId: this.auth.currentUser().id,
      body: trimmed,
      createdAt: now,
    };
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? { ...t, progressNotes: [note, ...t.progressNotes], version: t.version + 1, updatedAt: now }
          : t
      )
    );
    this.logActivity(
      AuditScope.PROJECT,
      task.workspaceId,
      task.projectId,
      taskId,
      'TASK_PROGRESS_NOTE_ADDED',
      'TASK',
      taskId,
      `${task.taskKey} görevine süreç notu ekledi.`
    );
  }

  /** IN_PROGRESS -> IN_REVIEW veya AUTO_COMPLETED -> DONE (SD-13) */
  submitTaskForReview(input: {
    taskId: string;
    expectedVersion?: number;
    sourceBranch: string | null;
    mergeRequestUrl: string | null;
    submissionNote: string | null;
  }): { ok: boolean; error?: string } {
    const task = this.getTaskById(input.taskId);
    if (!task) return { ok: false, error: 'Görev bulunamadı.' };
    if (input.expectedVersion !== undefined && task.version !== input.expectedVersion) {
      return { ok: false, error: 'Görev başka biri tarafından güncellendi (409 Version Conflict).' };
    }
    const project = this.getProjectById(task.projectId);
    const settings = project?.settings ?? DEFAULT_PROJECT_SETTINGS;

    if (task.status !== TaskStatus.IN_PROGRESS) {
      return { ok: false, error: 'Görev Devam Ediyor aşamasında değil.' };
    }
    if (settings.submissionNotesRequired && !input.submissionNote?.trim()) {
      return { ok: false, error: 'Bu proje ayarlarında teslim notu zorunludur.' };
    }
    if (task.taskType === TaskType.SOFTWARE) {
      if (settings.requireBranch && !input.sourceBranch?.trim()) {
        return { ok: false, error: 'Yazılım görevlerinde branch bilgisi zorunludur.' };
      }
      if (settings.requireMergeRequest && !input.mergeRequestUrl?.trim()) {
        return { ok: false, error: 'Yazılım görevlerinde Merge Request bağlantısı zorunludur.' };
      }
    }

    const now = new Date().toISOString();
    const attemptNumber = this.getTaskSubmissions(task.id).length + 1;
    const isReviewRequired = settings.reviewRequired;
    const nextTaskStatus = isReviewRequired ? TaskStatus.IN_REVIEW : TaskStatus.DONE;
    const nextSubStatus = isReviewRequired
      ? SubmissionStatus.PENDING_REVIEW
      : SubmissionStatus.AUTO_COMPLETED;

    const submission: TaskSubmission = {
      id: `sub-${Date.now()}`,
      taskId: task.id,
      attemptNumber,
      submittedById: this.auth.currentUser().id,
      submissionNote: input.submissionNote?.trim() || null,
      sourceBranch: task.taskType === TaskType.SOFTWARE ? input.sourceBranch?.trim() || null : null,
      targetBranch: task.taskType === TaskType.SOFTWARE ? task.targetBranch : null,
      mergeRequestUrl:
        task.taskType === TaskType.SOFTWARE ? input.mergeRequestUrl?.trim() || null : null,
      reviewRequired: isReviewRequired,
      status: nextSubStatus,
      submittedAt: now,
      review: null,
    };

    this.submissions.update((list) => [submission, ...list]);
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: nextTaskStatus,
              sourceBranch: submission.sourceBranch ?? t.sourceBranch,
              mergeRequestUrl: submission.mergeRequestUrl ?? t.mergeRequestUrl,
              completedAt: nextTaskStatus === TaskStatus.DONE ? now : null,
              version: t.version + 1,
              updatedAt: now,
            }
          : t
      )
    );
    this.logActivity(
      AuditScope.PROJECT,
      task.workspaceId,
      task.projectId,
      task.id,
      'TASK_SUBMITTED',
      'TASK_SUBMISSION',
      submission.id,
      isReviewRequired
        ? `${task.taskKey} görevini kontrole gönderdi (Deneme #${attemptNumber}).`
        : `${task.taskKey} görevini otomatik tamamladı (onay zorunluluğu kapalı).`
    );
    return { ok: true };
  }

  /** IN_REVIEW -> DONE (ST-05: Kendi teslimini onaylama yasak!) */
  approveTask(taskId: string, feedback?: string | null): { ok: boolean; error?: string } {
    const task = this.getTaskById(taskId);
    if (!task || task.status !== TaskStatus.IN_REVIEW) {
      return { ok: false, error: 'Görev inceleme aşamasında değil.' };
    }
    const latestSub = this.getTaskSubmissions(taskId).find(
      (s) => s.status === SubmissionStatus.PENDING_REVIEW
    );
    if (!latestSub) {
      return { ok: false, error: 'Onay bekleyen teslim bulunamadı.' };
    }
    if (latestSub.submittedById === this.auth.currentUser().id) {
      return { ok: false, error: 'Kendi gönderdiğiniz teslimi onaylayamazsınız (ST-05).' };
    }

    const now = new Date().toISOString();
    const review: TaskReview = {
      id: `rev-${Date.now()}`,
      submissionId: latestSub.id,
      taskId,
      reviewerId: this.auth.currentUser().id,
      decision: ReviewDecision.APPROVED,
      feedback: feedback?.trim() || 'Çalışma incelendi ve onaylandı.',
      reviewedAt: now,
    };
    this.reviews.update((list) => [review, ...list]);
    this.submissions.update((list) =>
      list.map((s) =>
        s.id === latestSub.id ? { ...s, status: SubmissionStatus.APPROVED, review } : s
      )
    );
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? { ...t, status: TaskStatus.DONE, completedAt: now, version: t.version + 1, updatedAt: now }
          : t
      )
    );
    this.logActivity(
      AuditScope.PROJECT,
      task.workspaceId,
      task.projectId,
      taskId,
      'TASK_APPROVED',
      'TASK_REVIEW',
      review.id,
      `${task.taskKey} görevini onayladı ve Tamamlandı durumuna aldı.`
    );
    return { ok: true };
  }

  /** IN_REVIEW -> IN_PROGRESS (ST-05: Self-review yasak + feedback zorunlu) */
  requestRevision(taskId: string, feedback: string): { ok: boolean; error?: string } {
    const task = this.getTaskById(taskId);
    if (!task || task.status !== TaskStatus.IN_REVIEW) {
      return { ok: false, error: 'Görev inceleme aşamasında değil.' };
    }
    const latestSub = this.getTaskSubmissions(taskId).find(
      (s) => s.status === SubmissionStatus.PENDING_REVIEW
    );
    if (!latestSub) {
      return { ok: false, error: 'İnceleme bekleyen teslim bulunamadı.' };
    }
    if (latestSub.submittedById === this.auth.currentUser().id) {
      return { ok: false, error: 'Kendi gönderdiğiniz teslime revizyon kararı veremezsiniz (ST-05).' };
    }
    if (!feedback.trim()) {
      return { ok: false, error: 'Revizyon açıklaması zorunludur.' };
    }

    const now = new Date().toISOString();
    const review: TaskReview = {
      id: `rev-${Date.now()}`,
      submissionId: latestSub.id,
      taskId,
      reviewerId: this.auth.currentUser().id,
      decision: ReviewDecision.REVISION_REQUESTED,
      feedback: feedback.trim(),
      reviewedAt: now,
    };
    this.reviews.update((list) => [review, ...list]);
    this.submissions.update((list) =>
      list.map((s) =>
        s.id === latestSub.id
          ? { ...s, status: SubmissionStatus.REVISION_REQUESTED, review }
          : s
      )
    );
    this.tasks.update((list) =>
      list.map((t) =>
        t.id === taskId
          ? { ...t, status: TaskStatus.IN_PROGRESS, version: t.version + 1, updatedAt: now }
          : t
      )
    );
    this.logActivity(
      AuditScope.PROJECT,
      task.workspaceId,
      task.projectId,
      taskId,
      'TASK_REVISION_REQUESTED',
      'TASK_REVIEW',
      review.id,
      `${task.taskKey} için revizyon istedi: "${feedback.trim()}"`
    );
    return { ok: true };
  }

  private logActivity(
    scope: AuditScope,
    workspaceId: string | null,
    projectId: string | null,
    taskId: string | null,
    action: string,
    entityType: string,
    entityId: string | null,
    detail: string
  ): void {
    this.activities.update((list) => [
      {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        scope,
        workspaceId,
        projectId,
        taskId,
        actorId: this.auth.currentUser().id,
        action,
        entityType,
        entityId,
        detail,
        occurredAt: new Date().toISOString(),
      },
      ...list,
    ]);
  }
}
