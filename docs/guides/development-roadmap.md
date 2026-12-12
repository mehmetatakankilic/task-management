# 15 — Development Roadmap | Geliştirme Yol Haritası

**Sürüm:** 0.1 — Analiz/tasarım dizisinin son dokümanı. Uygulama tamamlanmış değildir.

**Temel girdiler:** [01 Project Overview](../analysis/project-overview.md), [03 Functional Requirements](../analysis/functional-requirements.md), [04 NFR](../analysis/non-functional-requirements.md), [09 RBAC](../architecture/rbac-permission-matrix.md), [10 ER](../architecture/er-diagram.md), [11 Class](../architecture/class-diagram.md), [12 Sequence](../architecture/sequence-diagrams.md), [13 Architecture](../architecture/system-architecture.md), [14 API Design](../architecture/api-design.md).

**Ekler:** [İş listesi CSV](15-development-roadmap/backlog.csv), [API implementasyon matrisi CSV](15-development-roadmap/api-implementation-matrix.csv). Bunlar GitHub issue açmak için hazırlık listeleridir; GitHub'a gönderilmedi. Durumları yeni roadmap işleri için NOT_STARTED; mevcut Angular prototipinin tamamlanmış ekranlarını yok saymaz.

## 1. Hedef ve geliştirme yöntemi

MVP: Tek global hesap, birden çok Workspace, farklı projelerde farklı rol, e-posta daveti, proje ayarları, görev havuzu/atama/üstlenme, branch ve MR bilgisi, ilerleme, teslim, onay/revizyon ve geçmiş. Angular + Spring Boot + PostgreSQL Modular Monolith, Docker dağıtımı. Redis/Kafka/Kubernetes, otomatik Git entegrasyonu, ödeme, sprint, özel roller/durumlar, sohbet, ayrı yorum/bildirim modülü MVP dışında.

**Önce backend mi frontend mi?** Mevcut Angular prototipin değerlidir. Angular bileşenlerini baştan yazmadan koru; ancak artık mock verilerle bütün ekranları genişletmek yerine backend temeli ve her özelliğin gerçek API entegrasyonunu birlikte bitir. Dikey dilim: entity/migration -> domain/service -> scoped REST/test -> Angular API/ekran -> kabul testi. Bir faz gerçekten çalışmadan sonraki fazı bağımlı özelliklerle büyütme.

Her faz kabul kapısıyla biter. Süre tahmini verilmedi: mevcut Git deposunun kodu, günlük çalışma saati, ekip kapasitesi ve ilk migration/runtime denemesi görülmeden güvenilir takvim çıkarılamaz. Fazlar sprint değildir; kendi başına veya ekiple yürütülebilir.

## 2. Başlangıç durumu ve kapsam kontrolü

| Mevcut Angular prototipi (kullanıcının bildirdiği) | Yapılacak |
|---|---|
| Angular 20.3, CDK, Lucide, SCSS, Git | Sürüm ve build doğrula; mevcut kod korunur |
| Login + demo auth, guard, /admin ve /developer rotaları | Gerçek session, CSRF, workspace/project routes |
| Admin dashboard, user/project/member/task ekranları | Workspace ve Project ayrımına uyarlama; global kullanıcı yönetimi sadece platform scope |
| Developer dashboard ve Projelerim | Aktif üyeliklere göre liste ve navigation |
| Developer Kanban, Task Detail, My Tasks, teslim ve review placeholder | Gerçek API ile P05–P06 |
| Bildirimler ve yorumlar | Zorunlu MVP kapsamında değil; ilerleme notu ayrı |
| Light/dark theme | Korunur; responsive/keyboard test |
| Spring Boot, DB, production | Bu proje için çalışır kaynak/kurulum doğrulanmadı; P01'de başlar |

Kaynak kodu yerel Windows makinesinde bulunuyor olabilir; bu doküman hazırlanırken repo üzerinde build veya değişiklik yapılmadı. Rota, model ve ekran envanteri ilk işte doğrulanacak.

## 3. Fazlar ve bağımlılıklar

```mermaid
flowchart TD
    A["P00 Tasarım / envanter"] --> B["P01 Altyapı / migration"]
    B --> C["P02 Kimlik ve oturum"]
    C --> D["P03 Workspace / Project / RBAC"]
    D --> E["P04 Davet / ekip"]
    E --> F["P05 Task / Kanban"]
    F --> G["P06 Submission / Review"]
    G --> H["P07 Yaşam döngüsü / audit"]
    H --> I["P08 Doğrulama"]
    I --> J["P09 Pilot / deployment"]
```

