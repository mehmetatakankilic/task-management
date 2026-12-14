# Backend Geliştirme Dokümantasyonu ve İlerleme Durumu

**Proje:** TaskFlow — Multi-Tenant Project & Task Management Platform  
**Teknoloji:** Java 21 LTS, Spring Boot 4.2.0, Spring MVC, Spring Data JPA, Spring Security, PostgreSQL 17, Flyway, Testcontainers  
**Güncelleme:** 14 Aralık 2026  

Bu doküman, `backend/` altında tamamlanan tüm Clean Architecture katmanlarını, endpoint kataloğunu ve sıradaki altyapı/veritabanı adımlarını özetler. Ana mimari ve API sözleşmeleri için kök dizindeki [`docs/`](../../docs/README.md) klasörüne, yerel geliştirme test hesapları ve adım adım QA senaryoları için [`dev-test-accounts.md`](./dev-test-accounts.md) dosyasına bakınız.

---

## 1. Mimari ve Paket Yapısı

Backend, **Clean Architecture** kurallarına uygun katman bazlı paket yapısıyla geliştirilmiştir (`api → application → domain ← infrastructure`):

```text
backend/src/main/java/com/mehmetatakankilic/taskmanagement/
├── TaskManagementApplication.java
├── api/                         # REST Controller'lar ve HTTP DTO'ları (tüm /api/v1 uçları)
│   ├── audit/                   # AuditController
│   ├── auth/                    # AuthController, ProfileController, AuthDtos
│   ├── invitation/              # InvitationController, InvitationDtos
│   ├── platform/                # PlatformController
│   ├── project/                 # ProjectController, ProjectDtos
│   ├── review/                  # ReviewController, ReviewDtos
│   ├── task/                    # ProjectTaskController, MyTasksController, TaskDtos
│   └── workspace/               # WorkspaceController, WorkspaceDtos
├── application/                 # Use case servisleri, transaction sınırları, RBAC ve portlar
│   ├── audit/                   # AuditService, AuditQueryService
│   ├── auth/                    # AuthService, AuthenticatedUser, AuthMailPort
│   ├── authorization/           # AuthorizationService, Permission, WorkspaceAccess, ProjectAccess
│   ├── invitation/              # InvitationService, InvitationMailPort
│   ├── platform/                # PlatformService
│   ├── project/                 # ProjectService
│   ├── review/                  # ReviewService
│   ├── task/                    # TaskService
│   └── workspace/               # WorkspaceService
├── domain/                      # Saf Java iş modelleri ve enum'lar (Spring/JPA bağımsız)
│   ├── audit/                   # AuditScope
│   ├── identity/                # UserStatus, PlatformRole, AuthTokenPurpose
│   ├── invitation/              # InvitationScope, InvitationStatus, InvitationDeliveryStatus
│   ├── project/                 # ProjectRole, ProjectMemberStatus
│   ├── task/                    # TaskType, TaskPriority, TaskStatus, SubmissionStatus, ReviewDecision
│   └── workspace/               # WorkspaceRole, WorkspaceMemberStatus
├── infrastructure/              # PostgreSQL/JPA persistence ve Spring Security adapter'ları
│   ├── persistence/             # 15 tablo için @Entity sınıfları ve JpaRepository interface'leri
│   └── security/                # SecurityConfig, SessionAuthenticationFilter, TokenHashingService, vb.
└── shared/                      # Ortak teknik altyapı (RFC 9457, PageResponse, RequestIdFilter, Clock)
```

---

## 2. Tamamlanan Fazlar

| Faz / Bileşen | Durum | Özet |
|---|---|---|
| **Domain & Persistence** | Tamamlandı | **16 saf Java enum**, **15 `@Entity`**, **15 `JpaRepository`** (ER diyagramının %100'ü). |
| **Shared Altyapı** | Tamamlandı | RFC 9457 `application/problem+json` (`GlobalExceptionHandler`, `ErrorCode`, `ApiException`), `RequestIdFilter`, `PageResponse<T>`, UTC `ClockConfig`. |
| **`P02` — Security & Auth** | Kodlandı | Opaque `HttpOnly; SameSite=Lax` cookie oturumu, `BCrypt(12)`, SHA-256 token hash, `X-XSRF-TOKEN` CSRF, `AuthController` (9 uç) ve `ProfileController` (2 uç). |
| **`P03` — RBAC + Workspace & Project** | Kodlandı | `AuthorizationService` (AD-01 izolasyonu, rol verme sınırları, 17 toggle politika değerlendirmesi), `WorkspaceController` (10 uç), `ProjectController` (14 uç). |
| **`P04` — Invitations** | Kodlandı | Workspace & Project davetleri, `validate` (gizlilik korumalı), `accept` (atomik, e-posta ve dış davet politikası kontrollü), `revoke`, `resend` (`InvitationController`, 10 uç). |
| **`P05` — Task Lifecycle** | Kodlandı | Görev oluşturma, atama, `claim`, `start`, `release`, teknik bilgi (`SOFTWARE`), ilerleme notları, `my-tasks` ve `expectedVersion` optimistic locking (`ProjectTaskController` + `MyTasksController`, 12 uç). |
| **`P06` — Submissions & Reviews** | Kodlandı | Teslim snapshot (`reviewRequired` / `AUTO_COMPLETED`), inceleme kuyruğu, `approve`, `request-revision` ve self-review engeli `ST-05` (`ReviewController`, 5 uç). |
| **`P07` — Audit & Platform** | Kodlandı | Scope bazlı audit listeleme (`AuditController`, 3 uç) ve `PLATFORM_ADMIN` hesap askıya alma / geri yükleme (`PlatformController`, 4 uç). |
| **Derleme Doğrulaması** | Geçti | JDK 21 ile `.\mvnw.cmd clean test-compile` → **98 kaynak dosya, 0 hata, 0 uyarı (`BUILD SUCCESS`)**. |

---

## 3. Sıradaki Adımlar (Altyapı, Veritabanı ve Doğrulama)

| Adım | Kapsam | Durum |
|---|---|---|
| **1. Docker & PostgreSQL 17** | `infra/compose.yml` (`postgres:17-alpine`, sadece `127.0.0.1:5432`) ve `infra/.env.example` | Sıradaki adım |
| **2. Flyway Şeması** | `backend/src/main/resources/db/migration/V1__initial_schema.sql` (15 tablo, FK, CHECK, partial unique index'ler) | Bekliyor |
| **3. Testcontainers Entegrasyon Testleri** | Gerçek PostgreSQL 17 üzerinde Flyway migration, `ddl-auto: validate`, Auth/CSRF, RBAC (AD-01), Task/Review (`ST-05`, `expectedVersion` 409) kabul testleri | Bekliyor |
| **4. Angular Frontend Entegrasyonu** | Frontend mock servislerinin `/api/v1` proxy üzerinden gerçek Spring Boot API'ye bağlanması | Bekliyor |

---

## 4. Yerel Derleme Komutu

```powershell
# backend/ dizininde JDK 21 ile derleme doğrulaması:
.\mvnw.cmd clean test-compile
```
