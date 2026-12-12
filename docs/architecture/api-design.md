# 14 — API Design | REST API Tasarımı

**Sürüm:** 0.1 — Uygulamaya esas sözleşme taslağı. Backend henüz çalışır durumda değildir.

Referanslar: [FR](../analysis/functional-requirements.md), [NFR](../analysis/non-functional-requirements.md), [Use Case](../analysis/use-case-specifications.md), [RBAC](rbac-permission-matrix.md), [ER](er-diagram.md), [Class](class-diagram.md), [Sequence](sequence-diagrams.md), [Architecture](system-architecture.md).

[OpenAPI YAML](api-design/openapi.yaml) — OpenAPI 3.1.0; Swagger Editor/uyumlu araçlarda açılabilecek sözleşme. [Test planı](api-design/acceptance-tests.md).

## 1. REST sözleşme kararları

- Base URL: `/api/v1`. Angular aynı origin üzerinden çağırır. Kaynak kimlikleri UUID, JSON alanları camelCase, DB snake_case, zaman UTC ISO 8601, dueDate YYYY-MM-DD.
- GET salt okunur; POST create/action; PATCH yalnız izinli kısmi alanlar; PUT belirlenmiş alt kaynağın tamamı; DELETE mantıksal üyelik sonlandırma. 204 body yok. 201 yaratılan kaynak DTO; Location varsa GET yolu.
- API path'inde Workspace ve Project birlikte taşınır. İstemci hiçbir zaman actorUserId, creator, reviewer, permission, status veya audit kaydı göndererek yetki belirlemez. Sistem bunları doğrulanmış oturum ve iş kuralından çıkarır.
- Listeler page=0, size=25, maksimum 100. Response: items, page, size, totalElements, totalPages. Tüm sayımlar aynı scope/visibility filtresiyle. Kanban her sütun için status filtreli çağrı; tüm görevleri indirme yok. Sıra görev numarası ve id; tarih geçmişinde timestamp + id, diğer listelerde kararlı id. my-tasks scope filtreleri birlikte tutarlı olmalı.
- Çıktı DTO'su hiçbir passwordHash, tokenHash, ham oturum tokenı veya tenant dışı içerik taşımaz. PATCH gönderilmeyen alanı değiştirmez; açık null yalnız nullable alanları temizler. Bilinmeyen alan reddedilir. Tek role/grant sınırı ve görev state makinesi 09/08'e bağlıdır.
- Genel task status PATCH yok. Claim/start/release/submit/approve/revision ayrı iş komutları. Tüm mevcut Task yazmalarında expectedVersion zorunludur; 409 çatışma sonrasında GET ile son durum yüklenir. Atama TODO, not/teknik alanlar IN_PROGRESS, DONE terminal. Tek bir assignment ve submission snapshot. Eşzamanlı kontrol server transaction'ında.
- Tekrarlanan POST'larda otomatik retry yok; sonucu belirsiz ağ hatasında GET/liste ile doğrulama. Claim/review/invitation tekillikleri DB kontrolleriyle; aynı başarılı işlem yeniden gönderilirse 409 veya genel geçersiz token yanıtı, yeni kayıt yok. Idempotency-Key tablosu MVP dışında.
- API detayları önceki açık iş politikalarını değiştirmez (AD-01–09). İzin anahtarları 09 belgesindeki kodlardır; PUBLIC/ACTIVE_SESSION altyapısal erişim koşuludur.

## 2. Authentication, CSRF ve yetki

13 ADR-05'e göre opaque session. `GET /auth/csrf` token ve header adını verir; `POST /auth/login` geçerli CSRF ile giriş yapar, HttpOnly Secure SameSite=Lax `__Host-session` cookie döner. SessionView yalnız hesap ve expiresAt içerir; token body veya localStorage'a konmaz. Cookie süresi 12 saat önerisi; server iptal/süre kontrolü her istekte. Logout sonrası cookie silinir.

Anonim bootstrap için kısa süreli (öneri 15 dk) `__Host-csrf-context` Secure HttpOnly SameSite=Lax Path=/ cookie ve bağlama imzalı CSRF token. Anonim POST yalnız bu cookie + header veya geçerli authenticated session + sessiona bağlı header ile. Oturum varsa anonim fallback kullanılmaz; login/logout sonrası yeni bootstrap. Header token ve cookie bağını, Origin ve içerik tipini doğrula. CSRF mekanizması 13'teki tasarımın somut kontrat önerisidir, güvenlik testi şart. Public route anonim erişime açık demek; mutasyon CSRF'den muaf değil. Cookie dev ortamında HTTPS veya ayrı, güvenli dev profiliyle test edilir.