| Faz | Hedef | Ön koşul | Kabul kapısı |
|---|---|---|---|
| P00 | Tasarım kararları ve repo envanteri | — | Kod tabanı ve taslak kararlar kayıt altına alınmış; MVP kapsamı ve altyapı seçimi net. |
| P01 | Geliştirme altyapısı ve veritabanı | P00 | Temiz ortamda Angular/Java build, gerçek PostgreSQL migration, testler ve güvenli lokal konfigürasyon çalışır. |
| P02 | Kimlik ve oturum | P01 | Kayıt, doğrulama, login/logout, reset ve profil; CSRF ve session iptali negatif testleri geçer. |
| P03 | Workspace, Project ve yetki temeli | P02 | İki bağımsız tenant; proje rolleri, izinli ayarlar ve kapsam bazlı navigasyon çalışır. |
| P04 | Davet ve ekip kurulumu | P03 | Yeni/mevcut kullanıcı davetten katılır; TL sınırı, tekil kabul, e-posta hata akışı doğrulanır. |
| P05 | Görev yönetimi ve Kanban | P04 | TODO, assignment, claim, start, branch/not, release ve My Tasks; eşzamanlı claim tek kazanan. |
| P06 | Teslim ve inceleme | P05 | IN_REVIEW, onay, revizyon ve yeniden teslim; kişisel profil AUTO_COMPLETED; tek review. |
| P07 | Üyelik yaşam döngüsü, audit ve platform | P06 | Üye çıkarma/ayrılma/devir, acil iptal, audit ekranları ve hesap askısı; geçmiş ve izolasyon korunur. |
| P08 | MVP doğrulama ve güvenlik | P07 | 32 API kabul testi, RB/ST/QT senaryoları, gerçek DB yarışları, E2E ve staging release doğrulaması. |
| P09 | Deployment, pilot ve yayın | P08 | HTTPS, migration, yedek/restore, log, health ve kontrollü pilot; onaylı go-live. |

## 4. Faz bazlı backlog

Aşağıdaki işlerin her biri ayrı branch/PR olarak ele alınabilir. İşler birbirine bağlıdır; CSV'de dependency, operationId, test ve durum kolonları bulunur. 69 endpoint'in tamamı bir kez bir implementasyon işine atanmıştır. Testlerin bir bölümü sonraki fazda tüm önkoşullarıyla tamamlanır; negatif testler ilk ilgili fazdan yazılır.

### P00 — Tasarım kararları ve repo envanteri

#### DEV-001 — Repo ve frontend envanteri

- **Bağımlılık:** —.
- **Uygulama:** Mevcut Angular build/test, package.json, routes, layout, mock auth, modeller ve placeholder ekranları incele; çalışan ekranların baseline ekran görüntüsü/commitini al.
- [ ] **Tamamlanma:** Mevcut dosyalar bozulmadan baseline commit/branch ve yeniden kullanım listesi.

#### DEV-002 — ADR ve AD kararlarını kaydet

- **Bağımlılık:** DEV-001.
- **Uygulama:** 13 ADR/03 AD politikalarını değerlendir; aşağıdaki karar kapıları; scope ve initial role davranışını onayla.
- [ ] **Tamamlanma:** Onaylanan/ertelenen kararlar docs ve issue listesinde açık.

**Faz kabul kapısı:** Kod tabanı ve taslak kararlar kayıt altına alınmış; MVP kapsamı ve altyapı seçimi net.

### P01 — Geliştirme altyapısı ve veritabanı

#### DEV-003 — Monorepo ve local ortam

- **Bağımlılık:** DEV-002.
- **Uygulama:** Frontend dosyalarını koru; backend Spring Initializr/Maven Wrapper, modül paketleri; local PostgreSQL Compose, env.example, secrets ignore. Mevcut proje root taşıması gerekiyorsa ayrı commit.
- [ ] **Tamamlanma:** Temiz checkout bağımlılıklar ve local DB ile build; README kurulum notu.

#### DEV-004 — ER ve Flyway migration

- **Bağımlılık:** DEV-003.
- **Uygulama:** 10 schema-draft.sql tüm 15 tablo, FK, CHECK, partial unique index; gerçek PostgreSQL migration test et, V1 olarak sabitle; ORM validate; seed yalnız dev/test.
- [ ] **Tamamlanma:** Boş DB migrate; tekrar migration no-op; invalid scope ilişkileri/uniqueness reddedilir.

#### DEV-005 — API ve test temeli

