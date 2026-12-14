import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, tap } from 'rxjs';
import {
  AuditApiService,
  AuditEntryDto,
  InvitationApiService,
  InvitationViewDto,
  PlatformApiService,
  ProjectApiService,
  ProjectMemberDto,
  ProjectSettingsDto,
  ProjectSummaryDto,
  ReviewApiService,
  ReviewQueueItemDto,
  SubmissionDto,
  TaskApiService,
  TaskDetailDto,
  TaskSummaryDto,
  WorkspaceApiService,
  WorkspaceMemberDto,
  WorkspaceViewDto,
} from '../api';
import {
  AccountStatus,
  Activity,
  DEFAULT_PROJECT_SETTINGS,
  Invitation,
  MembershipStatus,
  PlatformRole,
  ProgressNote,
  Project,
  ProjectMember,
  ProjectSettings,
  SubmissionStatus,
  Task,
  TaskReview,
  TaskSubmission,
  User,
  Workspace,
  WorkspaceMember,
} from '../models';
import { AuthService } from './auth.service';
import { WorkspaceStoreService } from './workspace-store.service';

/**
 * Bridges WorkspaceStoreService signals with live Spring Boot /api/v1 endpoints.
 * Keeps UI components completely decoupled from HTTP transport details.
 */
@Injectable({ providedIn: 'root' })
export class ApiSyncService {
  private readonly auth = inject(AuthService);
  private readonly store = inject(WorkspaceStoreService);
  private readonly workspaceApi = inject(WorkspaceApiService);
  private readonly projectApi = inject(ProjectApiService);
  private readonly invitationApi = inject(InvitationApiService);
  private readonly taskApi = inject(TaskApiService);
  private readonly reviewApi = inject(ReviewApiService);
  private readonly auditApi = inject(AuditApiService);
  private readonly platformApi = inject(PlatformApiService);

  readonly syncing = signal(false);

  /** Loads the current user's workspaces from /api/v1/workspaces and hydrates store signals. */
  syncWorkspaces(): Observable<Workspace[]> {
    this.syncing.set(true);
    const uid = this.auth.currentUser().id;

    return this.workspaceApi.list(0, 100).pipe(
      map((page) => {
        const mappedWorkspaces = page.items.map((w) => this.mapWorkspace(w, uid));
        const mappedMembers: WorkspaceMember[] = page.items.map((w) => ({
          id: `wm-${w.id}-${uid}`,
          workspaceId: w.id,
          userId: uid,
          role: w.myRole,
          status: MembershipStatus.ACTIVE,
          joinedAt: w.createdAt,
          removedAt: null,
        }));
        this.store.workspaces.set(mappedWorkspaces);
        this.store.workspaceMembers.set(mappedMembers);
        this.upsertCurrentUser();
        if (mappedWorkspaces.length > 0) {
          this.store.setActiveWorkspace(mappedWorkspaces[0].id);
        }
        return mappedWorkspaces;
      }),
      tap(() => this.syncing.set(false)),
      catchError(() => {
        this.syncing.set(false);
        return of(this.store.workspaces());
      })
    );
  }

