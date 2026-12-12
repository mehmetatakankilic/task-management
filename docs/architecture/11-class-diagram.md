# 11 — Class Diagram | Nesne Yönelimli Sistem Tasarımı

**Sürüm:** 0.1 — Tasarım taslağı

**Referans:** [ER Diagram](10-er-diagram.md), [RBAC](09-rbac-permission-matrix.md), [State Machines](08-state-machine-diagrams.md), [Functional Requirements](03-functional-requirements.md).

## 1. Tasarım yaklaşımı

15 entity sınıfı, 15 kalıcı değer enumu ve 10 uygulama servisi önerilir. Entity alanları ER/SQL taslağındaki sütunlara karşılık gelir; UUID, Instant, LocalDate, String, boolean ve sayısal tipler kullanılır. Enumlar veritabanında metin olarak saklanır; sıra numarası kullanılmaz. Her sınıfın private alanları ve iş odaklı metotları vardır; genel setStatus/setRole veya entity üzerinden toplu update yoktur. DTO, repository, adapter ve controller katmanları ayrıca tasarlanacaktır.

### UML okuma

- Association: düz çizgi, kaynak FK ilişkisi; referanslar UUID alanlarıyla gösterilir. Bu, her ilişkinin JPA nesne navigasyonu olarak zorunlu eşlenmesi demek değildir.
- Dependency: kesik ok; servis, repository veya iş servisinden yararlanır.
- Multiplicity 0..1/0..* DB taslağındaki üst sınırlar; settings oluşturma transaction’ında tam bir adet olmalıdır.
- Fiziksel cascade delete kullanılmadığı için composition simgesi bilinçli kullanılmadı; mantıksal sahiplik, yaşam döngüsü ve silme kuralı farklıdır.
- Domain metotları tek nesne geçişini yürütür; farklı nesneleri kapsayan üyelik, yetkilendirme, kilit ve audit kontrolleri service transaction’ına aittir.

## 2. Class diagram kaynakları

### CD-G01 — Kimlik ve oturum

[Mermaid kaynağı](11-class-diagram/01-identity.mmd)

```mermaid
classDiagram
    direction TB
    class User {
        -UUID id
        -String email
        -String fullName
        -String passwordHash
        -UserStatus status
        -PlatformRole platformRole
        -Instant emailVerifiedAt
        -Instant createdAt
        -Instant updatedAt
        +verifyEmail(Instant now)
        +changePasswordHash(String hash)
        +suspend()
        +restore()
    }
    class AuthToken {
        -UUID id
        -UUID userId
        -TokenPurpose purpose
        -String tokenHash
        -Instant createdAt
        -Instant expiresAt
        -Instant consumedAt
        -Instant revokedAt
        +isUsable(Instant now) boolean
        +consume(Instant now)
        +revoke(Instant now)
    }
    class UserSession {
        -UUID id
        -UUID userId
        -String tokenHash
        -Instant createdAt
        -Instant expiresAt
        -Instant revokedAt
        +isValid(Instant now) boolean
        +revoke(Instant now)
    }
    User "1" -- "0..*" AuthToken : userId
    User "1" -- "0..*" UserSession : userId
```

### CD-G02 — Workspace ve üyelik

[Mermaid kaynağı](11-class-diagram/02-workspace.mmd)

```mermaid
classDiagram
    direction TB
    class User {
        -UUID id
        -String email
        -String fullName
        -String passwordHash
        -UserStatus status
        -PlatformRole platformRole
        -Instant emailVerifiedAt
        -Instant createdAt
        -Instant updatedAt
        +verifyEmail(Instant now)
        +changePasswordHash(String hash)
        +suspend()
        +restore()
    }
    class Workspace {
        -UUID id
        -String name
        -UUID createdBy
        -Instant createdAt
        -Instant updatedAt
        +rename(String name)
    }
    class WorkspaceSettings {
        -UUID workspaceId
        -boolean allowExternalProjectInvitations
        -Instant updatedAt
        +setExternalProjectInvitations(boolean allowed)
    }
    class WorkspaceMember {
        -UUID id
        -UUID workspaceId
        -UUID userId
        -WorkspaceRole role
        -MembershipStatus status
        -Instant joinedAt
        -Instant removedAt
        +changeRole(WorkspaceRole role)
        +remove(Instant now)
    }
    User "1" -- "0..*" Workspace : createdBy
    Workspace "1" -- "0..1" WorkspaceSettings : workspaceId
    Workspace "1" -- "0..*" WorkspaceMember : workspaceId
    User "1" -- "0..*" WorkspaceMember : userId
```