İzin sırası: aktif account/session -> scope -> aktif Workspace/Project membership veya açık yönetim scope -> permission -> role grant/ownership/state/policy -> aynı transaction ve audit. PRIVATE resource başka tenant veya görünmez projeyse 404; bilinen görünür kapsamda izin yoksa 403. API role filtrelemesini UI guard'a bırakmaz. 09'daki workspace admin yalnız metadata ve açık proje üyelik yönetimi; özel task/submission/audit içeriğine otomatik erişmez.

## 3. Endpoint kataloğu

**Toplam:** 69 operasyon, 58 path, 71 DTO/schema ve 32 kabul testi.

Aşağıdaki yol örneklerinin önüne `/api/v1` eklenir. İstek ve yanıt şemalarının tüm alanları YAML'da. FR-026 ve FR-044 çapraz kesen kurallar; FR-044 için kullanıcıya audit yazma endpoint'i yok.

### Auth

| HTTP | Path | FR | İzin | Request → Response |
|---|---|---|---|---|
| GET | `/auth/csrf` | NFR-011 | PUBLIC | — → 200 CsrfToken |
| POST | `/auth/register` | 001 | ACCOUNT_REGISTER | RegisterRequest → 202 Message |
| POST | `/auth/verify-email` | 002 | EMAIL_VERIFY | TokenRequest → 204 — |
| POST | `/auth/verification/resend` | 002 | EMAIL_VERIFY | EmailRequest → 202 Message |
| POST | `/auth/login` | 003 | ACCOUNT_LOGIN | LoginRequest → 200 SessionView |
| GET | `/auth/session` | 003 | ACTIVE_SESSION | — → 200 SessionView |
| POST | `/auth/logout` | 004 | ACCOUNT_LOGOUT | — → 204 — |
| POST | `/auth/password-reset/request` | 005 | PASSWORD_RESET | EmailRequest → 202 Message |
| POST | `/auth/password-reset/confirm` | 005 | PASSWORD_RESET | ResetPasswordRequest → 204 — |
| GET | `/me` | 006 | ACTIVE_SESSION | — → 200 UserProfile |
| PATCH | `/me` | 006 | PROFILE_UPDATE | ProfileUpdate → 200 UserProfile |

### Workspace

| HTTP | Path | FR | İzin | Request → Response |
|---|---|---|---|---|
| GET | `/workspaces` | 008 | WORKSPACE_LIST | — → 200 WorkspaceViewPage |
| POST | `/workspaces` | 007 | WORKSPACE_CREATE | WorkspaceCreate → 201 WorkspaceView |
| GET | `/workspaces/{workspaceId}` | 008 | WORKSPACE_VIEW | — → 200 WorkspaceView |
| GET | `/workspaces/{workspaceId}/settings` | 009 | WORKSPACE_SETTINGS_UPDATE | — → 200 WorkspaceSettings |
| PATCH | `/workspaces/{workspaceId}/settings` | 009 | WORKSPACE_SETTINGS_UPDATE | WorkspaceSettingsPatch → 200 WorkspaceSettings |
| GET | `/workspaces/{workspaceId}/members` | 010 | WORKSPACE_MEMBERS_MANAGE | — → 200 WorkspaceMemberPage |
| PATCH | `/workspaces/{workspaceId}/members/{workspaceMemberId}/role` | 010 | WORKSPACE_MEMBERS_MANAGE | WorkspaceRoleChange → 200 WorkspaceMember |
| POST | `/workspaces/{workspaceId}/ownership-transfer` | 011 | WORKSPACE_OWNERSHIP_TRANSFER | OwnershipTransfer → 204 — |
| DELETE | `/workspaces/{workspaceId}/members/{workspaceMemberId}` | 012 | WORKSPACE_MEMBER_REMOVE | — → 204 — |
| POST | `/workspaces/{workspaceId}/leave` | 012 | WORKSPACE_LEAVE | — → 204 — |

### Project