- **Bağımlılık:** DEV-003, DEV-004.
- **Uygulama:** DTO validation, Problem Details/GlobalExceptionHandler, requestId, repository scope guard, Testcontainers, CI build/test; 14 OpenAPI tam validator ve contract check.
- **Kabul testleri:** API-T30.
- [ ] **Tamamlanma:** Backend build, health ve hata formatı; OpenAPI araç doğrulaması geçer.

#### DEV-006 — Audit yazma ve transaction altyapısı

- **Bağımlılık:** DEV-004, DEV-005.
- **Uygulama:** ActivityLog append, scope ve güvenli alanlar; transaction rollback, lock sırası, test helper. UI audit daha sonra.
- **Kabul testleri:** API-T28, API-T31.
- [ ] **Tamamlanma:** Audit yazma hatasında kritik işlem rollback; istemci audit yazamaz.

**Faz kabul kapısı:** Temiz ortamda Angular/Java build, gerçek PostgreSQL migration, testler ve güvenli lokal konfigürasyon çalışır.

### P02 — Kimlik ve oturum

#### DEV-007 — Kayıt ve token doğrulama

- **Bağımlılık:** DEV-005, DEV-006.
- **Uygulama:** AuthService, UserRepository, AuthTokenRepository; normalize email, hash, UNVERIFIED/ACTIVE, MailGateway local test; resend, tek tüketim.
- **API (operationId):** `register`, `verifyEmail`, `resendVerification`.
- **Kabul testleri:** API-T02, API-T03, API-T32.
- [ ] **Tamamlanma:** Geçerli link aktif eder; tekrar kullanım ve e-posta keşfi testi.

#### DEV-008 — Opaque session ve CSRF

- **Bağımlılık:** DEV-007.
- **Uygulama:** UserSessionRepository, Security filter, anonymous bootstrap, auth cookie/CSRF, 12h önerisi, login/logout/session; rate limit ve token rotasyonu.
- **API (operationId):** `getCsrf`, `login`, `getSession`, `logout`.
- **Kabul testleri:** API-T01, API-T04.
- [ ] **Tamamlanma:** Cookie ve CSRF doğrulama; çıkış/süre/askı sonrası erişim yok (askı P07).

#### DEV-009 — Password reset ve profil

- **Bağımlılık:** DEV-008.
- **Uygulama:** Reset request/confirm, session revoke, güvenli mesaj; kendi profil read/update.
- **API (operationId):** `requestPasswordReset`, `confirmPasswordReset`, `getProfile`, `updateProfile`.
- **Kabul testleri:** API-T02, API-T03, API-T04.
- [ ] **Tamamlanma:** Eski session iptali; rol/durum profile PATCH ile değişmez.

#### DEV-010 — Angular gerçek authentication

- **Bağımlılık:** DEV-008, DEV-009.
- **Uygulama:** Login formunu koru; register/verify/reset ekranlarını tamamla; session bootstrap, CSRF interceptor, error handling, guard; demo auth yalnız dev/test.
- [ ] **Tamamlanma:** Tarayıcı refresh, login/logout/reset gerçek API; global role mock production yok.

**Faz kabul kapısı:** Kayıt, doğrulama, login/logout, reset ve profil; CSRF ve session iptali negatif testleri geçer.

### P03 — Workspace, Project ve yetki temeli

#### DEV-011 — Workspace oluşturma ve seçim

- **Bağımlılık:** DEV-010.
- **Uygulama:** WorkspaceService settings + OWNER atomik; list/detail, ayar; frontend workspace list/shell.
- **API (operationId):** `createWorkspace`, `listWorkspaces`, `getWorkspace`, `getWorkspaceSettings`, `updateWorkspaceSettings`.
- **Kabul testleri:** API-T05, API-T07.
- [ ] **Tamamlanma:** İki kullanıcı/tenant izolasyonu; ilk OWNER ve settings oluşturulur.

#### DEV-012 — PermissionService ve scoped sorgular

- **Bağımlılık:** DEV-011.
- **Uygulama:** 09 RBAC + role grant + aktif üyelik + policy; platform/workspace/project ayrımı; query ve command scope; negatif test başlangıcı.
- **Kabul testleri:** API-T05, API-T06, API-T25.
- [ ] **Tamamlanma:** Her korumalı use case merkezi kontrollerden geçer; role yükseltme yok.

#### DEV-013 — Proje oluşturma ve meta/detay

- **Bağımlılık:** DEV-012.
- **Uygulama:** ProjectService, first PROJECT_ADMIN ve settings atomik; code tekil; personalProfile; Angular project shell, metadata-only ekranı.
- **API (operationId):** `listProjects`, `createProject`, `getProject`, `updateProject`.
- **Kabul testleri:** API-T06, API-T07.
- [ ] **Tamamlanma:** Workspace admin üyelik yoksa metadata var, içerik yok.

