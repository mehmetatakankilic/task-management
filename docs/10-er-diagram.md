# 10 — ER Diagram | İlişkisel Veri Modeli

**Sürüm:** 0.1 — Tasarım taslağı / onay bekliyor

**Referanslar:** [Project Overview](01-project-overview.md), [Functional Requirements](03-functional-requirements.md), [State Machines](08-state-machine-diagrams.md), [RBAC](09-rbac-permission-matrix.md).

## 1. Mimari kararlar

- PostgreSQL ortak şema; global hesap ve tenant verisi ayrı. Her proje alt kaydında workspace_id ve project_id kapsamı bileşik dış anahtarlarla korunur. UUID erişim kontrolünün yerini tutmaz.
- Roller MVP için Java enum / sabit kod izin matrisi, yapılandırılabilir boolean alanlar DB üzerinde; Role, Permission ve RolePermission tabloları bu aşamada gereksiz. Özel rol eklenirse tekrar değerlendirilecek.
- Üyelikten çıkma fiziksel silme değildir. Yeniden davette yeni üyelik dönemi; partial unique indeksler aynı anda tek aktif üyeliği sağlar.
- 1:1 settings satırları oluşturma transaction’ında eklenir; FK tek başına en az bir satır garantilemez.
- Tarih UTC olarak timestamptz, teslim günü date; UUID uygulamada oluşturulur; updated_at uygulama tarafından güncellenir.
- Görev yorumu ve uygulama içi bildirim MVP dışında/açık. FR-033 ilerleme notu ise zorunlu. Auth token ve oturum tablosu kimlik gereksinimlerini destekler; oturum taşıma biçimi API tasarımına bırakıldı.

## 2. Kavramsal ve mantıksal diyagramlar

### Kavramsal ER

[Mermaid kaynak kodu](10-er-diagram/01-overview.mmd)

```mermaid
erDiagram
    USERS ||--o{ AUTH_TOKENS : "user_id"
    USERS ||--o{ USER_SESSIONS : "user_id"
    USERS ||--o{ WORKSPACES : "created_by"
    WORKSPACES ||--o| WORKSPACE_SETTINGS : "workspace_id"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "workspace_id"
    USERS ||--o{ WORKSPACE_MEMBERS : "user_id"
    WORKSPACES ||--o{ PROJECTS : "workspace_id"
    WORKSPACE_MEMBERS ||--o{ PROJECTS : "workspace_id_created_by_member_id"
    PROJECTS ||--o| PROJECT_SETTINGS : "workspace_id_project_id"
    PROJECTS ||--o{ PROJECT_MEMBERS : "workspace_id_project_id"
    WORKSPACE_MEMBERS ||--o{ PROJECT_MEMBERS : "workspace_id_workspace_member_id"
    WORKSPACES ||--o{ INVITATIONS : "workspace_id"
    PROJECTS o|--o{ INVITATIONS : "workspace_id_project_id"
    WORKSPACE_MEMBERS ||--o{ INVITATIONS : "workspace_id_invited_by_member_id"
    USERS o|--o{ INVITATIONS : "accepted_by_user_id"
    PROJECTS ||--o{ TASKS : "workspace_id_project_id"
    PROJECT_MEMBERS ||--o{ TASKS : "workspace_id_project_id_created_by_member_id"
    PROJECT_MEMBERS o|--o{ TASKS : "workspace_id_project_id_assignee_member_id"
    TASKS ||--o{ TASK_PROGRESS_NOTES : "workspace_id_project_id_task_id"
    PROJECT_MEMBERS ||--o{ TASK_PROGRESS_NOTES : "workspace_id_project_id_author_member_id"
    TASKS ||--o{ TASK_SUBMISSIONS : "workspace_id_project_id_task_id"
    PROJECT_MEMBERS ||--o{ TASK_SUBMISSIONS : "workspace_id_project_id_submitted_by_member_id"
    TASK_SUBMISSIONS ||--o| TASK_REVIEWS : "workspace_id_project_id_submission_id"
    PROJECT_MEMBERS ||--o{ TASK_REVIEWS : "workspace_id_project_id_reviewer_member_id"
    WORKSPACES o|--o{ ACTIVITY_LOGS : "workspace_id"
    PROJECTS o|--o{ ACTIVITY_LOGS : "workspace_id_project_id"
    USERS o|--o{ ACTIVITY_LOGS : "actor_user_id"
```

### Kimlik ve Workspace