| HTTP | Path | FR | İzin | Request → Response |
|---|---|---|---|---|
| GET | `/workspaces/{workspaceId}/projects` | 020 | PROJECT_VIEW veya PROJECT_METADATA_LIST | — → 200 ProjectSummaryPage |
| POST | `/workspaces/{workspaceId}/projects` | 019 | PROJECT_CREATE | ProjectCreate → 201 ProjectSummary |
| GET | `/workspaces/{workspaceId}/projects/{projectId}` | 020 | PROJECT_VIEW | — → 200 ProjectDetail |
| PATCH | `/workspaces/{workspaceId}/projects/{projectId}` | 024 | PROJECT_SETTINGS_UPDATE | ProjectMetadataPatch → 200 ProjectDetail |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/settings` | 024, 025 | PROJECT_SETTINGS_UPDATE veya PROJECT_PERMISSIONS_UPDATE | — → 200 ProjectSettings |
| PATCH | `/workspaces/{workspaceId}/projects/{projectId}/settings/workflow` | 024 | PROJECT_SETTINGS_UPDATE | ProjectWorkflowPatch → 200 ProjectSettings |
| PATCH | `/workspaces/{workspaceId}/projects/{projectId}/settings/permissions` | 025 | PROJECT_PERMISSIONS_UPDATE | ProjectPermissionsPatch → 200 ProjectSettings |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/members` | 021, 022, 023 | PROJECT_MEMBER_ADD veya PROJECT_MEMBER_ROLE_UPDATE veya PROJECT_MEMBER_REMOVE | — → 200 ProjectMemberPage |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/assignable-members` | 028 | TASK_ASSIGN | — → 200 AssignableMemberPage |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/members` | 021 | PROJECT_MEMBER_ADD | ProjectMemberAdd → 201 ProjectMember |
| PATCH | `/workspaces/{workspaceId}/projects/{projectId}/members/{projectMemberId}/role` | 022 | PROJECT_MEMBER_ROLE_UPDATE | ProjectRoleChange → 200 ProjectMember |
| DELETE | `/workspaces/{workspaceId}/projects/{projectId}/members/{projectMemberId}` | 023 | PROJECT_MEMBER_REMOVE | — → 204 — |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/leave` | 023 | PROJECT_LEAVE | — → 204 — |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/eligible-workspace-members` | 021 | PROJECT_MEMBER_ADD | — → 200 EligibleWorkspaceMemberPage |

### Invitation

| HTTP | Path | FR | İzin | Request → Response |
|---|---|---|---|---|
| POST | `/workspaces/{workspaceId}/invitations` | 013 | WORKSPACE_INVITE | WorkspaceInviteRequest → 201 InvitationView |
| GET | `/workspaces/{workspaceId}/invitations` | 018 | WORKSPACE_INVITATION_MANAGE | — → 200 InvitationViewPage |
| POST | `/workspaces/{workspaceId}/invitations/{invitationId}/revoke` | 016 | WORKSPACE_INVITATION_MANAGE | — → 204 — |
| POST | `/workspaces/{workspaceId}/invitations/{invitationId}/resend` | 016 | WORKSPACE_INVITATION_MANAGE | — → 201 InvitationView |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/invitations` | 014 | PROJECT_MEMBER_INVITE | ProjectInviteRequest → 201 InvitationView |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/invitations` | 018 | PROJECT_INVITATION_MANAGE | — → 200 InvitationViewPage |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/invitations/{invitationId}/revoke` | 016 | PROJECT_INVITATION_MANAGE | — → 204 — |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/invitations/{invitationId}/resend` | 016 | PROJECT_INVITATION_MANAGE | — → 201 InvitationView |
| POST | `/invitations/validate` | 017 | INVITATION_VALIDATE | TokenRequest → 200 InvitationValidation |
| POST | `/invitations/accept` | 015 | INVITATION_ACCEPT | TokenRequest → 200 InvitationAccepted |

### Task

