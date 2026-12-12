import {
  DEFAULT_PROJECT_SETTINGS,
  MembershipStatus,
  Project,
  ProjectMember,
  ProjectRole,
} from '../core/models';

export const MOCK_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    workspaceId: 'ws-1',
    code: 'CORE',
    name: 'Core Platform',
    description: 'Multi-tenant yetkilendirme, Workspace izolasyonu ve Spring Boot API altyapısı.',
    leadId: 'usr-1',
    color: '#4f46e5',
    startDate: '2026-02-15',
    endDate: '2026-12-30',
    repositoryUrl: 'https://github.com/taskflow/core-platform',
    defaultTargetBranch: 'main',
    nextTaskNumber: 105,
    settings: {
      ...DEFAULT_PROJECT_SETTINGS,
      allowTechLeadAddMember: true,
      allowTechLeadReview: true,
      allowTechLeadAuditView: true,
      requireBranch: true,
    },
    createdAt: '2026-02-15T09:00:00Z',
    updatedAt: '2026-12-09T10:00:00Z',
  },
  {
    id: 'proj-2',
    workspaceId: 'ws-1',
    code: 'WEB',
    name: 'Müşteri Portalı',
    description: 'Dış paydaşların talep açabildiği ve süreç durumunu takip edebildiği web uygulaması.',
    leadId: 'usr-2',
    color: '#0ea5e9',
    startDate: '2026-03-20',
    endDate: '2027-01-15',
    repositoryUrl: 'https://gitlab.com/taskflow/customer-portal',
    defaultTargetBranch: 'develop',
    nextTaskNumber: 42,
    settings: {
      ...DEFAULT_PROJECT_SETTINGS,
      requireBranch: true,
      requireMergeRequest: true,
    },
    createdAt: '2026-03-20T13:15:00Z',
    updatedAt: '2026-12-09T11:00:00Z',
  },
  {
    id: 'proj-3',
    workspaceId: 'ws-2',
    code: 'CT',
    name: 'ClimateTogether',
    description: 'Aile, STK ve kurum paydaşlarını buluşturan sürdürülebilirlik ve iklim platformu.',
    leadId: 'usr-2',
    color: '#10b981',
    startDate: '2026-03-01',
    endDate: '2027-06-01',
    repositoryUrl: 'https://gitlab.com/3g-vakfi/climatetogether',
    defaultTargetBranch: 'main',
    nextTaskNumber: 4,
    settings: {
      ...DEFAULT_PROJECT_SETTINGS,
      allowTechLeadAddMember: true,
      allowTechLeadReview: true,
      requireBranch: true,
    },
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-12-09T12:00:00Z',
  },
];

export const MOCK_PROJECT_MEMBERS: ProjectMember[] = [
  // Core Platform (ws-1)
  { id: 'pm-1', workspaceId: 'ws-1', projectId: 'proj-1', workspaceMemberId: 'wm-1', userId: 'usr-1', role: ProjectRole.PROJECT_ADMIN, status: MembershipStatus.ACTIVE, joinedAt: '2026-02-15T09:00:00Z', removedAt: null },
  { id: 'pm-2', workspaceId: 'ws-1', projectId: 'proj-1', workspaceMemberId: 'wm-5', userId: 'usr-5', role: ProjectRole.TECH_LEAD, status: MembershipStatus.ACTIVE, joinedAt: '2026-02-15T09:05:00Z', removedAt: null },
  { id: 'pm-3', workspaceId: 'ws-1', projectId: 'proj-1', workspaceMemberId: 'wm-3', userId: 'usr-3', role: ProjectRole.DEVELOPER, status: MembershipStatus.ACTIVE, joinedAt: '2026-02-15T09:10:00Z', removedAt: null },
  { id: 'pm-4', workspaceId: 'ws-1', projectId: 'proj-1', workspaceMemberId: 'wm-4', userId: 'usr-4', role: ProjectRole.DEVELOPER, status: MembershipStatus.ACTIVE, joinedAt: '2026-02-16T10:00:00Z', removedAt: null },

  // Müşteri Portalı (ws-1): Mehmet üye değil — AD-01 metadata vs content izolasyon testi!
  { id: 'pm-5', workspaceId: 'ws-1', projectId: 'proj-2', workspaceMemberId: 'wm-2', userId: 'usr-2', role: ProjectRole.PROJECT_ADMIN, status: MembershipStatus.ACTIVE, joinedAt: '2026-03-20T13:15:00Z', removedAt: null },
  { id: 'pm-6', workspaceId: 'ws-1', projectId: 'proj-2', workspaceMemberId: 'wm-3', userId: 'usr-3', role: ProjectRole.DEVELOPER, status: MembershipStatus.ACTIVE, joinedAt: '2026-03-21T08:30:00Z', removedAt: null },
  { id: 'pm-7', workspaceId: 'ws-1', projectId: 'proj-2', workspaceMemberId: 'wm-4', userId: 'usr-4', role: ProjectRole.DEVELOPER, status: MembershipStatus.ACTIVE, joinedAt: '2026-03-21T08:35:00Z', removedAt: null },

  // ClimateTogether (ws-2): Zeynep = PROJECT_ADMIN, Mehmet = TECH_LEAD, Emre & Elif = DEVELOPER
  { id: 'pm-8', workspaceId: 'ws-2', projectId: 'proj-3', workspaceMemberId: 'wm-6', userId: 'usr-2', role: ProjectRole.PROJECT_ADMIN, status: MembershipStatus.ACTIVE, joinedAt: '2026-03-01T10:00:00Z', removedAt: null },
  { id: 'pm-9', workspaceId: 'ws-2', projectId: 'proj-3', workspaceMemberId: 'wm-7', userId: 'usr-1', role: ProjectRole.TECH_LEAD, status: MembershipStatus.ACTIVE, joinedAt: '2026-03-01T10:05:00Z', removedAt: null },
  { id: 'pm-10', workspaceId: 'ws-2', projectId: 'proj-3', workspaceMemberId: 'wm-8', userId: 'usr-3', role: ProjectRole.DEVELOPER, status: MembershipStatus.ACTIVE, joinedAt: '2026-03-02T09:00:00Z', removedAt: null },
  { id: 'pm-11', workspaceId: 'ws-2', projectId: 'proj-3', workspaceMemberId: 'wm-9', userId: 'usr-6', role: ProjectRole.DEVELOPER, status: MembershipStatus.ACTIVE, joinedAt: '2026-03-02T09:10:00Z', removedAt: null },
];
