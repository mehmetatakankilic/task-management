import {
  ReviewDecision,
  SubmissionStatus,
  TaskPriority,
  TaskStatus,
  TaskType,
} from './task-status.enum';

/** Kullanıcı hesap durumu (docs/08 SM-G03) */
export enum AccountStatus {
  UNVERIFIED = 'UNVERIFIED',
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
}

/** Platform kapsamı */
export enum PlatformRole {
  USER = 'USER',
  PLATFORM_ADMIN = 'PLATFORM_ADMIN',
}

/** Workspace kapsamı */
export enum WorkspaceRole {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
}

/** Project kapsamı */
export enum ProjectRole {
  PROJECT_ADMIN = 'PROJECT_ADMIN',
  PROJECT_MANAGER = 'PROJECT_MANAGER',
  TECH_LEAD = 'TECH_LEAD',
  DEVELOPER = 'DEVELOPER',
  VIEWER = 'VIEWER',
}

/** Üyelik yaşam döngüsü (docs/08 SM-G04, SM-G05) */
export enum MembershipStatus {
  ACTIVE = 'ACTIVE',
  REMOVED = 'REMOVED',
}

export enum InvitationScope {
  WORKSPACE = 'WORKSPACE',
  PROJECT = 'PROJECT',
}

export enum InvitationStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  EXPIRED = 'EXPIRED',
  REVOKED = 'REVOKED',
}

export enum DeliveryStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

export enum AuditScope {
  PLATFORM = 'PLATFORM',
  WORKSPACE = 'WORKSPACE',
  PROJECT = 'PROJECT',
}

/* ================= API Shared Envelopes (docs/14) ================= */

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface FieldError {
  field: string;
  code: string;
  message: string;
}

/** RFC 9457 ProblemDetail */
export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail?: string;
  code: string;
  requestId: string;
  errors?: FieldError[];
}

export interface MemberRef {
  id: string;
  fullName: string;
}

/* ================= Core Domain Entities (docs/10, 11, 14) ================= */