| HTTP | Path | FR | İzin | Request → Response |
|---|---|---|---|---|
| GET | `/workspaces/{workspaceId}/projects/{projectId}/tasks` | 029 | TASK_VIEW | — → 200 TaskSummaryPage |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/tasks` | 027 | TASK_CREATE | TaskCreate → 201 TaskDetail |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}` | 029 | TASK_VIEW | — → 200 TaskDetail |
| PATCH | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/metadata` | 032 | TASK_UPDATE_METADATA | TaskMetadataPatch → 200 TaskDetail |
| PUT | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/assignee` | 028 | TASK_ASSIGN | TaskAssignment → 200 TaskDetail |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/claim` | 030 | TASK_CLAIM | VersionCommand → 200 TaskDetail |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/start` | 031 | TASK_START | VersionCommand → 200 TaskDetail |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/release` | 035 | TASK_RELEASE_OWN veya TASK_RELEASE_MANAGED | VersionCommand → 200 TaskDetail |
| PUT | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/technical-info` | 032, 034 | TASK_TECHNICAL_INFO | TechnicalInfoUpdate → 200 TaskDetail |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/progress-notes` | 033 | TASK_PROGRESS_NOTE | ProgressNoteCreate → 201 ProgressResult |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/progress-notes` | 029, 033 | TASK_VIEW | — → 200 ProgressNotePage |
| GET | `/me/tasks` | 036 | MY_TASKS_VIEW | — → 200 TaskSummaryPage |

### Review

| HTTP | Path | FR | İzin | Request → Response |
|---|---|---|---|---|
| POST | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/submissions` | 037, 041 | TASK_SUBMIT veya TASK_RESUBMIT | SubmitRequest → 201 SubmissionResult |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/submissions` | 042 | SUBMISSION_HISTORY_VIEW | — → 200 SubmissionViewPage |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/reviews` | 038 | REVIEW_QUEUE_VIEW | — → 200 ReviewQueueItemPage |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/submissions/{submissionId}/approve` | 039 | TASK_APPROVE | ReviewApprove → 200 SubmissionResult |
| POST | `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/submissions/{submissionId}/request-revision` | 040 | TASK_REQUEST_REVISION | ReviewRevision → 200 SubmissionResult |

### Audit

| HTTP | Path | FR | İzin | Request → Response |
|---|---|---|---|---|
| GET | `/workspaces/{workspaceId}/audit` | 045 | WORKSPACE_AUDIT_VIEW | — → 200 AuditEntryPage |
| GET | `/workspaces/{workspaceId}/projects/{projectId}/audit` | 045 | PROJECT_AUDIT_VIEW | — → 200 AuditEntryPage |
| GET | `/platform/audit` | 045 | PLATFORM_AUDIT_VIEW | — → 200 AuditEntryPage |

### Platform

| HTTP | Path | FR | İzin | Request → Response |
|---|---|---|---|---|
| GET | `/platform/overview` | 043 | PLATFORM_OPERATIONS_VIEW | — → 200 PlatformOverview |
| GET | `/platform/accounts` | 043 | PLATFORM_OPERATIONS_VIEW | — → 200 PlatformAccountPage |
| POST | `/platform/accounts/{userId}/suspend` | 043 | PLATFORM_ACCOUNT_STATUS_MANAGE | SuspendAccount → 200 PlatformAccount |
| POST | `/platform/accounts/{userId}/restore` | 043 | PLATFORM_ACCOUNT_STATUS_MANAGE | — → 200 PlatformAccount |

## 4. Endpoint iş kuralları