### CD-G03 — Proje, ayarlar ve davet

[Mermaid kaynağı](11-class-diagram/03-project.mmd)

```mermaid
classDiagram
    direction TB
    class Workspace {
        -UUID id
        -String name
        -UUID createdBy
        -Instant createdAt
        -Instant updatedAt
        +rename(String name)
    }
    class WorkspaceMember {
        -UUID id
        -UUID workspaceId
        -UUID userId
        -WorkspaceRole role
        -MembershipStatus status
        -Instant joinedAt
        -Instant removedAt
        +changeRole(WorkspaceRole role)
        +remove(Instant now)
    }
    class Project {
        -UUID id
        -UUID workspaceId
        -String code
        -String name
        -String description
        -String repositoryUrl
        -String defaultTargetBranch
        -long nextTaskNumber
        -UUID createdByMemberId
        -Instant createdAt
        -Instant updatedAt
        +rename(String name)
        +allocateTaskNumber() long
    }
    class ProjectSettings {
        -UUID projectId
        -UUID workspaceId
        -boolean allowManagerInvite
        -boolean allowTechLeadInvite
        -boolean allowManagerAddMember
        -boolean allowTechLeadAddMember
        -boolean allowDeveloperCreateTask
        -boolean allowAdminWork
        -boolean allowManagerWork
        -boolean allowTechLeadWork
        -boolean allowTechLeadReview
        -boolean allowTechLeadAuditView
        -boolean requireBranch
        -boolean requireMergeRequest
        -boolean reviewRequired
        -boolean submissionNotesRequired
        -boolean allowDeveloperClaim
        -boolean allowDeveloperRelease
        -boolean allowDeveloperViewOthers
        -Instant updatedAt
        +applyValidatedPolicy(ProjectPolicyChange change)
    }
    class ProjectMember {
        -UUID id
        -UUID workspaceId
        -UUID projectId
        -UUID workspaceMemberId
        -ProjectRole role
        -MembershipStatus status
        -Instant joinedAt
        -Instant removedAt
        +changeRole(ProjectRole role)
        +remove(Instant now)
    }
    class Invitation {
        -UUID id
        -UUID workspaceId
        -UUID projectId
        -InvitationScope scope
        -String email
        -WorkspaceRole workspaceRole
        -ProjectRole projectRole
        -UUID invitedByMemberId
        -String tokenHash
        -InvitationStatus status
        -DeliveryStatus deliveryStatus
        -Instant createdAt
        -Instant expiresAt
        -Instant acceptedAt
        -UUID acceptedByUserId
        -Instant revokedAt
        +isPendingAndUnexpired(Instant now) boolean
        +accept(UUID userId, Instant now)
        +expire(Instant now)
        +revoke(Instant now)
        +markDelivery(DeliveryStatus status)
    }
    class User {
        -UUID id
        -String email
        -String fullName
        -String passwordHash
        -UserStatus status
        -PlatformRole platformRole
        -Instant emailVerifiedAt
        -Instant createdAt
        -Instant updatedAt
        +verifyEmail(Instant now)
        +changePasswordHash(String hash)
        +suspend()
        +restore()
    }
    User "1" -- "0..*" Workspace : createdBy
    Workspace "1" -- "0..*" WorkspaceMember : workspaceId
    User "1" -- "0..*" WorkspaceMember : userId
    Workspace "1" -- "0..*" Project : workspaceId
    WorkspaceMember "1" -- "0..*" Project : createdByMemberId
    Project "1" -- "0..1" ProjectSettings : projectId
    Project "1" -- "0..*" ProjectMember : projectId
    WorkspaceMember "1" -- "0..*" ProjectMember : workspaceMemberId
    Workspace "1" -- "0..*" Invitation : workspaceId
    Project "0..1" -- "0..*" Invitation : projectId
    WorkspaceMember "1" -- "0..*" Invitation : invitedByMemberId
    User "0..1" -- "0..*" Invitation : acceptedByUserId
```

### CD-G04 — Görev, ilerleme, teslim ve inceleme

[Mermaid kaynağı](11-class-diagram/04-task-review.mmd)