#### DEV-014 — Proje iş akışı ve izin ayarları

- **Bağımlılık:** DEV-013.
- **Uygulama:** Workflow ve permission ayrı PATCH; server whitelist ve role policy; frontend ayrı settings sekmeleri.
- **API (operationId):** `getProjectSettings`, `updateWorkflow`, `updatePermissions`.
- **Kabul testleri:** API-T10, API-T24.
- [ ] **Tamamlanma:** Yalnız PROJECT_ADMIN ayar değiştirir; state korumaları uygulanır (P06 doğrulaması).

#### DEV-015 — Üye okuma, ekleme ve rol grant

- **Bağımlılık:** DEV-012, DEV-013.
- **Uygulama:** Workspace member list/role, Project member add/list/role, eligible ve assignable minimum DTO; üyelikler scope doğrulamalı. Çıkarma P07.
- **API (operationId):** `listWorkspaceMembers`, `changeWorkspaceRole`, `listProjectMembers`, `addProjectMember`, `changeProjectRole`, `listEligibleWorkspaceMembers`, `listAssignableMembers`.
- **Kabul testleri:** API-T09, API-T10, API-T11, API-T25.
- [ ] **Tamamlanma:** TL yalnız izinli alt rol ekler; kendi rolünü yükseltmez; dış tenant üyeliği ret.

**Faz kabul kapısı:** İki bağımsız tenant; proje rolleri, izinli ayarlar ve kapsam bazlı navigasyon çalışır.

### P04 — Davet ve ekip kurulumu

#### DEV-016 — Workspace ve Project davetleri

- **Bağımlılık:** DEV-015, DEV-007.
- **Uygulama:** InvitationService, token hash, role check, deliveryStatus ve MailGateway, expire/revoke/resend, list; dev/test mail transport.
- **API (operationId):** `createWorkspaceInvitation`, `listWorkspaceInvitations`, `revokeWorkspaceInvitation`, `resendWorkspaceInvitation`, `createProjectInvitation`, `listProjectInvitations`, `revokeProjectInvitation`, `resendProjectInvitation`.
- **Kabul testleri:** API-T10, API-T12, API-T15, API-T32.
- [ ] **Tamamlanma:** Davet üyelik oluşturmaz; rol ve dış davet ayarı kontrol; mail hatasında kayıt korunur.

#### DEV-017 — Davet kabul ve doğrulama

- **Bağımlılık:** DEV-016.
- **Uygulama:** Anonim validate privacy; ACTIVE eşleşen hesap, issuer güncel izin, atomik üyelik + ACCEPTED; existing role korunur.
- **API (operationId):** `validateInvitation`, `acceptInvitation`.
- **Kabul testleri:** API-T12, API-T13, API-T14.
- [ ] **Tamamlanma:** Yeni/eski hesap; iki paralel kabul tek üyelik; yanlış e-posta/issuer ret.

#### DEV-018 — Angular davet ve üye yönetimi

- **Bağımlılık:** DEV-017.
- **Uygulama:** Invite fragment güvenli tüketim, register/login geri dönüşü, davet list/revoke/resend, üyelik ve role ekranı.
- [ ] **Tamamlanma:** Gerçek tarayıcı üzerinden davet -> login/verify -> hedef kapsam.

**Faz kabul kapısı:** Yeni/mevcut kullanıcı davetten katılır; TL sınırı, tekil kabul, e-posta hata akışı doğrulanır.

### P05 — Görev yönetimi ve Kanban

#### DEV-019 — Task domain, read ve create

- **Bağımlılık:** DEV-018.
- **Uygulama:** Task/TaskRepository, task_number, TODO, scoped pagination/filter, DTO allowedActions; My Tasks.
- **API (operationId):** `createTask`, `listTasks`, `getTask`, `listMyTasks`.
- **Kabul testleri:** API-T16, API-T29.
- [ ] **Tamamlanma:** A/B proje, Viewer read, visibility ve numara tekilliği.

#### DEV-020 — Atama ve eşzamanlı üstlenme

- **Bağımlılık:** DEV-019.
- **Uygulama:** Assign TODO, claim koşullu UPDATE, start/release, version check, aynı TX audit.
- **API (operationId):** `assignTask`, `claimTask`, `startTask`, `releaseTask`.
- **Kabul testleri:** API-T16, API-T18, API-T19, API-T31.
- [ ] **Tamamlanma:** İki paralel claim tek başarı; başkasına ait görev veya yanlış durum reddedilir.

#### DEV-021 — Metadata, teknik bilgi ve ilerleme