- **GET `/auth/csrf`:** Anonim veya oturum bağlamına bağlı token; no-store, anonim bağlam cookie ile kurulur.
- **POST `/auth/register`:** Genel yanıt; doğrulama maili commit sonrası. Mevcut hesabı ifşa etmez.
- **POST `/auth/verify-email`:** Token tek kullanımlık; ACTIVE geçişi.
- **POST `/auth/verification/resend`:** Genel yanıt; eski kullanılabilir token iptal.
- **POST `/auth/login`:** Sadece ACTIVE hesap; Set-Cookie, yeni CSRF bootstrap gerekir.
- **POST `/auth/logout`:** Kendi oturumunu iptal et, cookie temizle. Sonra anonim CSRF bootstrap.
- **POST `/auth/password-reset/request`:** Hesap varlığını ifşa etmeyen genel yanıt.
- **POST `/auth/password-reset/confirm`:** Token tüketimi, parola hash ve oturum iptali atomik.
- **POST `/workspaces`:** Oluşturan OWNER; settings ile atomik.
- **PATCH `/workspaces/{workspaceId}/members/{workspaceMemberId}/role`:** Kendi yükseltme, OWNER doğrudan atama ve ADMIN sınırları yasak.
- **POST `/workspaces/{workspaceId}/ownership-transfer`:** Hedef aktif üye; eski OWNER rolü ADMIN önerisi; son OWNER korunur.
- **DELETE `/workspaces/{workspaceId}/members/{workspaceMemberId}`:** Soft remove, bağlı proje üyelikleri sona erer. Açık görevler ve son sahip/admin kuralları.
- **POST `/workspaces/{workspaceId}/leave`:** Kendi üyeliği; son OWNER ayrılmaz.
- **GET `/workspaces/{workspaceId}/projects`:** ProjectSummary içerik döndürmez; contentAccessible doğruysa detay açılır.
- **POST `/workspaces/{workspaceId}/projects`:** İlk PROJECT_ADMIN aktif Workspace üyesi; personalProfile yalnız oluşturucu ilk admin ise.
- **PATCH `/workspaces/{workspaceId}/projects/{projectId}/settings/workflow`:** Bekleyen inceleme otomatik kapanmaz.
- **PATCH `/workspaces/{workspaceId}/projects/{projectId}/settings/permissions`:** Yalnız izinli boolean ayarlar; güvenlik sınırları değişmez.
- **GET `/workspaces/{workspaceId}/projects/{projectId}/members`:** Explicit yönetim kapsamı da geçerli; minimum üye kimlikleri.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/members`:** Güncel role grant sınırı ve aktif Workspace üyeliği.
- **DELETE `/workspaces/{workspaceId}/projects/{projectId}/members/{projectMemberId}`:** Diğer projeler etkilenmez; AD-05 ve son admin kontrolü.
- **POST `/workspaces/{workspaceId}/invitations`:** Mail sonucu ayrı deliveryStatus; rol ve dış davet ayarı kontrolü.
- **POST `/workspaces/{workspaceId}/invitations/{invitationId}/revoke`:** Yalnız PENDING; ACCEPTED üyeliği silmez.
- **POST `/workspaces/{workspaceId}/invitations/{invitationId}/resend`:** PENDING eski daveti iptal et; EXPIRED terminal kalır; yeni token ve id.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/invitations`:** Mail sonucu ayrı deliveryStatus; rol ve dış davet ayarı kontrolü.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/invitations/{invitationId}/revoke`:** Yalnız PENDING; ACCEPTED üyeliği silmez.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/invitations/{invitationId}/resend`:** PENDING eski daveti iptal et; EXPIRED terminal kalır; yeni token ve id.
- **POST `/invitations/validate`:** Geçersiz/süresi dolmuş için valid=false, proje/e-posta bilgisi yok; kimliği ifşa etmez.
- **POST `/invitations/accept`:** Doğrulanmış eşleşen e-posta, güncel gönderen ve rol; atomik. Aktif rol yükseltmez.
- **GET `/workspaces/{workspaceId}/projects/{projectId}/tasks`:** Görünürlük kuralı, durum ve filtreler; taskNumber artan kararlı sıralama.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/tasks`:** TODO, boş sorumlu; ayrı atama komutu.
- **PUT `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/assignee`:** Yalnız TODO; null havuz. Status değişmez; hedef aktif uygun üye.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/claim`:** Atanmamış TODO -> kendi IN_PROGRESS; atomik koşullu güncelleme.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/start`:** Kendi atanmış TODO -> IN_PROGRESS.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/release`:** IN_PROGRESS -> TODO ve assignee null; geçmiş korunur.
- **PUT `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/technical-info`:** Kendi SOFTWARE ve IN_PROGRESS; link manuel; null temizler.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/progress-notes`:** Kendi IN_PROGRESS; task version artar.
- **GET `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/progress-notes`:** Task görünürlüğü geçerli; notlar tarih sıralı.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/submissions`:** İlk veya sonraki attempt server tarafından belirlenir. Güncel task teknik alanları snapshot. reviewRequired politikası ve not/branch/MR kontrolü.
- **GET `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/submissions`:** Görev görünürlüğü ve aktif üyelik; immutable içerik.
- **GET `/workspaces/{workspaceId}/projects/{projectId}/reviews`:** Yalnız IN_REVIEW + PENDING_REVIEW; kendi teslimi listelenebilse de karar veremez.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/submissions/{submissionId}/approve`:** Güncel teslim ve farklı inceleyici hesabı; APPROVED/DONE, tek karar.
- **POST `/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/submissions/{submissionId}/request-revision`:** Gerekçe zorunlu; REVISION_REQUESTED/IN_PROGRESS, sorumlu korunur.
- **GET `/workspaces/{workspaceId}/audit`:** Yalnız WORKSPACE kapsamı; özel PROJECT audit içermez.
- **POST `/platform/accounts/{userId}/suspend`:** ACTIVE -> SUSPENDED; oturum iptali, audit.
- **POST `/platform/accounts/{userId}/restore`:** SUSPENDED -> ACTIVE; eski oturumlar aktif edilmez.

Özel açıklamalar:

- `ProjectSummary` yalnız id, workspaceId, code, name, myRole ve contentAccessible. Projeyi oluşturan Workspace admin her zaman PROJECT_ADMIN olmayabilir; create cevabı bu nedenle metadata DTO'su. Proje ayarları için doğrudan Project üyeliği ve izin.
- Project member list yönetim amaçlı; atama için ayrı, minimum veri döndüren assignable-members. MemberRef yalnız proje üye id ve ad. Workspace yönetimi aday Workspace üyeleri listesi kullanır; PM/TL için mevcut üye ekleme izinli olduğunda Workspace üye yönetimi hakkı vermeden minimum aday listeleme gerekir; aşağıdaki `eligible-workspace-members` bunu sağlar.
- Boolean ayarlar 10 SQL taslağıyla aynı. `personalProfile=true` önerisi: oluşturucu initial admin ise allowAdminWork=true ve reviewRequired=false; ekip profili varsayılan matrix. Project code sonradan değişmez; taskKey code + '-' + taskNumber.
- İlerleme notları immutable, not ekleme task version artırır; branch/MR manuel URL ve branch alanları. Backend linki fetch etmez, otomatik merge yok. URL http/https ve UI güvenli açılış; GENERAL task teknik alan almaz. Teslim mevcut teknik alanların snapshot'ını alır; eksik zorunlu alan 422. Sonraki teslim attempt üretir; review endpoint'i submissionId taşır ve güncel PENDING_REVIEW kontrolü yapar.
- Sadece yönetilebilir scope daveti listelenir; PM/TL kendi grant sınırı dışındaki davetleri yönetemez. Davet validate sadece valid boolean; kabulde e-posta eşleşmesi ve güncel issuer. 202 kayıt/reset yanıtları hesap varlığını ifşa etmez; davet 201, deliveryStatus gönderim sonucunu ayrı bildirir.
- Normal üye çıkarma soft remove; son OWNER/admin ve açık görev çözümü. Acil erişim iptali ve açık iş kurtarma AD-05 onayı bekliyor. Workspace suspend/status endpoint'i henüz yok. Fiziksel silme, custom role, notifications, sprint, Git integration yok.
- 13 coarse workspace lock + user/session koordinasyonu, task version, unique constraints ve audit birlikte. DB düzeyinde transaction hatasında kısmi başarılı response yok.

## 5. Örnek JSON sözleşmeleri

UUID'ler örnek; gerçek sunucu ve kullanıcı değildir. Tam şemalar YAML'da.

### Görev oluşturma

```http
POST /api/v1/workspaces/11111111-1111-4111-8111-111111111111/projects/22222222-2222-4222-8222-222222222222/tasks
Content-Type: application/json
X-XSRF-TOKEN: <bootstrap token>
```

```json
{
  "title": "Aile paydaşı frontend geliştirme",
  "description": "Responsive kartlar ve detay ekranını tamamla.",
  "taskType": "SOFTWARE",
  "priority": "HIGH",
  "dueDate": "2026-12-20"
}
```

### Claim

```http
POST /api/v1/workspaces/{workspaceId}/projects/{projectId}/tasks/{taskId}/claim
```

```json
{"expectedVersion": 0}
```

Başarı 200 TaskDetail: assignee server'da oturumdan hesaplanır, status IN_PROGRESS, version 1. Kaybeden eşzamanlı istek 409.

### Claim yanıtı (200)

```json
{
  "id": "33333333-3333-4333-8333-333333333333",
  "workspaceId": "11111111-1111-4111-8111-111111111111",
  "projectId": "22222222-2222-4222-8222-222222222222",
  "taskKey": "CT-1",
  "title": "Aile paydaşı frontend geliştirme",
  "taskType": "SOFTWARE",
  "status": "IN_PROGRESS",
  "priority": "HIGH",
  "assignee": {
    "id": "44444444-4444-4444-8444-444444444444",
    "fullName": "Atakan Kılıç"
  },
  "dueDate": "2026-12-20",
  "version": 1,
  "description": "Responsive kartlar ve detay ekranını tamamla.",
  "sourceBranch": null,
  "targetBranch": null,
  "mergeRequestUrl": null,
  "createdBy": {
    "id": "55555555-5555-4555-8555-555555555555",
    "fullName": "Proje Yöneticisi"
  },
  "createdAt": "2026-12-10T10:00:00Z",
  "updatedAt": "2026-12-10T10:00:00Z",
  "startedAt": "2026-12-10T10:00:00Z",
  "completedAt": null,
  "allowedActions": [
    "TASK_TECHNICAL_INFO",
    "TASK_PROGRESS_NOTE",
    "TASK_SUBMIT",
    "TASK_RELEASE_OWN"
  ]
}
```

### Teknik bilgi

```json
{
  "expectedVersion": 1,
  "sourceBranch": "feature/aile-frontend",
  "targetBranch": "develop",
  "mergeRequestUrl": "https://git.example.com/team/platform/merge_requests/42"
}
```

PUT .../technical-info -> 200 TaskDetail, version 2. MR adresi örnektir.

### Teslim

```json
{
  "expectedVersion": 2,
  "submissionNote": "Responsive kartlar tamamlandı. Kontrol için MR hazır."
}
```

POST .../submissions -> 201 SubmissionResult (task + submission). reviewRequired=true ise IN_REVIEW/PENDING_REVIEW, aksi DONE/AUTO_COMPLETED. Bekleyen teslim için manager karar verir.

### Teslim yanıtı (201)

```json
{
  "task": {
    "id": "33333333-3333-4333-8333-333333333333",
    "workspaceId": "11111111-1111-4111-8111-111111111111",
    "projectId": "22222222-2222-4222-8222-222222222222",
    "taskKey": "CT-1",
    "title": "Aile paydaşı frontend geliştirme",
    "taskType": "SOFTWARE",
    "status": "IN_REVIEW",
    "priority": "HIGH",
    "assignee": {
      "id": "44444444-4444-4444-8444-444444444444",
      "fullName": "Atakan Kılıç"
    },
    "dueDate": "2026-12-20",
    "version": 3,
    "description": "Responsive kartlar ve detay ekranını tamamla.",
    "sourceBranch": "feature/aile-frontend",
    "targetBranch": "develop",
    "mergeRequestUrl": "https://git.example.com/team/platform/merge_requests/42",
    "createdBy": {
      "id": "55555555-5555-4555-8555-555555555555",
      "fullName": "Proje Yöneticisi"
    },
    "createdAt": "2026-12-10T10:00:00Z",
    "updatedAt": "2026-12-10T10:00:00Z",
    "startedAt": "2026-12-10T10:00:00Z",
    "completedAt": null,
    "allowedActions": []
  },
  "submission": {
    "id": "66666666-6666-4666-8666-666666666666",
    "taskId": "33333333-3333-4333-8333-333333333333",
    "attemptNumber": 1,
    "submittedBy": {
      "id": "44444444-4444-4444-8444-444444444444",
      "fullName": "Atakan Kılıç"
    },
    "submissionNote": "Responsive kartlar tamamlandı. Kontrol için MR hazır.",
    "sourceBranch": "feature/aile-frontend",
    "targetBranch": "develop",
    "mergeRequestUrl": "https://git.example.com/team/platform/merge_requests/42",
    "reviewRequired": true,
    "status": "PENDING_REVIEW",
    "submittedAt": "2026-12-10T10:00:00Z",
    "review": null
  }
}
```

### Revizyon

```json
{"expectedVersion": 3, "feedback": "Mobil görünümde kart boşluklarını düzelt."}
```

POST .../submissions/{submissionId}/request-revision -> 200 SubmissionResult. Task IN_PROGRESS; attempt 1 REVISION_REQUESTED, sonraki teslim attempt 2. Onay endpoint'inde feedback opsiyoneldir.

### Örnek sayfalama yanıtı

```json
{"items":[],"page":0,"size":25,"totalElements":0,"totalPages":0}
```

## 6. Hata standardı

RFC 9457 Problem Details tabanlı `application/problem+json`; HTTP status ile body.status aynı. code makine okunur, detail güvenli kullanıcı mesajı, requestId log korelasyonu; errors sadece alan hatası varsa. Token, SQL, stack trace, private kaynak kimlikleri ifşa edilmez.

| HTTP | Örnek code | Anlam |
|---|---|---|
| 200 | — | Okuma/iş komutu başarılı |
| 201 | — | Kaynak oluşturuldu |
| 202 | — | Genel talep kabul edildi, e-posta teslimi garanti değil |
| 204 | — | Başarılı, body yok |
| 400 | MALFORMED_REQUEST / INVALID_TOKEN | JSON/path/param parse veya token geçersiz |
| 401 | AUTH_REQUIRED / INVALID_CREDENTIALS | Başarısız kimlik; aktif olmayan hesap da genel ret |
| 403 | FORBIDDEN / CSRF_INVALID | Bilinen kapsamda izin yok veya CSRF başarısız |
| 404 | RESOURCE_NOT_FOUND | Yok veya görünür değil; tenant sızıntısı yok |
| 409 | VERSION_CONFLICT / TASK_ALREADY_CLAIMED / INVALID_STATE / DUPLICATE_MEMBER | Çakışma, durum veya benzersizlik |
| 422 | VALIDATION_FAILED / SUBMISSION_FIELDS_REQUIRED | Alan/iş verisi eksik veya geçersiz |
| 429 | RATE_LIMITED | Retry-After saniye |
| 500 | INTERNAL_ERROR | Güvenli genel hata |

```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "Görev başka bir işlem tarafından güncellendi. Panoyu yenileyin.",
  "code": "VERSION_CONFLICT",
  "requestId": "req-example-001"
}
```

GlobalExceptionHandler domain, validation, DB unique/optimistic-lock exception hatalarını güvenli koda map eder; Spring Security authentication entry point/access denied handler da aynı hata sözleşmesini uygular.

## 7. DTO, validation ve entegrasyon

Şemalar OpenAPI components.schemas içindedir. Request whitelist ve server validation zorunlu. 12–128 karakter parola önerisi, 160 ad, 200 görev başlığı, 16 project code, 255 branch, 10.000 açıklama/not, 2048 link uzunluğu başlangıç limitidir; trim sonrası nonblank, enum, URL güvenli format, scope/role/state doğrulaması backend'de. Boolean alanlar gerçek boolean, numbers bounded. API limitleri 10 SQL kolon sınırlarına uygun veya daha kısıtlı. 409 status ve version kontrolü transaction'da. TaskCreate type değişimi sonradan desteklenmez; ayrı ürün kararı.

OpenAPI taslağı Angular API service/TypeScript DTO ve Spring controller DTO üretimine kaynak olabilir fakat generated code iş kurallarını uygulamaz. Swagger Editor veya yerel Swagger UI ile sözleşmeyi aç; gerçek URL oluşturulmadan Try it out cevap vermez. Production API docs erişimi kapalı veya yetkili.

## 8. Doğrulama ve sonraki aşama

- YAML parse, benzersiz operationId, path parametreleri, schema/ref çözümü, JSON Schema 2020-12 şemaları, request/response örnekleri ve FR kapsamı statik doğrulanmıştır. Tam OAS validator / Swagger UI render ve gerçek API test edilmemiştir.
- AD-01–09, 13 auth/CSRF konfigürasyonu, concurrency protokolü, role/permissions ve acil erişim iptali kurtarma akışı uygulama öncesi onay/test gerektirir. Yeni tasarım seçimleri: açık version alanı, 422 validation, 15 dk anonim CSRF, minimum üye aday listesi, endpoint isimleri ve DTO limitleri.
- Kaynaklar: [OpenAPI 3.1.0](https://spec.openapis.org/oas/v3.1.0.html), [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html). 13 güvenlik kaynakları geçerlidir.
- Sonraki aşama: 15-development-roadmap.md — Sprint değil gelişim fazları, dependency order, backend/frontend, migration, test ve deployment kabul kapıları.