```mermaid
classDiagram
    direction TB
    class Project {
        -UUID id
        -UUID workspaceId
        -String code
        -String name
        -String description
        -String repositoryUrl
        -String defaultTargetBranch
        -long nextTaskNumber
        -UUID createdByMemberId
        -Instant createdAt
        -Instant updatedAt
        +rename(String name)
        +allocateTaskNumber() long
    }
    class ProjectMember {
        -UUID id
        -UUID workspaceId
        -UUID projectId
        -UUID workspaceMemberId
        -ProjectRole role
        -MembershipStatus status
        -Instant joinedAt
        -Instant removedAt
        +changeRole(ProjectRole role)
        +remove(Instant now)
    }
    class Task {
        -UUID id
        -UUID workspaceId
        -UUID projectId
        -long taskNumber
        -String title
        -String description
        -TaskType taskType
        -TaskPriority priority
        -TaskStatus status
        -UUID createdByMemberId
        -UUID assigneeMemberId
        -String sourceBranch
        -String targetBranch
        -String mergeRequestUrl
        -LocalDate dueDate
        -Instant startedAt
        -Instant completedAt
        -long version
        -Instant createdAt
        -Instant updatedAt
        +assign(UUID memberId)
        +claim(UUID memberId, Instant now)
        +start(UUID memberId, Instant now)
        +release()
        +updateMetadata(TaskMetadata change)
        +updateTechnicalInfo(TechnicalInfo info)
        +submit(boolean reviewRequired, Instant now)
        +approve(Instant now)
        +requestRevision()
    }
    class TaskProgressNote {
        -UUID id
        -UUID workspaceId
        -UUID projectId
        -UUID taskId
        -UUID authorMemberId
        -String body
        -Instant createdAt
    }
    class TaskSubmission {
        -UUID id
        -UUID workspaceId
        -UUID projectId
        -UUID taskId
        -UUID submittedByMemberId
        -int attemptNumber
        -String submissionNote
        -String sourceBranch
        -String targetBranch
        -String mergeRequestUrl
        -boolean reviewRequired
        -SubmissionStatus status
        -Instant submittedAt
        +approve()
        +requestRevision()
    }
    class TaskReview {
        -UUID id
        -UUID workspaceId
        -UUID projectId
        -UUID submissionId
        -UUID reviewerMemberId
        -ReviewDecision decision
        -String feedback
        -Instant reviewedAt
    }
    Project "1" -- "0..*" ProjectMember : projectId
    Project "1" -- "0..*" Task : projectId
    ProjectMember "1" -- "0..*" Task : createdByMemberId
    ProjectMember "0..1" -- "0..*" Task : assigneeMemberId
    Task "1" -- "0..*" TaskProgressNote : taskId
    ProjectMember "1" -- "0..*" TaskProgressNote : authorMemberId
    Task "1" -- "0..*" TaskSubmission : taskId
    ProjectMember "1" -- "0..*" TaskSubmission : submittedByMemberId
    TaskSubmission "1" -- "0..1" TaskReview : submissionId
    ProjectMember "1" -- "0..*" TaskReview : reviewerMemberId
```

### CD-G05 — Denetim

[Mermaid kaynağı](11-class-diagram/05-audit.mmd)

```mermaid
classDiagram
    direction TB
    class User {
        -UUID id
        -String email
        -String fullName
        -String passwordHash
        -UserStatus status
        -PlatformRole platformRole
        -Instant emailVerifiedAt
        -Instant createdAt
        -Instant updatedAt
        +verifyEmail(Instant now)
        +changePasswordHash(String hash)
        +suspend()
        +restore()
    }
    class Workspace {
        -UUID id
        -String name
        -UUID createdBy
        -Instant createdAt
        -Instant updatedAt
        +rename(String name)
    }
    class Project {
        -UUID id
        -UUID workspaceId
        -String code
        -String name
        -String description
        -String repositoryUrl
        -String defaultTargetBranch
        -long nextTaskNumber
        -UUID createdByMemberId
        -Instant createdAt
        -Instant updatedAt
        +rename(String name)
        +allocateTaskNumber() long
    }
    class ActivityLog {
        -UUID id
        -AuditScope scope
        -UUID workspaceId
        -UUID projectId
        -UUID actorUserId
        -String action
        -String entityType
        -UUID entityId
        -Map~String,Object~ details
        -Instant occurredAt
    }
    User "1" -- "0..*" Workspace : createdBy
    Workspace "1" -- "0..*" Project : workspaceId
    Workspace "0..1" -- "0..*" ActivityLog : workspaceId
    Project "0..1" -- "0..*" ActivityLog : projectId
    User "0..1" -- "0..*" ActivityLog : actorUserId
```