- **Bağımlılık:** DEV-020.
- **Uygulama:** Alan whitelist, owner/role/state kontrolü; SOFTWARE source/target/MR; append-only progress notes.
- **API (operationId):** `updateTaskMetadata`, `updateTechnicalInfo`, `addProgressNote`, `listProgressNotes`.
- **Kabul testleri:** API-T17, API-T20.
- [ ] **Tamamlanma:** Version artışı, stale 409; DONE ve yetkisiz update ret.

#### DEV-022 — Angular Kanban ve Task detay

- **Bağımlılık:** DEV-021.
- **Uygulama:** 4 kolon, ayrı paginated status query, CDK drop yerine iş komutu; klavye buton; 409 reload, branch formu ve My Tasks.
- [ ] **Tamamlanma:** Geliştirici gerçek API ile claim/branch/not/release; diğer scope cache temiz.

**Faz kabul kapısı:** TODO, assignment, claim, start, branch/not, release ve My Tasks; eşzamanlı claim tek kazanan.

### P06 — Teslim ve inceleme

#### DEV-023 — Submission ve state transition

- **Bağımlılık:** DEV-022.
- **Uygulama:** SubmissionService, immutable snapshot, attempt, policy reviewRequired ve alan validation; aynı TX task/submit/audit.
- **API (operationId):** `submitTask`, `listSubmissions`.
- **Kabul testleri:** API-T21, API-T24.
- [ ] **Tamamlanma:** İncelemeli ve onaysız kişisel akış; revizyon sonrası yeni attempt.

#### DEV-024 — Review domain ve kuyruk

- **Bağımlılık:** DEV-023.
- **Uygulama:** ReviewService, pending queue, current submission, reject self-review, gerekçe; approve/revision yarış testi.
- **API (operationId):** `listReviewQueue`, `approveSubmission`, `requestRevision`.
- **Kabul testleri:** API-T22, API-T23, API-T24.
- [ ] **Tamamlanma:** Tek karar; review ve task durumları atomik; geçmiş korunur.

#### DEV-025 — Angular teslim ve review ekranı

- **Bağımlılık:** DEV-024.
- **Uygulama:** Submission form/validation, history, manager/reviewer queue ve revizyon dialogu, DONE readonly.
- [ ] **Tamamlanma:** E2E claim -> submit -> revision -> resubmit -> approve.

**Faz kabul kapısı:** IN_REVIEW, onay, revizyon ve yeniden teslim; kişisel profil AUTO_COMPLETED; tek review.

### P07 — Üyelik yaşam döngüsü, audit ve platform

#### DEV-026 — Üyelik çıkarma ve sahiplik devri

- **Bağımlılık:** DEV-025.
- **Uygulama:** AD-05 onaylı normal/acil removal yaklaşımı; son OWNER/PA, açık görevler çözülür; Workspace cascade, geçmiş soft removal.
- **API (operationId):** `transferOwnership`, `removeWorkspaceMember`, `leaveWorkspace`, `removeProjectMember`, `leaveProject`.
- **Kabul testleri:** API-T08, API-T26, API-T31.
- [ ] **Tamamlanma:** Açık iş kurtarma kapsamı test; revoked membership yeni erişimi engeller.

#### DEV-027 — Platform operasyonları

- **Bağımlılık:** DEV-026.
- **Uygulama:** Minimal counts/account DTO, suspend/restore; güvenli admin bootstrap operatör komutu (public rol endpoint yok), oturum iptali.
- **API (operationId):** `platformOverview`, `listPlatformAccounts`, `suspendAccount`, `restoreAccount`.
- **Kabul testleri:** API-T04, API-T27.
- [ ] **Tamamlanma:** PLATFORM_ADMIN default tenant içerik erişimi yok; eski session geçersiz.

#### DEV-028 — Scoped audit okumaları ve yönetim UI

- **Bağımlılık:** DEV-027.
- **Uygulama:** Workspace/Project/Platform farklı audit scope, pagination; üyelik çıkarma, devretme ve platform ekranları.
- **API (operationId):** `listWorkspaceAudit`, `listProjectAudit`, `listPlatformAudit`.
- **Kabul testleri:** API-T28, API-T29.
- [ ] **Tamamlanma:** Audit sadece izinli kapsam; normal kullanıcı yazamaz; UI hata/durumu işler.

**Faz kabul kapısı:** Üye çıkarma/ayrılma/devir, acil iptal, audit ekranları ve hesap askısı; geçmiş ve izolasyon korunur.

### P08 — MVP doğrulama ve güvenlik

#### DEV-029 — API sözleşme ve güvenlik suite