  /** Syncs projects, members, invitations, and audit logs for a specific workspace. */
  syncWorkspace(workspaceId: string): Observable<void> {
    if (!this.auth.apiMode()) return of(undefined);
    this.syncing.set(true);
    const uid = this.auth.currentUser().id;

    return forkJoin({
      projects: this.projectApi.list(workspaceId, 0, 100).pipe(catchError(() => of(null))),
      members: this.workspaceApi.listMembers(workspaceId, 0, 100).pipe(catchError(() => of(null))),
      invitations: this.invitationApi
        .listWorkspaceInvitations(workspaceId, 0, 100)
        .pipe(catchError(() => of(null))),
      audit: this.auditApi.listWorkspaceAudit(workspaceId, 0, 50).pipe(catchError(() => of(null))),
    }).pipe(
      tap(({ projects, members, invitations, audit }) => {
        if (projects) {
          const mappedProjects = projects.items.map((p) => this.mapProjectSummary(p));
          this.store.projects.update((prev) => [
            ...prev.filter((p) => p.workspaceId !== workspaceId),
            ...mappedProjects,
          ]);
          const myProjectMembers: ProjectMember[] = projects.items
            .filter((p) => p.myRole !== null)
            .map((p) => ({
              id: `pm-${p.id}-${uid}`,
              workspaceId,
              projectId: p.id,
              workspaceMemberId: `wm-${workspaceId}-${uid}`,
              userId: uid,
              role: p.myRole!,
              status: MembershipStatus.ACTIVE,
              joinedAt: new Date().toISOString(),
              removedAt: null,
            }));
          if (myProjectMembers.length > 0) {
            this.store.projectMembers.update((prev) => [
              ...prev.filter((pm) => !(pm.workspaceId === workspaceId && pm.userId === uid)),
              ...myProjectMembers,
            ]);
          }
        }
        if (members) {
          const mappedMembers = members.items.map((m) => this.mapWorkspaceMember(m));
          this.store.workspaceMembers.update((prev) => [
            ...prev.filter((m) => m.workspaceId !== workspaceId),
            ...mappedMembers,
          ]);
          this.upsertUsersFromWorkspaceMembers(members.items);
        }
        if (invitations) {
          const mappedInvites = invitations.items.map((i) => this.mapInvitation(i));
          this.store.invitations.update((prev) => [
            ...prev.filter((i) => !(i.workspaceId === workspaceId && i.projectId === null)),
            ...mappedInvites,
          ]);
        }
        if (audit) {
          const mappedAudit = audit.items.map((a) => this.mapAudit(a));
          this.store.activities.update((prev) => [
            ...prev.filter((a) => !(a.workspaceId === workspaceId && a.projectId === null)),
            ...mappedAudit,
          ]);
        }
        this.syncing.set(false);
      }),
      map(() => undefined),
      catchError(() => {
        this.syncing.set(false);
        return of(undefined);
      })
    );
  }

  /** Syncs tasks, settings, members, reviews, and audit logs for a specific project. */
  syncProject(workspaceId: string, projectId: string): Observable<void> {
    if (!this.auth.apiMode()) return of(undefined);
    this.syncing.set(true);

    return forkJoin({
      tasks: this.taskApi
        .listProjectTasks(workspaceId, projectId, undefined, 0, 100)
        .pipe(catchError(() => of(null))),
      settings: this.projectApi.getSettings(workspaceId, projectId).pipe(catchError(() => of(null))),
      members: this.projectApi
        .listMembers(workspaceId, projectId, 0, 100)
        .pipe(catchError(() => of(null))),
      reviews: this.reviewApi
        .listReviewQueue(workspaceId, projectId, 0, 100)
        .pipe(catchError(() => of(null))),
      invitations: this.invitationApi
        .listProjectInvitations(workspaceId, projectId, 0, 100)
        .pipe(catchError(() => of(null))),
      audit: this.auditApi
        .listProjectAudit(workspaceId, projectId, 0, 50)
        .pipe(catchError(() => of(null))),
    }).pipe(
      tap(({ tasks, settings, members, reviews, invitations, audit }) => {
        if (settings) {
          const mappedSettings = this.mapProjectSettings(settings);
          this.store.projects.update((prev) =>
            prev.map((p) => (p.id === projectId ? { ...p, settings: mappedSettings } : p))
          );
        }
        if (members) {
          const mappedMembers = members.items.map((m) =>
            this.mapProjectMember(workspaceId, projectId, m)
          );
          this.store.projectMembers.update((prev) => [
            ...prev.filter((pm) => pm.projectId !== projectId),
            ...mappedMembers,
          ]);
        }
        if (tasks) {
          const mappedTasks = tasks.items.map((t) => this.mapTaskSummary(t));
          this.store.tasks.update((prev) => [
            ...prev.filter((t) => t.projectId !== projectId),
            ...mappedTasks,
          ]);
        }
        if (reviews) {
          const mappedSubs = reviews.items.map((r) => this.mapQueueItemToSubmission(r));
          const taskIdsInQueue = new Set(mappedSubs.map((s) => s.taskId));
          this.store.submissions.update((prev) => [
            ...prev.filter((s) => !taskIdsInQueue.has(s.taskId)),
            ...mappedSubs,
          ]);
        }
        if (invitations) {
          const mappedInvites = invitations.items.map((i) => this.mapInvitation(i));
          this.store.invitations.update((prev) => [
            ...prev.filter((i) => i.projectId !== projectId),
            ...mappedInvites,
          ]);
        }
        if (audit) {
          const mappedAudit = audit.items.map((a) => this.mapAudit(a));
          this.store.activities.update((prev) => [
            ...prev.filter((a) => a.projectId !== projectId),
            ...mappedAudit,
          ]);
        }
        this.syncing.set(false);
      }),
      map(() => undefined),
      catchError(() => {
        this.syncing.set(false);
        return of(undefined);
      })
    );
  }