### CD-G06 — Enum sınıfları

[Mermaid kaynağı](11-class-diagram/06-enums.mmd)

```mermaid
classDiagram
    direction TB
    class UserStatus {
        <<enumeration>>
        UNVERIFIED
        ACTIVE
        SUSPENDED
    }
    class PlatformRole {
        <<enumeration>>
        USER
        PLATFORM_ADMIN
    }
    class TokenPurpose {
        <<enumeration>>
        EMAIL_VERIFY
        PASSWORD_RESET
    }
    class WorkspaceRole {
        <<enumeration>>
        OWNER
        ADMIN
        MEMBER
    }
    class MembershipStatus {
        <<enumeration>>
        ACTIVE
        REMOVED
    }
    class ProjectRole {
        <<enumeration>>
        PROJECT_ADMIN
        PROJECT_MANAGER
        TECH_LEAD
        DEVELOPER
        VIEWER
    }
    class InvitationScope {
        <<enumeration>>
        WORKSPACE
        PROJECT
    }
    class InvitationStatus {
        <<enumeration>>
        PENDING
        ACCEPTED
        EXPIRED
        REVOKED
    }
    class DeliveryStatus {
        <<enumeration>>
        PENDING
        SENT
        FAILED
    }
    class TaskType {
        <<enumeration>>
        SOFTWARE
        GENERAL
    }
    class TaskPriority {
        <<enumeration>>
        LOW
        MEDIUM
        HIGH
        CRITICAL
    }
    class TaskStatus {
        <<enumeration>>
        TODO
        IN_PROGRESS
        IN_REVIEW
        DONE
    }
    class SubmissionStatus {
        <<enumeration>>
        PENDING_REVIEW
        APPROVED
        REVISION_REQUESTED
        AUTO_COMPLETED
    }
    class ReviewDecision {
        <<enumeration>>
        APPROVED
        REVISION_REQUESTED
    }
    class AuditScope {
        <<enumeration>>
        PLATFORM
        WORKSPACE
        PROJECT
    }
```

### CD-G07 — Kimlik, üyelik ve yetki servisleri

[Mermaid kaynağı](11-class-diagram/07-services-access.mmd)

```mermaid
classDiagram
    direction TB
    class AuthService {
        +register(RegisterCommand command)
        +verifyEmail(String rawToken)
        +login(LoginCommand command) SessionResult
        +logout(UUID sessionId)
        +resetPassword(ResetPasswordCommand command)
        +updateProfile(ProfileCommand command)
    }
    class WorkspaceService {
        +create(CreateWorkspaceCommand command) UUID
        +updateSettings(WorkspaceSettingsCommand command)
        +transferOwnership(TransferOwnershipCommand command)
        +removeMember(RemoveMemberCommand command)
        +listAccessible() WorkspaceList
    }
    class ProjectService {
        +create(CreateProjectCommand command) UUID
        +configure(ProjectSettingsCommand command)
        +addMember(AddMemberCommand command)
        +changeRole(ChangeRoleCommand command)
        +removeMember(RemoveMemberCommand command)
    }
    class InvitationService {
        +invite(InviteCommand command) UUID
        +accept(AcceptInvitationCommand command)
        +revoke(UUID invitationId)
        +resend(UUID invitationId) UUID
        +list(InvitationQuery query) InvitationList
    }
    class PermissionService {
        +require(ActorContext actor, ResourceScope scope, Permission permission)
        +can(ActorContext actor, ResourceScope scope, Permission permission) boolean
        +requireGrantableRole(ActorContext actor, ResourceScope scope, String role)
    }
    class AuthTokenRepository {
        <<interface>>
    }
    class InvitationRepository {
        <<interface>>
    }
    class MailGateway {
        <<interface>>
    }
    class MembershipRepository {
        <<interface>>
    }
    class PasswordHasher {
        <<interface>>
    }
    class ProjectRepository {
        <<interface>>
    }
    class UserRepository {
        <<interface>>
    }
    class UserSessionRepository {
        <<interface>>
    }
    class WorkspaceRepository {
        <<interface>>
    }
    AuthService ..> UserRepository
    AuthService ..> AuthTokenRepository
    AuthService ..> UserSessionRepository
    AuthService ..> PasswordHasher
    AuthService ..> MailGateway
    AuthService ..> AuditService
    WorkspaceService ..> WorkspaceRepository
    WorkspaceService ..> MembershipRepository
    WorkspaceService ..> PermissionService
    WorkspaceService ..> AuditService
    ProjectService ..> ProjectRepository
    ProjectService ..> MembershipRepository
    ProjectService ..> PermissionService
    ProjectService ..> AuditService
    InvitationService ..> InvitationRepository
    InvitationService ..> MembershipRepository
    InvitationService ..> PermissionService
    InvitationService ..> MailGateway
    InvitationService ..> AuditService
    PermissionService ..> MembershipRepository
    PermissionService ..> ProjectRepository
    PermissionService ..> UserRepository
```