- **Bağımlılık:** DEV-028.
- **Uygulama:** Tüm OpenAPI operasyonları, 32 API-T, RB-01–20, ST-01–12; PostgreSQL gerçek integration; CSRF, XSS safe rendering, IDOR, role, revocation race.
- **Kabul testleri:** API-T01–32.
- [ ] **Tamamlanma:** Tüm zorunlu testler geçer; unresolved critical/high güvenlik açığı yok.

#### DEV-030 — UI E2E ve erişilebilirlik

- **Bağımlılık:** DEV-029.
- **Uygulama:** Playwright multi-user flows, responsive (360/768/1440), keyboard, loading/empty/error; API contract diff.
- [ ] **Tamamlanma:** Ana yol ve negatif senaryolar, klavye akışı test raporu.

#### DEV-031 — Performans ve operasyon kapısı

- **Bağımlılık:** DEV-029, DEV-030.
- **Uygulama:** NFR/QT testleri, sentetik yük; DB query planı, hata oranı, log redaction; yedek/restore staging.
- [ ] **Tamamlanma:** Ölçümlü hedef/istisna kaydı, restore doğrulandı; production readiness raporu.

**Faz kabul kapısı:** 32 API kabul testi, RB/ST/QT senaryoları, gerçek DB yarışları, E2E ve staging release doğrulaması.

### P09 — Deployment, pilot ve yayın

#### DEV-032 — Container ve staging deployment

- **Bağımlılık:** DEV-031.
- **Uygulama:** Docker multi-stage, reverse proxy same-origin, TLS, private DB/API, migration job, secrets, health; CI immutable image.
- [ ] **Tamamlanma:** İzole staging deploy/upgrade; smoke, rollback uyumluluğu.

#### DEV-033 — Pilot ve production yayın

- **Bağımlılık:** DEV-032.
- **Uygulama:** AD-09 saklama/hesap politikası, onay, backup, offsite restore, issue triage, pilot ekibi; final checklist; gerçek deployment ayrıca yetkili onayla.
- [ ] **Tamamlanma:** Go-live karar kaydı, pilot kullanıcı geri bildirimi ve işletim dökümanı.

**Faz kabul kapısı:** HTTPS, migration, yedek/restore, log, health ve kontrollü pilot; onaylı go-live.

## 5. Kodlamaya başlama: ilk çalışma oturumu

### 5.1 Mevcut frontend'i sabitle

Windows PowerShell / projenin kök dizininde, önce yalnız inceleme:

```powershell
git status --short
git branch --show-current
git log -1 --oneline
git remote -v
node --version
npm --version
java -version
docker --version
docker compose version
```

Angular package.json mevcut kökteyse aynı dizinde, frontend alt dizinindeyse orada:

```powershell
npm ci
npm run build
```

npm ci yalnız lockfile mevcut ve uyumlu ise; paket değişikliği gerektiren sorun çıkarsa önce nedeni incelenir. Mevcut değişiklikleri kaybetme: reset --hard, force push ve toplu dosya silme yok. npm run test komutunun varlığını package.json'dan doğrula. Başlangıç build çıktısı ve Git status kaydedilir. Mevcut mock auth'u production güvenliği olarak kabul etme.

### 5.2 Backend iskeleti

13 mimarisindeki Java 21 LTS önerisini ve uyumlu Spring Boot sürümünü geliştirmenin başında doğrula; mevcut Java 17 tecrübesi var, bu projede seçilecek JDK sabitlenmeli. Spring Initializr ile Maven + Java, packaging Jar, group örn. `com.example`, artifact `taskmanagement`. Dependency adayları:

- Spring Web, Spring Security, Validation
- Spring Data JPA, PostgreSQL Driver, Flyway (seçilen sürümün PostgreSQL modülü gerekiyorsa)
- Spring Boot Actuator, Mail
- Spring Boot Test, Security Test ve Testcontainers PostgreSQL
- OpenAPI uyumlu kütüphane (seçilen Boot sürümüyle uyumluluğu doğrula)

Backend klasörü, Compose local DB, env.example ve gitignore oluşturulur; gerçek DB parola/SMTP secret commit edilmez. Uygulama başlangıcı testleri, health endpoint'i ve PostgreSQL migration tamamlanmadan ilk feature başlamaz. Hibernate ddl-auto=validate, Flyway şema kaynağıdır.

### 5.3 İlk iş commit sırası (öneri)

```text
chore: preserve existing angular prototype
chore: initialise spring boot backend and local postgres
feat(db): add initial flyway migration
feat(core): add problem responses and integration test setup
feat(audit): add transactional audit infrastructure
feat(auth): implement registration and email verification
feat(auth): implement opaque sessions and csrf
feat(frontend): connect existing login to real auth api
```

