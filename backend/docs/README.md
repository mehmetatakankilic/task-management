# Backend İlerleme Durumu ve Modül Özeti

**Proje:** TaskFlow — Multi-Tenant Project & Task Management Platform
**Teknoloji:** Java 21 LTS · Spring Boot 4.2.0 · Spring MVC · Spring Data JPA (Hibernate 7) · Spring Security · PostgreSQL · Flyway · Testcontainers
**Güncelleme:** 16 Aralık 2026

Bu doküman `backend/` altında nelerin bittiğini ve sırada ne olduğunu özetler. Kurulum ve çalıştırma için [backend/README.md](../README.md), test hesapları için [dev-test-accounts.md](dev-test-accounts.md), otomatik test mimarisi ve çalıştırma komutları için [testing-guide.md](testing-guide.md) dosyasına bakın.

---

## 1. Paket Yapısı

Katman bazlı Clean Architecture: **`api → application → domain ← infrastructure`**

```text
backend/src/main/java/com/mehmetatakankilic/taskmanagement/
├── TaskManagementApplication.java
├── api/                         # REST Controller'lar ve HTTP DTO'ları
│   ├── audit/                   # AuditController
│   ├── auth/                    # AuthController, ProfileController, AuthDtos
│   ├── invitation/              # InvitationController, InvitationDtos
│   ├── platform/                # PlatformController
│   ├── project/                 # ProjectController, ProjectDtos
│   ├── review/                  # ReviewController, ReviewDtos
│   ├── task/                    # ProjectTaskController, MyTasksController, TaskDtos
│   └── workspace/               # WorkspaceController, WorkspaceDtos
├── application/                 # Use case servisleri, transaction sınırları, RBAC ve port'lar
│   ├── audit/                   # AuditService, AuditQueryService
│   ├── auth/                    # AuthService, AuthenticatedUser, AuthMailPort
│   ├── authorization/           # AuthorizationService, Permission, WorkspaceAccess, ProjectAccess
│   ├── invitation/              # InvitationService, InvitationMailPort
│   ├── platform/                # PlatformService
│   ├── project/                 # ProjectService
│   ├── review/                  # ReviewService
│   ├── task/                    # TaskService
│   └── workspace/               # WorkspaceService
├── domain/                      # Saf Java enum'ları (Spring/JPA bağımsız)
│   ├── audit/                   # AuditScope
│   ├── identity/                # UserStatus, PlatformRole, AuthTokenPurpose
│   ├── invitation/              # InvitationScope, InvitationStatus, InvitationDeliveryStatus
│   ├── project/                 # ProjectRole, ProjectMemberStatus
│   ├── task/                    # TaskType, TaskPriority, TaskStatus, SubmissionStatus, ReviewDecision
│   └── workspace/               # WorkspaceRole, WorkspaceMemberStatus
├── infrastructure/
│   ├── persistence/             # 15 @Entity + 15 JpaRepository + DevDataSeeder
│   └── security/                # SecurityConfig, SessionAuthenticationFilter, TokenHashingService, mail adapter'ları
└── shared/                      # RFC 9457 hata altyapısı, PageResponse, RequestIdFilter, Clock
```

---

## 2. Tamamlanan İşler

| Bileşen | Durum | Özet |
|---|---|---|
| **Domain & Persistence** | Tamam | 16 enum, 15 `@Entity`, 15 `JpaRepository`. ER diyagramıyla birebir. |
| **Shared altyapı** | Tamam | RFC 9457 `application/problem+json` (`GlobalExceptionHandler`, `ErrorCode`, `ApiException`), `RequestIdFilter`, `PageResponse<T>`, UTC `Clock`. |
| **Auth (`P02`)** | Tamam | Opaque `HttpOnly; SameSite=Lax` cookie session, `BCrypt(12)`, SHA-256 token hash, `X-XSRF-TOKEN` CSRF. 11 uç. |
| **RBAC + Workspace & Project (`P03`)** | Tamam | `AuthorizationService` (AD-01, rol verme sınırları, 17 toggle). Workspace 10 uç, Project 14 uç. |
| **Davetler (`P04`)** | Tamam | Workspace ve proje davetleri; kilitli e-posta ile kabul, `validate`, `revoke`, `resend`. 10 uç. |
| **Görev yaşam döngüsü (`P05`)** | Tamam | Oluşturma, atama, `claim`, `start`, `release`, teknik bilgi, ilerleme notu, `expectedVersion` optimistic locking. 12 uç. |
| **Teslim & İnceleme (`P06`)** | Tamam | Teslim snapshot'ı, inceleme kuyruğu, `approve`, `request-revision`, `ST-05` self-review engeli. 5 uç. |
| **Audit & Platform (`P07`)** | Tamam | Kapsam bazlı audit listeleme (3 uç), hesap askıya alma/geri yükleme (4 uç). |
| **Flyway şeması** | Tamam | `V1__initial_schema.sql` (15 tablo, FK, CHECK, partial unique) + `V2__single_active_workspace_owner.sql` (tek aktif OWNER kısıtı). Yerel PostgreSQL'de doğrulandı. |
| **Frontend entegrasyonu** | Tamam | Angular tüm ekranlarda canlı `/api/v1` uçlarını kullanıyor; mock veri kaldırıldı. |
| **Dev test verisi** | Tamam | `DevDataSeeder` (`dev` profili): 9 hesap, 2 workspace, 4 proje, 14 görev (`backend/.env` + `run-dev.ps1`). |
| **Otomatik testler** | Tamam | **52 / 52** Java unit testi (9 test sınıfı) + **100 / 100** canlı Postman QA doğrulaması (`58` istek). |

**Toplam:** 69 REST ucu · 99 kaynak dosya · **52/52 unit test** · **100/100 Postman QA** · `mvnw clean test` hatasız.

---

## 3. Sıradaki Adımlar

| Adım | Kapsam | Durum |
|---|---|---|
| **1. Manuel QA** | [dev-test-accounts.md](dev-test-accounts.md) içindeki 6 senaryonun rol rol test edilmesi | Devam ediyor |
| **2. Entegrasyon testleri** | Testcontainers ile gerçek PostgreSQL üzerinde Auth/CSRF, RBAC (AD-01), Task/Review (`ST-05`, `409 VERSION_CONFLICT`) kabul testleri | Bekliyor |
| **3. Gerçek e-posta** | Log adapter'larının yerine SMTP adapter'ı (geliştirmede Mailpit) | Bekliyor |
| **4. Yayına alma** | VPS üzerinde Docker + Caddy/Nginx (Angular static + `/api` proxy, Spring Boot, PostgreSQL), yedekleme | Bekliyor |

---

## 4. Komutlar

```powershell
.\run-dev.ps1                                                                   # Tek komutla dev profilinde başlatma (.env'den JAVA_HOME/DB okur)
.\mvnw.cmd clean "-Dtest=com/mehmetatakankilic/taskmanagement/unit/*Test" test  # 52 unit testi çalıştırma (Docker gerektirmez)
```