### CD-G08 — Görev, teslim, inceleme ve denetim servisleri

[Mermaid kaynağı](11-class-diagram/08-services-workflow.mmd)

```mermaid
classDiagram
    direction TB
    class TaskService {
        +create(CreateTaskCommand command) UUID
        +assign(AssignTaskCommand command)
        +claim(TaskCommand command)
        +start(TaskCommand command)
        +release(TaskCommand command)
        +updateMetadata(UpdateTaskCommand command)
        +addProgressNote(ProgressNoteCommand command)
        +updateTechnicalInfo(TechnicalInfoCommand command)
        +board(BoardQuery query) TaskBoard
    }
    class SubmissionService {
        +submit(SubmitTaskCommand command) UUID
        +resubmit(SubmitTaskCommand command) UUID
        +history(TaskQuery query) SubmissionList
    }
    class ReviewService {
        +queue(ReviewQuery query) ReviewList
        +approve(ReviewCommand command)
        +requestRevision(ReviewCommand command)
    }
    class AuditService {
        +record(AuditEvent event)
        +list(AuditQuery query) AuditList
    }
    class PlatformService {
        +listOperations(PlatformQuery query) OperationList
        +suspendAccount(UUID userId)
        +restoreAccount(UUID userId)
    }
    class ActivityLogRepository {
        <<interface>>
    }
    class MembershipRepository {
        <<interface>>
    }
    class ProjectRepository {
        <<interface>>
    }
    class ReviewRepository {
        <<interface>>
    }
    class SubmissionRepository {
        <<interface>>
    }
    class TaskRepository {
        <<interface>>
    }
    class UserRepository {
        <<interface>>
    }
    class UserSessionRepository {
        <<interface>>
    }
    TaskService ..> TaskRepository
    TaskService ..> ProjectRepository
    TaskService ..> MembershipRepository
    TaskService ..> PermissionService
    TaskService ..> AuditService
    SubmissionService ..> TaskRepository
    SubmissionService ..> SubmissionRepository
    SubmissionService ..> ProjectRepository
    SubmissionService ..> MembershipRepository
    SubmissionService ..> PermissionService
    SubmissionService ..> AuditService
    ReviewService ..> TaskRepository
    ReviewService ..> SubmissionRepository
    ReviewService ..> ReviewRepository
    ReviewService ..> MembershipRepository
    ReviewService ..> PermissionService
    ReviewService ..> AuditService
    AuditService ..> ActivityLogRepository
    AuditService ..> PermissionService
    PlatformService ..> UserRepository
    PlatformService ..> UserSessionRepository
    PlatformService ..> PermissionService
    PlatformService ..> AuditService
```

## 3. Entity–table eşlemesi

| Entity | Tablo | Sorumluluk |
|---|---|---|
| User | users | Global hesap |
| AuthToken | auth_tokens | Doğrulama/sıfırlama |
| UserSession | user_sessions | İptal edilebilir oturum |
| Workspace | workspaces | Tenant |
| WorkspaceSettings | workspace_settings | Tenant politikası |
| WorkspaceMember | workspace_members | Üyelik dönemi |
| Project | projects | Proje ve görev sayacı |
| ProjectSettings | project_settings | Proje kuralları |
| ProjectMember | project_members | Proje rolü ve üyelik dönemi |
| Invitation | invitations | Süreli davet |
| Task | tasks | Görev güncel durumu |
| TaskProgressNote | task_progress_notes | Geçmiş ilerleme notu |
| TaskSubmission | task_submissions | Teslim snapshot ve durumu |
| TaskReview | task_reviews | Tek nihai inceleme kararı |
| ActivityLog | activity_logs | Append-only denetim |