Gerçek commit yalnız ilgili kod/test tamamlandığında; bu dosya bir commit çalıştırmaz. Repo yapısı uygunsa `feature/backend-foundation` gibi branch aç. Main/develop protected branch önerisi; çalışma değişiklikleri staged olduğundan emin ol. İlgisiz dosyaları commit etme.

## 6. Uygulama öncesi karar kapıları (AD/ADR)

| Karar | Başlangıç önerisi | Ne zaman çözülmeli? |
|---|---|---|
| AD-01 | Workspace yönetim metadata ayrı; private içerik için Project üyeliği | P03 öncesi |
| AD-02 | Tek sabit rol/membership, permission toggles | P03 öncesi |
| AD-03 | PM/TL yalnız ayar açık ve DEVELOPER/VIEWER davet/ekleme | P04 öncesi |
| AD-04 | Yönetici iş yapma ayarı açık; self-review yasak | P05–P06 öncesi |
| AD-05 | Normal çıkarma öncesi açık iş çözümü; güvenlik iptali gecikmez; revizyon için güvenli yeniden atama | P07 öncesi; geçersiz access her fazda ret |
| AD-06 | Dış davet default false; açıkken sınırlı MEMBER + hedef proje | P04 öncesi |
| AD-07 | Davet 7 gün, resend yeni token | P04 öncesi |
| AD-08 | Bekleyen review otomatik tamamlanmaz | P06 öncesi |
| AD-09 | Physical deletion kapsam dışı; retention, hesap/veri talebi, yedek ve operasyon politikası | P09 öncesi |
| ADR-05 | Opaque session 12 saat, güvenli cookie ve session-bound CSRF | P02 öncesi |
| ADR-08 | Flyway, scoped queries, transaction lock protocol | P01 ve P03 |
| ADR-09 | Commit sonrası mail + failure tracking ve manuel resend | P02/P04 |
| ADR-10 | Docker Compose / Dokploy, hosting ve TLS | P09 |
| API kararları | 14 version alanı, 422, endpoint isimleri, 15 dk anonim CSRF | P01 contract doğrulama / P02 |

AD-05 kritik boşluk: çıkarılan sorumluya ait IN_PROGRESS iş normal removal öncesi havuza alınmalı veya geçerli yeniden dağıtım yapılmalı; güvenlik iptali erişimi hemen sonlandırır. Acil iptal sonrası IN_REVIEW teslimi korunur; revizyon dönerse kaldırılmış sorumlunun işi yetkili yönetici tarafından güvenli recovery komutuyla çözülmelidir. Mevcut 14 API bu özel recovery/acil iptal komutunu ayrı detaylandırmadı; P07 öncesinde tasarım/API revizyonu ve negatif test gerekir. Geçersiz kullanıcıya yeniden erişim vererek çözüm üretilmez. Bu belgedeki temel 69 operasyon sayısına henüz onaylanmamış komutlar dahil değildir.

Viewer geçmiş, yönetici rol verme, privacy ve görev görünürlüğü varsayılanları 09 matrisine bağlıdır. Workspace status lifecycle tasarlanmadığı için P07'de yalnız account suspend/restore. Onaylanmamış iş politikaları final ürün kararı gibi sunulmaz.

## 7. Definition of Done (her feature)

- [ ] İlgili FR/UC/SD ve RBAC ile uyumlu acceptance criteria.
- [ ] Request/Response DTO whitelist ve server validation; OpenAPI güncel, breaking change kararı dokümante.
- [ ] Entity/DB constraint ve migration, gerçek PostgreSQL entegrasyon testi. Yeni migration geriye dönük uyumluluk ve restore değerlendirmesi.
- [ ] Scoped query ve actor permission; pozitif ve negatif test; değişen üyelik/role yarışları.
- [ ] Kritik işlemlerde tek transaction ve append-only audit; hata rollback.
- [ ] Angular gerçek API, loading/empty/error/409; klavye ve responsive.
- [ ] Sırlar response, log, bundle veya Git'te yok; uygun security test.
- [ ] Build/test CI yeşil, PR review, README/docs güncel.
- [ ] Kullanım senaryosu en az bir test kullanıcısı ile doğrulandı; 'tamamlandı' ancak ilgili acceptance geçince.

## 8. Test ve üretim kabul kapısı

32 API-T planı [14 API kabul testleri](../architecture/api-design/acceptance-tests.md)'nde; 20 RB, 12 ST, 19 SQ, 12 QT testleri ilgili dokümanlarda. Birbirleriyle örtüşebilir; sayı toplamı benzersiz otomatik test sayısı değildir.