  /** Syncs a single task's full detail, progress notes, and submission/review history. */
  syncTaskDetail(workspaceId: string, projectId: string, taskId: string): Observable<void> {
    if (!this.auth.apiMode()) return of(undefined);

    return forkJoin({
      detail: this.taskApi.getById(workspaceId, projectId, taskId).pipe(catchError(() => of(null))),
      notes: this.taskApi
        .listProgressNotes(workspaceId, projectId, taskId, 0, 100)
        .pipe(catchError(() => of(null))),
      submissions: this.reviewApi
        .listSubmissions(workspaceId, projectId, taskId, 0, 50)
        .pipe(catchError(() => of(null))),
    }).pipe(
      tap(({ detail, notes, submissions }) => {
        const mappedNotes: ProgressNote[] = (notes?.items ?? []).map((n) => ({
          id: n.id,
          taskId: n.taskId,
          authorId: n.author?.id ?? '',
          body: n.body,
          createdAt: n.createdAt,
        }));
        if (detail) {
          const mapped = this.mapTaskDetail(detail, mappedNotes);
          this.store.tasks.update((prev) => {
            const exists = prev.some((t) => t.id === mapped.id);
            return exists ? prev.map((t) => (t.id === mapped.id ? mapped : t)) : [...prev, mapped];
          });
        }
        if (submissions) {
          const mappedSubs = submissions.items.map((s) => this.mapSubmission(s));
          this.store.submissions.update((prev) => [
            ...prev.filter((s) => s.taskId !== taskId),
            ...mappedSubs,
          ]);
          const mappedReviews: TaskReview[] = mappedSubs
            .map((s) => s.review)
            .filter((r): r is TaskReview => r !== null);
          if (mappedReviews.length > 0) {
            this.store.reviews.update((prev) => [
              ...prev.filter((r) => r.taskId !== taskId),
              ...mappedReviews,
            ]);
          }
        }
      }),
      map(() => undefined)
    );
  }