[Mermaid kaynak kodu](10-er-diagram/02-identity-workspace.mmd)

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar email UK
        varchar full_name
        text password_hash
        varchar status
        varchar platform_role
        timestamptz email_verified_at
        timestamptz created_at
        timestamptz updated_at
    }
    AUTH_TOKENS {
        uuid id PK
        uuid user_id FK
        varchar purpose
        text token_hash UK
        timestamptz created_at
        timestamptz expires_at
        timestamptz consumed_at
        timestamptz revoked_at
    }
    USER_SESSIONS {
        uuid id PK
        uuid user_id FK
        text token_hash UK
        timestamptz created_at
        timestamptz expires_at
        timestamptz revoked_at
    }
    WORKSPACES {
        uuid id PK
        varchar name
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }
    WORKSPACE_SETTINGS {
        uuid workspace_id PK,FK
        boolean allow_external_project_invitations
        timestamptz updated_at
    }
    WORKSPACE_MEMBERS {
        uuid id PK
        uuid workspace_id FK
        uuid user_id FK
        varchar role
        varchar status
        timestamptz joined_at
        timestamptz removed_at
    }
    USERS ||--o{ AUTH_TOKENS : "user_id"
    USERS ||--o{ USER_SESSIONS : "user_id"
    USERS ||--o{ WORKSPACES : "created_by"
    WORKSPACES ||--o| WORKSPACE_SETTINGS : "workspace_id"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "workspace_id"
    USERS ||--o{ WORKSPACE_MEMBERS : "user_id"
```

### Proje üyelikleri ve davet

[Mermaid kaynak kodu](10-er-diagram/03-project-invitations.mmd)

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar email UK
        varchar full_name
        text password_hash
        varchar status
        varchar platform_role
        timestamptz email_verified_at
        timestamptz created_at
        timestamptz updated_at
    }
    WORKSPACES {
        uuid id PK
        varchar name
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }
    WORKSPACE_MEMBERS {
        uuid id PK
        uuid workspace_id FK
        uuid user_id FK
        varchar role
        varchar status
        timestamptz joined_at
        timestamptz removed_at
    }
    PROJECTS {
        uuid id PK
        uuid workspace_id FK
        varchar code
        varchar name
        text description
        text repository_url
        varchar default_target_branch
        bigint next_task_number
        uuid created_by_member_id FK
        timestamptz created_at
        timestamptz updated_at
    }
    PROJECT_SETTINGS {
        uuid project_id PK,FK
        uuid workspace_id FK
        boolean allow_manager_invite
        boolean allow_tech_lead_invite
        boolean allow_manager_add_member
        boolean allow_tech_lead_add_member
        boolean allow_developer_create_task
        boolean allow_admin_work
        boolean allow_manager_work
        boolean allow_tech_lead_work
        boolean allow_tech_lead_review
        boolean allow_tech_lead_audit_view
        boolean require_branch
        boolean require_merge_request
        boolean review_required
        boolean submission_notes_required
        boolean allow_developer_claim
        boolean allow_developer_release
        boolean allow_developer_view_others
        timestamptz updated_at
    }
    PROJECT_MEMBERS {
        uuid id PK
        uuid workspace_id FK
        uuid project_id FK
        uuid workspace_member_id FK
        varchar role
        varchar status
        timestamptz joined_at
        timestamptz removed_at
    }
    INVITATIONS {
        uuid id PK
        uuid workspace_id FK
        uuid project_id FK
        varchar scope
        varchar email
        varchar workspace_role
        varchar project_role
        uuid invited_by_member_id FK
        text token_hash UK
        varchar status
        varchar delivery_status
        timestamptz created_at
        timestamptz expires_at
        timestamptz accepted_at
        uuid accepted_by_user_id FK
        timestamptz revoked_at
    }
    USERS ||--o{ WORKSPACES : "created_by"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "workspace_id"
    USERS ||--o{ WORKSPACE_MEMBERS : "user_id"
    WORKSPACES ||--o{ PROJECTS : "workspace_id"
    WORKSPACE_MEMBERS ||--o{ PROJECTS : "workspace_id_created_by_member_id"
    PROJECTS ||--o| PROJECT_SETTINGS : "workspace_id_project_id"
    PROJECTS ||--o{ PROJECT_MEMBERS : "workspace_id_project_id"
    WORKSPACE_MEMBERS ||--o{ PROJECT_MEMBERS : "workspace_id_workspace_member_id"
    WORKSPACES ||--o{ INVITATIONS : "workspace_id"
    PROJECTS o|--o{ INVITATIONS : "workspace_id_project_id"
    WORKSPACE_MEMBERS ||--o{ INVITATIONS : "workspace_id_invited_by_member_id"
    USERS o|--o{ INVITATIONS : "accepted_by_user_id"
```

### Görev ve teslim

[Mermaid kaynak kodu](10-er-diagram/04-task-review.mmd)

```mermaid
erDiagram
    PROJECTS {
        uuid id PK
        uuid workspace_id FK
        varchar code
        varchar name
        text description
        text repository_url
        varchar default_target_branch
        bigint next_task_number
        uuid created_by_member_id FK
        timestamptz created_at
        timestamptz updated_at
    }
    PROJECT_MEMBERS {
        uuid id PK
        uuid workspace_id FK
        uuid project_id FK
        uuid workspace_member_id FK
        varchar role
        varchar status
        timestamptz joined_at
        timestamptz removed_at
    }
    TASKS {
        uuid id PK
        uuid workspace_id FK
        uuid project_id FK
        bigint task_number
        varchar title
        text description
        varchar task_type
        varchar priority
        varchar status
        uuid created_by_member_id FK
        uuid assignee_member_id FK
        varchar source_branch
        varchar target_branch
        text merge_request_url
        date due_date
        timestamptz started_at
        timestamptz completed_at
        bigint version
        timestamptz created_at
        timestamptz updated_at
    }
    TASK_PROGRESS_NOTES {
        uuid id PK
        uuid workspace_id FK
        uuid project_id FK
        uuid task_id FK
        uuid author_member_id FK
        text body
        timestamptz created_at
    }
    TASK_SUBMISSIONS {
        uuid id PK
        uuid workspace_id FK
        uuid project_id FK
        uuid task_id FK
        uuid submitted_by_member_id FK
        int attempt_number
        text submission_note
        varchar source_branch
        varchar target_branch
        text merge_request_url
        boolean review_required
        varchar status
        timestamptz submitted_at
    }
    TASK_REVIEWS {
        uuid id PK
        uuid workspace_id FK
        uuid project_id FK
        uuid submission_id FK,UK
        uuid reviewer_member_id FK
        varchar decision
        text feedback
        timestamptz reviewed_at
    }
    PROJECTS ||--o{ PROJECT_MEMBERS : "workspace_id_project_id"
    PROJECTS ||--o{ TASKS : "workspace_id_project_id"
    PROJECT_MEMBERS ||--o{ TASKS : "workspace_id_project_id_created_by_member_id"
    PROJECT_MEMBERS o|--o{ TASKS : "workspace_id_project_id_assignee_member_id"
    TASKS ||--o{ TASK_PROGRESS_NOTES : "workspace_id_project_id_task_id"
    PROJECT_MEMBERS ||--o{ TASK_PROGRESS_NOTES : "workspace_id_project_id_author_member_id"
    TASKS ||--o{ TASK_SUBMISSIONS : "workspace_id_project_id_task_id"
    PROJECT_MEMBERS ||--o{ TASK_SUBMISSIONS : "workspace_id_project_id_submitted_by_member_id"
    TASK_SUBMISSIONS ||--o| TASK_REVIEWS : "workspace_id_project_id_submission_id"
    PROJECT_MEMBERS ||--o{ TASK_REVIEWS : "workspace_id_project_id_reviewer_member_id"
```

### Denetim

[Mermaid kaynak kodu](10-er-diagram/05-audit.mmd)

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar email UK
        varchar full_name
        text password_hash
        varchar status
        varchar platform_role
        timestamptz email_verified_at
        timestamptz created_at
        timestamptz updated_at
    }
    WORKSPACES {
        uuid id PK
        varchar name
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }
    PROJECTS {
        uuid id PK
        uuid workspace_id FK
        varchar code
        varchar name
        text description
        text repository_url
        varchar default_target_branch
        bigint next_task_number
        uuid created_by_member_id FK
        timestamptz created_at
        timestamptz updated_at
    }
    ACTIVITY_LOGS {
        uuid id PK
        varchar scope
        uuid workspace_id FK
        uuid project_id FK
        uuid actor_user_id FK
        varchar action
        varchar entity_type
        uuid entity_id
        jsonb details
        timestamptz occurred_at
    }
    USERS ||--o{ WORKSPACES : "created_by"
    WORKSPACES ||--o{ PROJECTS : "workspace_id"
    WORKSPACES o|--o{ ACTIVITY_LOGS : "workspace_id"
    PROJECTS o|--o{ ACTIVITY_LOGS : "workspace_id_project_id"
    USERS o|--o{ ACTIVITY_LOGS : "actor_user_id"
```

Diyagramdaki 0..1 settings ilişkisi DB üst sınırını gösterir; uygulama oluştururken tam 1 satır ekler. Bileşik FK bir ilişki olarak çizilir; tüm bileşenler aşağıdaki tablo sözlüğünde ve SQL taslağında belirtilmiştir.

## 3. Veri sözlüğü

### users

Global hesap; tenant üyeliği burada tutulmaz.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Hesap kimliği |
| `email` | `varchar(254) NOT NULL UNIQUE` | Normalize edilmiş benzersiz e-posta |
| `full_name` | `varchar(160) NOT NULL` | Ad soyad |
| `password_hash` | `text NOT NULL` | Parola özeti |
| `status` | `varchar(16) NOT NULL DEFAULT 'UNVERIFIED'` | Hesap yaşam döngüsü |
| `platform_role` | `varchar(20) NOT NULL DEFAULT 'USER'` | USER veya PLATFORM_ADMIN |
| `email_verified_at` | `timestamptz` | Doğrulama tarihi |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Oluşturma |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Son güncelleme |

**Tablo kısıtları:**
- `CHECK (status IN ('UNVERIFIED','ACTIVE','SUSPENDED'))`
- `CHECK (platform_role IN ('USER','PLATFORM_ADMIN'))`
- `CHECK (email = lower(btrim(email)))`
- `CHECK (status = 'UNVERIFIED' OR email_verified_at IS NOT NULL)`

### auth_tokens

E-posta doğrulama ve parola sıfırlama token özetleri.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Token kaydı |
| `user_id` | `uuid NOT NULL` | Hesap |
| `purpose` | `varchar(24) NOT NULL` | EMAIL_VERIFY veya PASSWORD_RESET |
| `token_hash` | `text NOT NULL UNIQUE` | Tek yönlü token özeti |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Üretim |
| `expires_at` | `timestamptz NOT NULL` | Son geçerlilik |
| `consumed_at` | `timestamptz` | Kullanım |
| `revoked_at` | `timestamptz` | İptal |

**Foreign keys:**
- `(user_id) → users(id)`

**Tablo kısıtları:**
- `CHECK (purpose IN ('EMAIL_VERIFY','PASSWORD_RESET'))`
- `CHECK (expires_at > created_at)`
- `CHECK (consumed_at IS NULL OR revoked_at IS NULL)`

### user_sessions

Sunucu tarafı iptal edilebilir oturum; taşıma yöntemi daha sonra seçilir.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Oturum kimliği |
| `user_id` | `uuid NOT NULL` | Hesap |
| `token_hash` | `text NOT NULL UNIQUE` | Oturum/refresh sırrının özeti |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Başlangıç |
| `expires_at` | `timestamptz NOT NULL` | Son geçerlilik |
| `revoked_at` | `timestamptz` | İptal |

**Foreign keys:**
- `(user_id) → users(id)`

**Tablo kısıtları:**
- `CHECK (expires_at > created_at)`

### workspaces

Bağımsız tenant/çalışma alanı.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Workspace kimliği |
| `name` | `varchar(160) NOT NULL` | Görünen ad |
| `created_by` | `uuid NOT NULL` | Oluşturan hesap, tarihsel bilgi |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Oluşturma |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Güncelleme |

**Foreign keys:**
- `(created_by) → users(id)`

### workspace_settings

Tenant politikası; Workspace ile 1:1.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `workspace_id` | `uuid PRIMARY KEY` | Workspace |
| `allow_external_project_invitations` | `boolean NOT NULL DEFAULT false` | Dış proje daveti |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Güncelleme |

**Foreign keys:**
- `(workspace_id) → workspaces(id)`

### workspace_members

Her satır ayrı üyelik dönemi; kaldırılan üyelik tarihsel olarak korunur.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Üyelik dönemi |
| `workspace_id` | `uuid NOT NULL` | Workspace |
| `user_id` | `uuid NOT NULL` | Hesap |
| `role` | `varchar(16) NOT NULL` | OWNER, ADMIN, MEMBER |
| `status` | `varchar(10) NOT NULL DEFAULT 'ACTIVE'` | ACTIVE veya REMOVED |
| `joined_at` | `timestamptz NOT NULL DEFAULT now()` | Katılım |
| `removed_at` | `timestamptz` | Ayrılma |

**Foreign keys:**
- `(workspace_id) → workspaces(id)`
- `(user_id) → users(id)`

**Tablo kısıtları:**
- `UNIQUE (workspace_id, id)`
- `CHECK (role IN ('OWNER','ADMIN','MEMBER'))`
- `CHECK (status IN ('ACTIVE','REMOVED'))`
- `CHECK ((status = 'REMOVED') = (removed_at IS NOT NULL))`

### projects

Workspace altındaki özel proje.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Proje kimliği |
| `workspace_id` | `uuid NOT NULL` | Tenant |
| `code` | `varchar(16) NOT NULL` | Workspace içinde benzersiz görev kodu ön eki |
| `name` | `varchar(160) NOT NULL` | Proje adı |
| `description` | `text NOT NULL DEFAULT ''` | Açıklama |
| `repository_url` | `text` | Manuel depo bağlantısı |
| `default_target_branch` | `varchar(255)` | Örn. develop |
| `next_task_number` | `bigint NOT NULL DEFAULT 1` | Görev numarası sayacı |
| `created_by_member_id` | `uuid NOT NULL` | Oluşturan Workspace üyelik dönemi |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Oluşturma |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Güncelleme |

**Foreign keys:**
- `(workspace_id) → workspaces(id)`
- `(workspace_id, created_by_member_id) → workspace_members(workspace_id, id)`

**Tablo kısıtları:**
- `UNIQUE (workspace_id, id)`
- `UNIQUE (workspace_id, code)`
- `CHECK (code ~ '^[A-Z][A-Z0-9]{1,15}$')`
- `CHECK (next_task_number > 0)`

### project_settings

Sabit roller için izinli ayarlar; proje ile 1:1.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `project_id` | `uuid PRIMARY KEY` | Proje |
| `workspace_id` | `uuid NOT NULL` | Tenant |
| `allow_manager_invite` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `allow_tech_lead_invite` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `allow_manager_add_member` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `allow_tech_lead_add_member` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `allow_developer_create_task` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `allow_admin_work` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `allow_manager_work` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `allow_tech_lead_work` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `allow_tech_lead_review` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `allow_tech_lead_audit_view` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `require_branch` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `require_merge_request` | `boolean NOT NULL DEFAULT false` | Proje politikası |
| `review_required` | `boolean NOT NULL DEFAULT true` | Proje politikası |
| `submission_notes_required` | `boolean NOT NULL DEFAULT true` | Proje politikası |
| `allow_developer_claim` | `boolean NOT NULL DEFAULT true` | Proje politikası |
| `allow_developer_release` | `boolean NOT NULL DEFAULT true` | Proje politikası |
| `allow_developer_view_others` | `boolean NOT NULL DEFAULT true` | Proje politikası |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Güncelleme |

**Foreign keys:**
- `(workspace_id, project_id) → projects(workspace_id, id)`

### project_members

Proje rolü ve üyelik dönemi; Workspace üyelik döneminden bağımsız proje rolü.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Proje üyelik kimliği |
| `workspace_id` | `uuid NOT NULL` | Tenant |
| `project_id` | `uuid NOT NULL` | Proje |
| `workspace_member_id` | `uuid NOT NULL` | Aynı tenant üyelik dönemi |
| `role` | `varchar(24) NOT NULL` | Proje rolü |
| `status` | `varchar(10) NOT NULL DEFAULT 'ACTIVE'` | ACTIVE veya REMOVED |
| `joined_at` | `timestamptz NOT NULL DEFAULT now()` | Katılım |
| `removed_at` | `timestamptz` | Ayrılma |

**Foreign keys:**
- `(workspace_id, project_id) → projects(workspace_id, id)`
- `(workspace_id, workspace_member_id) → workspace_members(workspace_id, id)`

**Tablo kısıtları:**
- `UNIQUE (workspace_id, project_id, id)`
- `CHECK (role IN ('PROJECT_ADMIN','PROJECT_MANAGER','TECH_LEAD','DEVELOPER','VIEWER'))`
- `CHECK (status IN ('ACTIVE','REMOVED'))`
- `CHECK ((status = 'REMOVED') = (removed_at IS NOT NULL))`

### invitations

Workspace veya Project hedefli, tek kullanımlık e-posta daveti.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Davet |
| `workspace_id` | `uuid NOT NULL` | Tenant |
| `project_id` | `uuid` | Proje davetinde dolu |
| `scope` | `varchar(12) NOT NULL` | WORKSPACE veya PROJECT |
| `email` | `varchar(254) NOT NULL` | Davet edilen normalize e-posta |
| `workspace_role` | `varchar(16)` | Workspace davetindeki hedef rol |
| `project_role` | `varchar(24)` | Proje davetindeki hedef rol |
| `invited_by_member_id` | `uuid NOT NULL` | Gönderen Workspace üyelik dönemi |
| `token_hash` | `text NOT NULL UNIQUE` | Davet tokenı özeti |
| `status` | `varchar(10) NOT NULL DEFAULT 'PENDING'` | Davet durumu |
| `delivery_status` | `varchar(12) NOT NULL DEFAULT 'PENDING'` | E-posta gönderim durumu |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Oluşturma |
| `expires_at` | `timestamptz NOT NULL` | Son geçerlilik |
| `accepted_at` | `timestamptz` | Kabul zamanı |
| `accepted_by_user_id` | `uuid` | Kabul eden hesap |
| `revoked_at` | `timestamptz` | İptal zamanı |

**Foreign keys:**
- `(workspace_id) → workspaces(id)`
- `(workspace_id, project_id) → projects(workspace_id, id)`
- `(workspace_id, invited_by_member_id) → workspace_members(workspace_id, id)`
- `(accepted_by_user_id) → users(id)`

**Tablo kısıtları:**
- `CHECK (scope IN ('WORKSPACE','PROJECT'))`
- `CHECK ((scope='WORKSPACE' AND project_id IS NULL AND workspace_role IS NOT NULL AND workspace_role IN ('ADMIN','MEMBER') AND project_role IS NULL) OR (scope='PROJECT' AND project_id IS NOT NULL AND workspace_role IS NULL AND project_role IS NOT NULL AND project_role IN ('PROJECT_ADMIN','PROJECT_MANAGER','TECH_LEAD','DEVELOPER','VIEWER')))`
- `CHECK (status IN ('PENDING','ACCEPTED','EXPIRED','REVOKED'))`
- `CHECK (delivery_status IN ('PENDING','SENT','FAILED'))`
- `CHECK (expires_at > created_at)`
- `CHECK (email = lower(btrim(email)))`
- `CHECK ((status='ACCEPTED') = (accepted_at IS NOT NULL AND accepted_by_user_id IS NOT NULL))`
- `CHECK ((accepted_at IS NULL) = (accepted_by_user_id IS NULL))`
- `CHECK ((status='REVOKED') = (revoked_at IS NOT NULL))`

### tasks

Görevin güncel iş durumu; geçmiş ayrı tablolarda.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Görev |
| `workspace_id` | `uuid NOT NULL` | Tenant |
| `project_id` | `uuid NOT NULL` | Proje |
| `task_number` | `bigint NOT NULL` | Proje içinde sıra, örn CT-42 |
| `title` | `varchar(200) NOT NULL` | Başlık |
| `description` | `text NOT NULL` | Açıklama |
| `task_type` | `varchar(12) NOT NULL` | SOFTWARE veya GENERAL |
| `priority` | `varchar(12) NOT NULL DEFAULT 'MEDIUM'` | Öncelik |
| `status` | `varchar(16) NOT NULL DEFAULT 'TODO'` | Görev durumu |
| `created_by_member_id` | `uuid NOT NULL` | Oluşturan proje üyeliği |
| `assignee_member_id` | `uuid` | Tek sorumlu; boş olabilir |
| `source_branch` | `varchar(255)` | Güncel branch |
| `target_branch` | `varchar(255)` | Hedef branch |
| `merge_request_url` | `text` | Manuel MR/PR adresi |
| `due_date` | `date` | Teslim tarihi |
| `started_at` | `timestamptz` | Mevcut çalışma dönemi başlangıcı |
| `completed_at` | `timestamptz` | Tamamlanma |
| `version` | `bigint NOT NULL DEFAULT 0` | Optimistic lock |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Oluşturma |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Güncelleme |

**Foreign keys:**
- `(workspace_id, project_id) → projects(workspace_id, id)`
- `(workspace_id, project_id, created_by_member_id) → project_members(workspace_id, project_id, id)`
- `(workspace_id, project_id, assignee_member_id) → project_members(workspace_id, project_id, id)`

**Tablo kısıtları:**
- `UNIQUE (workspace_id, project_id, id)`
- `UNIQUE (project_id, task_number)`
- `CHECK (task_number > 0 AND version >= 0)`
- `CHECK (task_type IN ('SOFTWARE','GENERAL'))`
- `CHECK (priority IN ('LOW','MEDIUM','HIGH','CRITICAL'))`
- `CHECK (status IN ('TODO','IN_PROGRESS','IN_REVIEW','DONE'))`
- `CHECK (status='TODO' OR assignee_member_id IS NOT NULL)`
- `CHECK ((status='DONE') = (completed_at IS NOT NULL))`

### task_progress_notes

FR-033 ilerleme notu; genel yorum özelliğinden ayrı.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Not |
| `workspace_id` | `uuid NOT NULL` | Tenant |
| `project_id` | `uuid NOT NULL` | Proje |
| `task_id` | `uuid NOT NULL` | Görev |
| `author_member_id` | `uuid NOT NULL` | Yazar üyeliği |
| `body` | `text NOT NULL` | İlerleme açıklaması |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Yazım tarihi |

**Foreign keys:**
- `(workspace_id, project_id, task_id) → tasks(workspace_id, project_id, id)`
- `(workspace_id, project_id, author_member_id) → project_members(workspace_id, project_id, id)`

**Tablo kısıtları:**
- `CHECK (length(btrim(body)) > 0)`

### task_submissions

Teslim anındaki içerik ve politika snapshot; her yeniden teslim yeni satır.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Teslim |
| `workspace_id` | `uuid NOT NULL` | Tenant |
| `project_id` | `uuid NOT NULL` | Proje |
| `task_id` | `uuid NOT NULL` | Görev |
| `submitted_by_member_id` | `uuid NOT NULL` | Teslim eden üyelik |
| `attempt_number` | `int NOT NULL` | Görev içi teslim sırası |
| `submission_note` | `text` | Teslim notu |
| `source_branch` | `varchar(255)` | Teslim anındaki branch |
| `target_branch` | `varchar(255)` | Teslim anındaki hedef |
| `merge_request_url` | `text` | Teslim anındaki MR |
| `review_required` | `boolean NOT NULL` | Teslim anındaki onay politikası |
| `status` | `varchar(24) NOT NULL` | Teslim durumu |
| `submitted_at` | `timestamptz NOT NULL DEFAULT now()` | Teslim zamanı |

**Foreign keys:**
- `(workspace_id, project_id, task_id) → tasks(workspace_id, project_id, id)`
- `(workspace_id, project_id, submitted_by_member_id) → project_members(workspace_id, project_id, id)`

**Tablo kısıtları:**
- `UNIQUE (workspace_id, project_id, id)`
- `UNIQUE (task_id, attempt_number)`
- `CHECK (attempt_number > 0)`
- `CHECK (status IN ('PENDING_REVIEW','APPROVED','REVISION_REQUESTED','AUTO_COMPLETED'))`
- `CHECK (review_required = (status <> 'AUTO_COMPLETED'))`

### task_reviews

Teslim başına en fazla bir nihai insan kararı.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | İnceleme |
| `workspace_id` | `uuid NOT NULL` | Tenant |
| `project_id` | `uuid NOT NULL` | Proje |
| `submission_id` | `uuid NOT NULL UNIQUE` | İncelenen teslim |
| `reviewer_member_id` | `uuid NOT NULL` | İnceleyen üyelik |
| `decision` | `varchar(24) NOT NULL` | APPROVED veya REVISION_REQUESTED |
| `feedback` | `text` | Geri bildirim |
| `reviewed_at` | `timestamptz NOT NULL DEFAULT now()` | Karar zamanı |

**Foreign keys:**
- `(workspace_id, project_id, submission_id) → task_submissions(workspace_id, project_id, id)`
- `(workspace_id, project_id, reviewer_member_id) → project_members(workspace_id, project_id, id)`

**Tablo kısıtları:**
- `CHECK (decision IN ('APPROVED','REVISION_REQUESTED'))`
- `CHECK (decision <> 'REVISION_REQUESTED' OR (feedback IS NOT NULL AND length(btrim(feedback)) > 0))`

### activity_logs

Kapsam bazlı append-only denetim kaydı; iş geçmişi ve platform operasyonu ayrılır.

| Alan | PostgreSQL tipi ve kural | Açıklama |
|---|---|---|
| `id` | `uuid PRIMARY KEY` | Olay kimliği |
| `scope` | `varchar(12) NOT NULL` | PLATFORM, WORKSPACE, PROJECT |
| `workspace_id` | `uuid` | Workspace kapsamı |
| `project_id` | `uuid` | Project kapsamı |
| `actor_user_id` | `uuid` | İşlem yapan hesap, sistemde NULL |
| `action` | `varchar(80) NOT NULL` | Olay türü |
| `entity_type` | `varchar(50) NOT NULL` | Hedef nesne türü |
| `entity_id` | `uuid` | Hedef kimliği, polimorfik referans |
| `details` | `jsonb NOT NULL DEFAULT '{}'::jsonb` | İzinli, filtrelenmiş değişiklik özeti |
| `occurred_at` | `timestamptz NOT NULL DEFAULT now()` | İşlem tarihi |

**Foreign keys:**
- `(workspace_id) → workspaces(id)`
- `(workspace_id, project_id) → projects(workspace_id, id)`
- `(actor_user_id) → users(id)`

**Tablo kısıtları:**
- `CHECK ((scope='PLATFORM' AND workspace_id IS NULL AND project_id IS NULL) OR (scope='WORKSPACE' AND workspace_id IS NOT NULL AND project_id IS NULL) OR (scope='PROJECT' AND workspace_id IS NOT NULL AND project_id IS NOT NULL))`

## 4. İndeks ve benzersizlik

```sql
CREATE UNIQUE INDEX uq_workspace_members_active ON workspace_members (workspace_id, user_id) WHERE status='ACTIVE';
CREATE UNIQUE INDEX uq_project_members_active ON project_members (project_id, workspace_member_id) WHERE status='ACTIVE';
CREATE UNIQUE INDEX uq_invite_workspace_pending ON invitations (workspace_id, email) WHERE scope='WORKSPACE' AND status='PENDING';
CREATE UNIQUE INDEX uq_invite_project_pending ON invitations (project_id, email) WHERE scope='PROJECT' AND status='PENDING';
CREATE UNIQUE INDEX uq_submission_pending ON task_submissions (task_id) WHERE status='PENDING_REVIEW';
CREATE INDEX ix_workspace_members_user ON workspace_members (user_id, status);
CREATE INDEX ix_project_members_workspace_member ON project_members (workspace_member_id, status);
CREATE INDEX ix_tasks_board ON tasks (workspace_id, project_id, status, task_number);
CREATE INDEX ix_tasks_assignee ON tasks (assignee_member_id, status);
CREATE INDEX ix_notes_task ON task_progress_notes (task_id, created_at);
CREATE INDEX ix_invites_scope ON invitations (workspace_id, project_id, status, expires_at);
CREATE INDEX ix_auth_tokens_user ON auth_tokens (user_id, purpose);
CREATE INDEX ix_sessions_user ON user_sessions (user_id, revoked_at);
CREATE INDEX ix_audit_scope ON activity_logs (workspace_id, project_id, occurred_at DESC);
CREATE INDEX ix_audit_platform ON activity_logs (occurred_at DESC) WHERE scope='PLATFORM';
```

## 5. İş kuralları ve transaction sınırları

| İşlem | Transaction ve kontrol |
|---|---|
| Workspace oluşturma | users aktif; workspace, OWNER membership, workspace_settings ve audit tek transaction. |
| Proje oluşturma | Workspace izin kontrolü, proje ve settings, ilk PROJECT_ADMIN üyeliği ve audit birlikte oluşturulur. |
| Davet oluşturma / kabul | Gönderenin güncel Workspace/proje izinleri, hedef rol, alan politikası ve e-posta eşleşmesi kontrol edilir. Pending davetin süresi kontrol edilir; zamanı geçmiş kaydı EXPIRED yaparak yenisini oluştur. Kabul sırasında davet satırı kilitlenir; gerekirse MEMBER ve proje üyeliği eklenir; kabul ve audit atomik. Mevcut rol yükseltilmez. |
| Üye çıkarma | Workspace ve proje satırları/üyelikleri tutarlı sırayla kilitlenir; son sahip/yönetici korunur, açık görev politikası uygulanır; tüm ilgili aktif proje üyelikleri REMOVED yapılır; geçmiş referansları kalır. Acil iptal erişimi geciktirmez. |
| Görev oluşturma | Proje satırından next_task_number atomik artırılır; proje üyeliğiyle task eklenir. |
| Görev üstlenme | Koşullu UPDATE: aynı tenant/proje, TODO ve assignee NULL ve güncel sürüm. Aktif ve yetkili üyelik ayrıca transaction içinde doğrulanır; yalnız bir kazanır. |
| Teslim | Görev satırı kilitlenir; mevcut sorumlu ve IN_PROGRESS, zorunlu alanlar kontrol edilir. Yeni attempt_number belirlenir, snapshot ve teslim durumu yazılır; görev IN_REVIEW ya da DONE olur. |
| İnceleme | Görev ve güncel bekleyen teslim kilitlenir; inceleyicinin hesap kimliği teslim edenin hesabından farklı olmalı (üyelik ID karşılaştırması tek başına yeterli değil). Review insert, submission durum değişikliği, task geçişi ve audit birlikte yazılır. |
| Revizyon | Önceki teslim ve karar korunur, görev IN_PROGRESS. Yeni gönderim yeni satırdır. |
| Ayar değişikliği | Mevcut PENDING_REVIEW teslimi değiştirmez; yeni teslim anındaki politika geçerlidir (AD-08 önerisi). |
| Oturum iptali | Hesap/üyelik durumu güncel kontrol edilir; çıkışta oturum revoked_at yazılır. Kaldırılmış üyelik eski token ile erişemez. |

SQL check ve FK tek başına aktif üyelik, son sahip, rol devri, durum geçişi, aynı hesapla öz-inceleme ve tenant okuma izolasyonunu garanti etmez. Bunlar service katmanında transaction, kilit/versiyon ve izin kontrolleriyle uygulanmalıdır. Rol, üyelik ve politika değişiklikleri ile kritik komutlar ortak kilitleme stratejisi kullanmalıdır.

## 6. Tenant izolasyonu

Her tenant sorgusu workspace_id ve gerekiyorsa project_id ile sınırlandırılır; istemciden gelen kimlik yetki kabul edilmez. Workspace yöneticisine yalnız yönetim metadatası ve izin verilen üyelik işlemleri; görev ve teslim için aktif proje üyeliği gerekir. Platform audit sadece operasyonel olayları gösterir. Workspace audit, proje audit detaylarını otomatik açmaz. activity_logs details alanına token, parola, görev metni veya kişisel hassas içerik yazılmaz; entity_id polimorfik olduğu için DB tarafından FK doğrulanmaz, uygulama kayıt sırasında kapsamı doğrular. Normal DB uygulama rolüne audit UPDATE/DELETE verilmemesi önerilir. RLS ileride ek savunma katmanı olarak değerlendirilebilir; bu taslakta RLS yok ve izolasyon henüz uygulanmış değil.

## 7. İzlenebilirlik

| FR | Tablolar |
|---|---|
| 001–006 | users, auth_tokens, user_sessions |
| 007–012 | workspaces, workspace_members, workspace_settings |
| 013–018 | invitations, workspace_members, project_members |
| 019–026 | projects, project_settings, project_members |
| 027–036 | tasks, task_progress_notes |
| 037–042 | task_submissions, task_reviews, tasks |
| 043–045 | users, workspaces, activity_logs |

## 8. Veri bütünlüğü kabul testleri

| ID | Test | Beklenen |
|---|---|---|
| DB-01 | Aynı Workspace ve kullanıcı için iki aktif üyelik | Unique index reddeder |
| DB-02 | Üyelik kaldırıp yeni dönem oluşturma | Geçmiş korunur, yalnız bir aktif üye |
| DB-03 | Başka tenant üyeliği ile proje üyeliği | Bileşik FK reddeder |
| DB-04 | Başka proje üyesine görev atama | Bileşik FK reddeder |
| DB-05 | Atanmamış IN_PROGRESS görevi | Check reddeder |
| DB-06 | Bir teslimde iki review | Unique reddeder |
| DB-07 | Aynı göreve iki bekleyen teslim | Partial unique reddeder |
| DB-08 | Proje kapsamı olmayan PROJECT daveti | Check reddeder |
| DB-09 | Aynı göreve iki eş zamanlı claim | Transaction ile tek başarı |
| DB-10 | Kendi teslimini farklı üyelik dönemiyle onaylamak | Service hesabı karşılaştırır ve reddeder |
| DB-11 | Çıkarılan Workspace üyesinin eski proje oturumu | Service reddeder |
| DB-12 | Başka tenantın geçerli ID ile okunması | Kapsam filtresi ve izin kontrolü reddeder |

Bu senaryolar test planıdır; çalıştırılmış sonuçlar değildir.

## 9. Açık kararlar ve tasarım sınırları

- AD-01–09 önceki belgelerdeki taslak kararlarıdır. Yeni üyelik dönemi ve sabit rol enum seçimi öneridir. Acil çıkarılan sorumlunun revizyon kurtarma akışı ayrıca tanımlanmalıdır.
- Workspace askıya alma/arşivleme ve hesap silme yaşam döngüsü kesinleşmediği için fiziksel silme veya Workspace status komutu bu taslakta yok.
- Branch/MR zorunluluğu, geliştirici claim/release/görünürlük ayarları 01 belgesinden taşındı; varsayılanları öneridir. Görev görünürlüğü kapalıyken kendi ve sahipsiz görevler görünür (sahipsiz görevi görme/üstlenme ayrı kontrol); başkasının görev geçmişi gizlenir.
- Onaylı/otomatik tamamlanan teslim ayrımı korunur; status alanı başlangıçta fiziksel olarak saklanır ve review ile atomik güncellenir.
- E-posta normalize etme, süresi dolan oturum/token ve audit saklama süreleri uygulama/API aşamasında kesinleştirilir.
- SQL dosyası DDL taslağıdır; çalışan PostgreSQL üzerinde çalıştırılmadı. Mermaid render testi yapılmadı. Bu dosyalar doğrudan production migration olarak kullanılmamalıdır.

## 10. Dosyalar ve sonraki aşama

[PostgreSQL DDL taslağı](10-er-diagram/schema-draft.sql). Mermaid kaynaklarını Draw.io Mermaid içe aktarımıyla veya GitHub Markdown önizlemesiyle kullan. Sonraki aşama: 11-class-diagram.md — domain entity, enum, service ve ilişkiler.