| Kontrol | Ne zaman | Başarı koşulu |
|---|---|---|
| DB schema ve migration | P01, her migration | 15 tablo, FK/check/index doğrulanır, duplicate/çapraz scope reddedilir |
| Auth/CSRF | P02, P08 | Tekil token tüketimi, iptal, XSS/CSRF negatif, cookie güvenliği |
| RBAC/tenant | P03–P08 | A/B workspace ve project; metadata ayrı, role escalation ret |
| Davet | P04 | Yanlış e-posta, süresi dolan token, yetki kaybı, paralel kabul, mail hatası |
| Task | P05 | Claim ve release state, stale version, ownership, pagination |
| Review | P06 | Onay/revizyon yarışı, self-review ret, attempt snapshot, kişisel profil |
| Removal/platform | P07 | Son owner/admin kuralı, scope revoke, acil açık iş çözümü, stale session |
| E2E | P02–P08 | Register -> workspace -> project/invite -> claim -> branch -> submit -> review |
| NFR yük | P08 | 50 eşzamanlı, 10 workspace, 50 proje, 10k görev, 15 dk; p95 okuma ≤500ms/yazma ≤1000ms, <%1 beklenmeyen 5xx öneri hedefleri |
| Recovery | P08/P09 | Şifreli günlük offsite yedek; izole restore testi, RPO ≤24 saat/RTO ≤4 saat öneri |
| Release | P09 | HTTPS, private DB/API, secrets, backup, health/smoke ve kullanıcı onayı |

Performans ve recovery hedefleri 04 NFR'den taşındı; gerçek test sonucu değildir. Yük testi e-posta dış servisleri hariç, CPU/RAM/test koşulları raporlanır. Kritik engel varsa pilot ertelenir, ürün güvenliğini düşürerek hedef tutturulmaz.

### Pilot senaryosu: 3G Vakfı örneği

Sentetik isim, e-posta ve repository linkleriyle test tenant oluştur. Hoca/mentor PROJECT_ADMIN veya PROJECT_MANAGER; teknik lider TECH_LEAD (izin ayarlı); 2 geliştirici DEVELOPER; Viewer. İki bağımsız workspace ve iki proje ile scope testi. Bir görevi iki kişi aynı anda üstlenir, birisi kazanır; branch ve MR bilgisi girer, teslim eder; inceleyici revizyon ister, yeni attempt, onay. Diğer projenin kullanıcısı görevi göremez. Kullanıcı kaldırılınca yeni isteği reddedilir. Pilot gerçek ekip verisiyle ancak sahiplerinin uygun onayı ve saklama/erişim politikası tamamlanınca başlar. Sistem Git merge yapmaz; manuel branch koordinasyonu sağlar.

## 9. Git ve release çalışma düzeni

Öneri: main yayınlanabilir, develop entegrasyon (ekip çalışmasında); feature/<konu> kısa ömürlü PR. Tek kişinin çalışmasında main + feature branch de yeterli. Her PR ilgili DEV ID, test ve docs referansı içerir. Main'e kırıcı migration veya secret gönderilmez; CI başarı ve review. Production deploy onayı ayrıca.

MVP bitti denebilmesi için tüm zorunlu faz kapıları geçer, 69 sözleşme operasyonu gerçek uygulamada doğrulanır, API revizyonu gerekiyorsa izlenebilir, test raporları ve README güncellenir. Etiket önerisi: v0.1.0 pilot, v1.0.0 ancak yayın kriterleri sağlandıktan sonra.

## 10. Teslim edilen tasarım seti

01 Project Overview; 02 Actor Definitions; 03 FR; 04 NFR; 05 Use Cases; 06 Use Case Specifications; 07 Activity; 08 State Machine; 09 RBAC; 10 ER; 11 Class; 12 Sequence; 13 System Architecture; 14 API Design; 15 Development Roadmap.

Analiz dokümanları 15/15 oluşturuldu. Bu bir yazılım teslim yüzdesi değildir. 33 roadmap işi, 69 API operasyonu, 10 faz önerisi; 14 OpenAPI kaynak dosyası esas alınarak operasyon dağılımı doğrulanmıştır. Önceki sohbet özeti yerine YAML tag sayıları esas alındığında 14 Project ve 5 Review operasyonu bulunur.

**Sonraki gerçek adım: DEV-001 (repo envanteri ve Angular build), ardından DEV-002 ve P01.** Kodlama, migration, test ve deployment bu planın parçası olarak daha sonra yürütülecek; henüz yapılmadı.