export interface User {
  id: string;
  fullName: string;
  email: string;
  title: string;
  status: AccountStatus;
  platformRole: PlatformRole;
  emailVerifiedAt: string | null;
  avatarInitials: string;
  avatarColor?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceSettings {
  name: string;
  allowExternalProjectInvitations: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  ownerId: string;
  settings: WorkspaceSettings;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  status: MembershipStatus;
  joinedAt: string;
  removedAt: string | null;
}

export interface Invitation {
  id: string;
  workspaceId: string;
  projectId: string | null;
  scope: InvitationScope;
  email: string;
  workspaceRole: WorkspaceRole | null;
  projectRole: ProjectRole | null;
  invitedByMemberId: string;
  status: InvitationStatus;
  deliveryStatus: DeliveryStatus;
  token: string;
  expiresAt: string;
  createdAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
}

/** 17 Boolean Toggles — OpenAPI ProjectSettings birebir uyumlu (docs/09, 10, 11, 14) */
export interface ProjectSettings {
  // Permissions (13 toggles)
  allowManagerInvite: boolean;
  allowTechLeadInvite: boolean;
  allowManagerAddMember: boolean;
  allowTechLeadAddMember: boolean;
  allowDeveloperCreateTask: boolean;
  allowAdminWork: boolean;
  allowManagerWork: boolean;
  allowTechLeadWork: boolean;
  allowTechLeadReview: boolean;
  allowTechLeadAuditView: boolean;
  allowDeveloperClaim: boolean;
  allowDeveloperRelease: boolean;
  allowDeveloperViewOthers: boolean;
  // Workflow (4 toggles)
  requireBranch: boolean;
  requireMergeRequest: boolean;
  reviewRequired: boolean;
  submissionNotesRequired: boolean;
}

export const DEFAULT_PROJECT_SETTINGS: ProjectSettings = {
  allowManagerInvite: false,
  allowTechLeadInvite: false,
  allowManagerAddMember: false,
  allowTechLeadAddMember: false,
  allowDeveloperCreateTask: false,
  allowAdminWork: false,
  allowManagerWork: false,
  allowTechLeadWork: false,
  allowTechLeadReview: false,
  allowTechLeadAuditView: false,
  allowDeveloperClaim: true,
  allowDeveloperRelease: true,
  allowDeveloperViewOthers: true,
  requireBranch: false,
  requireMergeRequest: false,
  reviewRequired: true,
  submissionNotesRequired: true,
};

export interface ProjectMember {
  id: string;
  workspaceId: string;
  projectId: string;
  workspaceMemberId: string;
  userId: string;
  role: ProjectRole;
  status: MembershipStatus;
  joinedAt: string;
  removedAt: string | null;
}

export interface Project {
  id: string;
  workspaceId: string;
  code: string; // ^[A-Z][A-Z0-9]{1,15}$ (immutable)
  name: string;
  description: string;
  leadId: string;
  color: string;
  startDate?: string;
  endDate?: string;
  repositoryUrl: string | null;
  defaultTargetBranch: string | null;
  nextTaskNumber: number;
  settings: ProjectSettings;
  createdAt: string;
  updatedAt: string;
}

export interface ProgressNote {
  id: string;
  taskId: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface Task {
  id: string;
  taskNumber: number;
  taskKey: string; // ör: CT-1
  workspaceId: string;
  projectId: string;
  title: string;
  description: string;
  taskType: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  reviewerId: string | null;
  reporterId: string;
  sourceBranch: string | null;
  targetBranch: string | null;
  mergeRequestUrl: string | null;
  dueDate: string | null; // YYYY-MM-DD
  startedAt: string | null;
  completedAt: string | null;
  version: number; // optimistic lock
  progressNotes: ProgressNote[];
  createdAt: string;
  updatedAt: string;
}

export interface TaskReview {
  id: string;
  submissionId: string;
  taskId: string;
  reviewerId: string;
  decision: ReviewDecision;
  feedback: string | null;
  reviewedAt: string;
}

export interface TaskSubmission {
  id: string;
  taskId: string;
  attemptNumber: number;
  submittedById: string;
  submissionNote: string | null;
  sourceBranch: string | null;
  targetBranch: string | null;
  mergeRequestUrl: string | null;
  reviewRequired: boolean;
  status: SubmissionStatus;
  submittedAt: string;
  review: TaskReview | null;
}

export interface Activity {
  id: string;
  scope: AuditScope;
  workspaceId: string | null;
  projectId: string | null;
  taskId: string | null;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  detail: string;
  occurredAt: string;
}

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  [AccountStatus.UNVERIFIED]: 'Doğrulanmadı',
  [AccountStatus.ACTIVE]: 'Aktif',
  [AccountStatus.SUSPENDED]: 'Askıda',
};

export const WORKSPACE_ROLE_LABELS: Record<WorkspaceRole, string> = {
  [WorkspaceRole.OWNER]: 'Workspace Sahibi',
  [WorkspaceRole.ADMIN]: 'Workspace Yöneticisi',
  [WorkspaceRole.MEMBER]: 'Üye',
};

export const PROJECT_ROLE_LABELS: Record<ProjectRole, string> = {
  [ProjectRole.PROJECT_ADMIN]: 'Proje Yöneticisi (Admin)',
  [ProjectRole.PROJECT_MANAGER]: 'Proje Yöneticisi',
  [ProjectRole.TECH_LEAD]: 'Teknik Lider',
  [ProjectRole.DEVELOPER]: 'Geliştirici',
  [ProjectRole.VIEWER]: 'İzleyici',
};

export const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = {
  [InvitationStatus.PENDING]: 'Bekliyor',
  [InvitationStatus.ACCEPTED]: 'Kabul Edildi',
  [InvitationStatus.EXPIRED]: 'Süresi Doldu',
  [InvitationStatus.REVOKED]: 'İptal Edildi',
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  [DeliveryStatus.PENDING]: 'Gönderiliyor',
  [DeliveryStatus.SENT]: 'Gönderildi',
  [DeliveryStatus.FAILED]: 'Gönderim Hatası',
};