  /** Syncs platform accounts and audit logs for PLATFORM_ADMIN users. */
  syncPlatform(): Observable<void> {
    if (!this.auth.apiMode() || !this.auth.isPlatformAdmin()) return of(undefined);
    return forkJoin({
      accounts: this.platformApi.listAccounts(0, 100).pipe(catchError(() => of(null))),
      audit: this.auditApi.listPlatformAudit(0, 50).pipe(catchError(() => of(null))),
    }).pipe(
      tap(({ accounts, audit }) => {
        if (accounts) {
          this.store.users.set(
            accounts.items.map((u) => ({
              id: u.id,
              fullName: u.fullName,
              email: u.email,
              avatarInitials: u.fullName
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? '')
                .join(''),
              title: '',
              status: u.status,
              platformRole: u.platformRole,
              emailVerifiedAt: u.emailVerifiedAt,
              createdAt: u.createdAt,
              updatedAt: u.createdAt,
            }))
          );
        }
        if (audit) {
          const mapped = audit.items.map((a) => this.mapAudit(a));
          this.store.activities.update((prev) => [
            ...prev.filter((a) => a.workspaceId !== null),
            ...mapped,
          ]);
        }
      }),
      map(() => undefined)
    );
  }

  private upsertCurrentUser(): void {
    const me = this.auth.currentUser();
    if (!me.id) return;
    this.store.users.update((prev) => {
      const exists = prev.some((u) => u.id === me.id);
      return exists ? prev.map((u) => (u.id === me.id ? me : u)) : [...prev, me];
    });
  }

  private upsertUsersFromWorkspaceMembers(members: WorkspaceMemberDto[]): void {
    const now = new Date().toISOString();
    this.store.users.update((prev) => {
      const byId = new Map<string, User>(prev.map((u) => [u.id, u]));
      for (const m of members) {
        if (!m.userId) continue;
        const name = m.fullName ?? m.email ?? 'Kullanıcı';
        const initials =
          name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((p) => p[0]?.toUpperCase() ?? '')
            .join('') || 'TF';
        const existing = byId.get(m.userId);
        byId.set(m.userId, {
          id: m.userId,
          fullName: name,
          email: m.email ?? existing?.email ?? '',
          avatarInitials: initials,
          avatarColor: existing?.avatarColor ?? '#4f46e5',
          title: existing?.title ?? '',
          status: existing?.status ?? AccountStatus.ACTIVE,
          platformRole: existing?.platformRole ?? PlatformRole.USER,
          emailVerifiedAt: existing?.emailVerifiedAt ?? now,
          createdAt: existing?.createdAt ?? m.joinedAt,
          updatedAt: now,
        });
      }
      return Array.from(byId.values());
    });
  }

  private mapWorkspace(w: WorkspaceViewDto, uid: string): Workspace {
    return {
      id: w.id,
      name: w.name,
      slug: w.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: '',
      color: '#4f46e5',
      ownerId: uid,
      settings: { name: w.name, allowExternalProjectInvitations: false },
      createdAt: w.createdAt,
      updatedAt: w.updatedAt,
    };
  }

  private mapWorkspaceMember(m: WorkspaceMemberDto): WorkspaceMember {
    return {
      id: m.id,
      workspaceId: m.workspaceId,
      userId: m.userId,
      role: m.role,
      status: m.status,
      joinedAt: m.joinedAt,
      removedAt: null,
    };
  }

  private mapProjectSummary(p: ProjectSummaryDto): Project {
    const now = new Date().toISOString();
    return {
      id: p.id,
      workspaceId: p.workspaceId,
      code: p.code,
      name: p.name,
      description: '',
      leadId: '',
      color: '#0ea5e9',
      repositoryUrl: null,
      defaultTargetBranch: null,
      nextTaskNumber: 1,
      settings: { ...DEFAULT_PROJECT_SETTINGS },
      createdAt: now,
      updatedAt: now,
    };
  }

  private mapProjectSettings(s: ProjectSettingsDto): ProjectSettings {
    return {
      allowManagerInvite: s.allowManagerInvite,
      allowTechLeadInvite: s.allowTechLeadInvite,
      allowManagerAddMember: s.allowManagerAddMember,
      allowTechLeadAddMember: s.allowTechLeadAddMember,
      allowDeveloperCreateTask: s.allowDeveloperCreateTask,
      allowAdminWork: s.allowAdminWork,
      allowManagerWork: s.allowManagerWork,
      allowTechLeadWork: s.allowTechLeadWork,
      allowTechLeadReview: s.allowTechLeadReview,
      allowTechLeadAuditView: s.allowTechLeadAuditView,
      allowDeveloperClaim: s.allowDeveloperClaim,
      allowDeveloperRelease: s.allowDeveloperRelease,
      allowDeveloperViewOthers: s.allowDeveloperViewOthers,
      requireBranch: s.requireBranch,
      requireMergeRequest: s.requireMergeRequest,
      reviewRequired: s.reviewRequired,
      submissionNotesRequired: s.submissionNotesRequired,
    };
  }

  private mapProjectMember(
    workspaceId: string,
    projectId: string,
    m: ProjectMemberDto
  ): ProjectMember {
    return {
      id: m.id,
      workspaceId,
      projectId,
      workspaceMemberId: m.workspaceMemberId,
      userId: m.userId ?? '',
      role: m.role,
      status: m.status,
      joinedAt: m.joinedAt,
      removedAt: null,
    };
  }

  private mapTaskSummary(t: TaskSummaryDto): Task {
    const num = Number(t.taskKey.split('-')[1] ?? 1);
    const now = new Date().toISOString();
    return {
      id: t.id,
      taskNumber: Number.isNaN(num) ? 1 : num,
      taskKey: t.taskKey,
      workspaceId: t.workspaceId,
      projectId: t.projectId,
      title: t.title,
      description: '',
      taskType: t.taskType,
      status: t.status,
      priority: t.priority,
      assigneeId: t.assignee?.id ?? null,
      reviewerId: null,
      reporterId: '',
      sourceBranch: null,
      targetBranch: null,
      mergeRequestUrl: null,
      dueDate: t.dueDate,
      startedAt: null,
      completedAt: null,
      version: t.version,
      progressNotes: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  private mapTaskDetail(t: TaskDetailDto, notes: ProgressNote[]): Task {
    const num = Number(t.taskKey.split('-')[1] ?? 1);
    return {
      id: t.id,
      taskNumber: Number.isNaN(num) ? 1 : num,
      taskKey: t.taskKey,
      workspaceId: t.workspaceId,
      projectId: t.projectId,
      title: t.title,
      description: t.description,
      taskType: t.taskType,
      status: t.status,
      priority: t.priority,
      assigneeId: t.assignee?.id ?? null,
      reviewerId: null,
      reporterId: t.createdBy?.id ?? '',
      sourceBranch: t.sourceBranch,
      targetBranch: t.targetBranch,
      mergeRequestUrl: t.mergeRequestUrl,
      dueDate: t.dueDate,
      startedAt: t.startedAt,
      completedAt: t.completedAt,
      version: t.version,
      progressNotes: notes,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    };
  }

  private mapSubmission(s: SubmissionDto): TaskSubmission {
    const review: TaskReview | null = s.review
      ? {
          id: s.review.id,
          submissionId: s.review.submissionId,
          taskId: s.taskId,
          reviewerId: s.review.reviewer?.id ?? '',
          decision: s.review.decision,
          feedback: s.review.feedback,
          reviewedAt: s.review.reviewedAt,
        }
      : null;
    return {
      id: s.id,
      taskId: s.taskId,
      attemptNumber: s.attemptNumber,
      submittedById: s.submittedBy?.id ?? '',
      submissionNote: s.submissionNote,
      sourceBranch: s.sourceBranch,
      targetBranch: s.targetBranch,
      mergeRequestUrl: s.mergeRequestUrl,
      reviewRequired: s.reviewRequired,
      status: s.status,
      submittedAt: s.submittedAt,
      review,
    };
  }

  private mapQueueItemToSubmission(r: ReviewQueueItemDto): TaskSubmission {
    return {
      id: r.submissionId,
      taskId: r.taskId,
      attemptNumber: r.attemptNumber,
      submittedById: r.submittedBy?.id ?? '',
      submissionNote: r.submissionNote,
      sourceBranch: null,
      targetBranch: null,
      mergeRequestUrl: null,
      reviewRequired: true,
      status: SubmissionStatus.PENDING_REVIEW,
      submittedAt: r.submittedAt,
      review: null,
    };
  }

  private mapInvitation(i: InvitationViewDto): Invitation {
    return {
      id: i.id,
      workspaceId: i.workspaceId,
      projectId: i.projectId,
      scope: i.scope,
      email: i.email,
      workspaceRole: i.workspaceRole,
      projectRole: i.projectRole,
      invitedByMemberId: '',
      status: i.status,
      deliveryStatus: i.deliveryStatus,
      token: '',
      expiresAt: i.expiresAt,
      createdAt: i.createdAt,
      acceptedAt: i.acceptedAt,
      revokedAt: i.revokedAt,
    };
  }

  private mapAudit(a: AuditEntryDto): Activity {
    return {
      id: a.id,
      scope: a.scope,
      workspaceId: a.workspaceId,
      projectId: a.projectId,
      taskId: a.entityType === 'TASK' ? a.entityId : null,
      actorId: a.actorUserId,
      action: a.action,
      entityType: a.entityType,
      entityId: a.entityId,
      detail: Object.keys(a.details ?? {}).length > 0 ? JSON.stringify(a.details) : a.action,
      occurredAt: a.occurredAt,
    };
  }
}