## 4. Servis sözleşmeleri ve transaction sınırları

| Servis | FR | Sorumluluk ve sınır |
|---|---|---|
| AuthService | 001–006 | Parola hash, süreli token, oturum iptali; ham sırları loglama. Kayıt/doğrulama ve reset kontrollü; e-posta gönderimi commit sonrası, hata takibi. |
| WorkspaceService | 007–012 | Workspace, settings, OWNER atomik; üyelik çıkarma, son sahip, bağlı projelerin erişimi. |
| ProjectService | 019–025 | Proje + settings + ilk PROJECT_ADMIN atomik; üye/rol düzenleme, ayar sınırları. |
| InvitationService | 013–018 | Davet tokenı özeti, gönderenin güncel izni, e-posta eşleşmesi; kabul ve üyelikler atomik. Yeniden gönderim eski daveti iptal eder. |
| PermissionService | 026 | Aktif hesap, scoped RBAC, kaynak, üyelik ve durum/politika; deny-by-default. Rol verme sınırı, kendi kaynak sahipliği. |
| TaskService | 027–036 | Tek sorumlu, TODO ataması, atomik claim, durum ve alan kısıtları; projeye özel numara; notları koru. |
| SubmissionService | 037,041–042 | Güncel görev kilidi, doğrulama, yeni teslim snapshot ve görev durumu tek işlem. |
| ReviewService | 038–040 | Güncel bekleyen teslim; farklı kullanıcı hesabı; tek karar, revizyon mesajı ve görev durumu atomik. |
| PlatformService | 043 | Operasyonel metadata ve hesap askıya alma/geri açma; müşteri içeriği yok. |
| AuditService | 044–045 | Başarılı kritik mutasyonla aynı transaction; kapsamlı read filtre, sır içermeyen append-only kayıt. |

## 5. Repository ve teknik portlar

| Port | Önerilen işlemler |
|---|---|
| UserRepository | findByNormalizedEmail, findById, save |
| AuthTokenRepository | findUsableForUpdate, save, revokeOutstanding |
| UserSessionRepository | findActiveByHash, save, revokeByUser |
| WorkspaceRepository | findScoped, lockWorkspace, save, saveSettings |
| MembershipRepository | findActiveWorkspaceMember, findActiveProjectMember, listScoped, saveWorkspaceMember, saveProjectMember |
| ProjectRepository | findScoped, findSettingsScoped, lockProject, allocateTaskNumber, save, saveSettings |
| InvitationRepository | findByTokenHashForUpdate, findScoped, listScoped, save |
| TaskRepository | findScoped, lockScoped, claimIfUnassigned, listBoardScoped, findMyTasks, save, appendNote |
| SubmissionRepository | findCurrentPendingScoped, nextAttemptNumber, listByTaskScoped, save |
| ReviewRepository | findBySubmissionScoped, insertDecision |
| ActivityLogRepository | append, listScoped |
| PasswordHasher | hash, matches |
| MailGateway | sendVerification, sendPasswordReset, sendInvitation |

Repository portları tek bir interface altında birden fazla yakın aggregate persist işlemini kapsayabilir; JPA adapter sınıfları daha sonra ayrı repository'lere ayrılabilir. Her scope sorgusu workspaceId ve gerekiyorsa projectId taşır. Normal API hiçbir zaman tenant filtrelemesi olmayan findAll kullanmaz. Auth token lookup istisnası hash üzerinden, sonuç kabul sırasında e-posta ve kapsam kontrolüne tabidir.

## 6. Value object ve DTO taslağı

| Sınıf | Alanlar / amaç |
|---|---|
| ActorContext | userId, sessionId; kimlik doğrulama sonucundan, istemciden değil |
| ResourceScope | workspaceId, projectId (gerekirse null), scopeKind; geçerli kombinasyonlar |
| Permission | Sabit kod enumu; 09 RBAC dokümanındaki izin adları kaynak |
| TaskMetadata | title, description, priority, dueDate; status/assignee içermez |
| TechnicalInfo | sourceBranch, targetBranch, mergeRequestUrl |
| ProjectPolicyChange | Yalnız izin verilen project_settings alanları |
| AuditEvent | actorUserId, scope, action, entityType, entityId, güvenli değişiklik özeti |
| Command/Query/Result DTO | Her servis metodunda işleme özel giriş/çıkış; API dizaynında kesin sözleşme |

DTO adları şematik olup henüz Java sınıfı olarak uygulanmadı. Entity hash/token alanları response DTO'larına asla taşınmaz. ActorContext doğrulanmış session üzerinden oluşturulur; permission kontrolü için geçerli üyelik güncel veriden okunur.

## 7. Domain iş kuralları

- Task.claim yalnız TODO + boş sorumlu; Task.start yalnız atanmış TODO sahibi. Normal assign TODO ile sınırlı önerisi; atama durumu değiştirmez.
- Task.release IN_PROGRESS → TODO; assignee kaldırılır, eski notlar ve teslimler korunur.
- Task.submit IN_PROGRESS → IN_REVIEW veya DONE; SubmissionService aynı transaction'da yeni TaskSubmission yaratır. reviewRequired snapshot saklanır.
- Task.approve / requestRevision yalnız IN_REVIEW ve güncel bekleyen teslim. TaskSubmission kararı, TaskReview kaydı, görev durumu ve audit aynı transaction. Kullanıcı hesabı karşılaştırılır; farklı üyelik dönemiyle öz-onay olmaz. Revizyon gerekçesi boş olamaz.
- Terminal teslimin içerik alanları değişmez. DONE görev için yeniden açma MVP dışıdır.
- Üyelik kaldırma soft state geçişidir. Son sahip/ilk yönetici, aktif görev çözümü ve güvenlik iptali üst serviste yürütülür.
- ProjectSettings tek başına yetki vermez; sabit permission matrisindeki değiştirilebilir izinleri etkiler. Kendi rolünü yükseltme, tenant izolasyonu ve rol devri sınırı değiştirilemez.
- AuthToken ve Invitation için hash, son geçerlilik, tüketim ve iptal kontrolü; ham token sadece taşıma sırasında kullanılır. MailGateway external delivery commit sonrasında; hata kaydında sır bulunmaz.
- Entity davranışları dış sistemi çağırmaz. Zaman değerleri uygulama servisince verilir.

## 8. Önerilen Java paketleri

```text
com.example.taskmanagement/
  identity/       domain, application, infrastructure, api
  workspace/      domain, application, infrastructure, api
  project/        domain, application, infrastructure, api
  invitation/     domain, application, infrastructure, api
  task/           domain, application, infrastructure, api
  review/         application, api
  authorization/  application, policy
  audit/          domain, application, infrastructure, api
  platform/       application, api
  shared/         error, clock, scope
```

Modular Monolith taslak yerleşimi; task teslim ve review entity'leri task domain içinde birlikte tutulabilir. Modüller arası doğrudan repository erişimi yerine sahip modülün uygulama portları tercih edilir; diyagramdaki repository bağlantıları mantıksal veri bağımlılığıdır. Transaction tasarımı aynı veritabanı içinde kalır. API yolları ve Spring konfigürasyonu sonraki belgelerde kesinleşir.

## 9. Doğrulama ve açık kararlar

- 15 sınıfın alanları SQL taslağından taşınmıştır; enum değerleri SQL CHECK kısıtları ve 08 durum makineleriyle uyumludur. 27 FK ilişkisinin her biri kaynak modelde bulunur; ilgili modül diyagramlarına dahil edilmiştir.
- Üyelik dönemleri, kişisel proje profili, role delegation varsayılanları, Workspace/Project arşivleme, acil erişim iptali ve açık görev kurtarma önceki taslaklardaki açık kararlardır. Workspace status komutu, fiziksel silme ve özel rol tablosu eklenmemiştir.
- Metot, port ve paket adları öneridir; Java implementasyonu, derleme, JPA mapping veya Mermaid render testleri yapılmamıştır.
- RBAC güvenlik testi ve transaction senaryoları önceki 09 ve 10 belgelerindeki test planlarından yürütülecektir.

## 10. Sonraki aşama

`12-sequence-diagrams.md` — kayıt/giriş, Workspace ve proje oluşturma, davet kabulü, görev üstlenme, teslim, onay ve revizyon sıralı etkileşimleri.

