# Backend Test Mimarisi ve Uygulama Rehberi

Bu doküman, TaskFlow backend'inde kurulan otomatik test altyapısını, mevcut unit test kapsamını, çalıştırma komutlarını ve sonraki test fazlarını (Integration / CI / E2E) özetler.

---

## 1. Test Teknolojileri

| Araç | Kullanım Amacı | Durum |
|---|---|---|
| **JUnit 5 (Jupiter)** | Test senaryoları, `@Nested` gruplama, `@DisplayName` | Aktif |
| **Mockito** | Repository ve bağımlılıkların izole taklidi (`@ExtendWith(MockitoExtension.class)`) | Aktif |
| **AssertJ** | Okunaklı ve akıcı doğrulamalar (`assertThat`, `assertThatThrownBy`) | Aktif |
| **MockMvc + Testcontainers** | Gerçek PostgreSQL + Flyway + Spring Security filtresi üzerinde uçtan uca API testleri | Aşama 2 (Altyapı `pom.xml` ve `TestcontainersConfiguration.java` içinde hazır) |
| **JaCoCo + GitHub Actions** | Kod kapsamı (coverage) ölçümü ve her push'ta otomatik test | Aşama 3 |

---

## 2. Klasör Yapısı

```text
backend/src/test/java/com/mehmetatakankilic/taskmanagement/
├── TestcontainersConfiguration.java       # @ServiceConnection ile postgres:17-alpine container tanımı
├── TaskManagementApplicationTests.java    # Spring context yükleme duman testi (Docker gerektirir)
└── unit/                                  # Docker ve veritabanı gerektirmeyen hızlı unit testler
    ├── AuthorizationServiceTest.java      # 12 test — Scoped RBAC, AD-01, RB-01, 17 toggle, rol sınırları
    ├── InvitationServiceTest.java         # 7 test  — Kilitli e-posta, süre dolumu, dış davet politikası
    ├── ReviewServiceTest.java             # 7 test  — ST-05 self-review engeli, teslim politikaları, onay/revizyon
    └── TaskServiceTest.java               # 7 test  — expectedVersion 409 conflict, claim/start/release, teknik alanlar
```

---

## 3. Çalıştırma Komutları (JDK 21)

> **Not:** `backend/` klasöründe `JAVA_HOME`'un **JDK 21** göstermesi gerekir (aksi halde `UnsupportedClassVersionError: 65.0 vs 61.0` alınır).

```powershell
# 1. JDK 21'i aktif et (bu terminalde bir kez)
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot'
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

# 2. Tüm unit testleri çalıştır (Docker gerektirmez — ~3 saniye)
.\mvnw.cmd "-Dtest=com/mehmetatakankilic/taskmanagement/unit/*Test" test

# 3. Tek bir test sınıfını çalıştır
.\mvnw.cmd "-Dtest=AuthorizationServiceTest" test
.\mvnw.cmd "-Dtest=InvitationServiceTest" test
.\mvnw.cmd "-Dtest=ReviewServiceTest" test
.\mvnw.cmd "-Dtest=TaskServiceTest" test
```

---

## 4. Aşama 1 — Unit Test Envanteri (33 / 33 Yeşil)

Tüm testler **AAA (Arrange → Act → Assert)** yapısıyla ve sabit `Clock.fixed(...)` kullanılarak deterministik yazılmıştır.

### 4.1. `AuthorizationServiceTest` (12 Test)
- **Platform kapsamı (`RB-01`):** `PLATFORM_ADMIN` geçer; standart `USER` `403 FORBIDDEN` alır.
- **Tenant izolasyonu:** Workspace üyesi olmayan aktör bilgi sızıntısını önlemek için `404 RESOURCE_NOT_FOUND` alır; `MEMBER` proje oluşturamaz (`403`); `ADMIN` proje oluşturabilir ancak sahiplik devredemez (`403`).
- **Gizli proje izolasyonu (`AD-01`):** Workspace `OWNER` üyesi olmadığı projenin görevlerine erişmeye çalıştığında `404` alır; buna karşın açık yönetim kapsamı (`PROJECT_MEMBER_ADD`) ile üye ekleyebilir.
- **17 Proje Ayarı (Policy Toggles):** `DEVELOPER` (`create/claim/release`), `TECH_LEAD` (`review/audit`) ve `canWork` (`allowAdminWork`, `allowManagerWork`, `allowTechLeadWork`) bayraklarının varsayılan ve değiştirilmiş davranışları; `VIEWER` her zaman `false`.
- **Rol verme sınırları:** `OWNER` doğrudan verilemez; `ADMIN` yalnızca `MEMBER` verebilir; yetkili `PROJECT_MANAGER` yalnızca `DEVELOPER`/`VIEWER` verebilir.

### 4.2. `InvitationServiceTest` (7 Test)
- **Kilitli e-posta doğrulaması (`validateToken`):** Geçerli `PENDING` token `valid=true` ve davet edilen e-postayı döner; süresi dolmuş token e-posta sızdırmadan `valid=false, email=null` döner.
- **E-posta eşleşme zorunluluğu:** Farklı e-postayla giriş yapmış kullanıcı başkasının davetini kabul edemez (`403 FORBIDDEN`).
- **Süre dolumu:** Süresi geçmiş davet kabul edilmeye çalışıldığında durumu `EXPIRED` olarak güncellenir ve `400 INVALID_TOKEN` döner.
- **Dış davet politikası (`allowExternalProjectInvitations`):** Kapalıyken workspace dışındaki kullanıcıya proje daveti oluşturulamaz ve kabul edilemez (`403 FORBIDDEN`); açıkken kabul anında otomatik olarak `WorkspaceRole.MEMBER` + hedef `ProjectRole` üyeliği oluşturulur.

### 4.3. `ReviewServiceTest` (7 Test)
- **Teslim modları:** `reviewRequired=true` iken görev `IN_REVIEW` + `PENDING_REVIEW` olur; `reviewRequired=false` iken `DONE` + `AUTO_COMPLETED` olarak otomatik tamamlanır.
- **Teslim alan doğrulaması:** Proje politikası not, branch ve MR URL istiyorsa eksikler `422 SUBMISSION_FIELDS_REQUIRED` ve 3 alan hatasıyla reddedilir.
- **Self-Review Engeli (`ST-05`):** İnceleyen kişi kendi teslimini onaylayamaz (`403 FORBIDDEN`).
- **Onay & Revizyon:** Onay görevi `DONE` yapar ve `completedAt` set eder; revizyon isteğinde boş geri bildirim `422 VALIDATION_FAILED` döner, dolu geri bildirim görevi `IN_PROGRESS` durumuna geri alır.

### 4.4. `TaskServiceTest` (7 Test)
- **Optimistic Locking:** Yanlış `expectedVersion` ile yapılan işlem `409 VERSION_CONFLICT` fırlatır.
- **Claim / Start / Release:** Boş `TODO` görev üstlenildiğinde `IN_PROGRESS` olur ve `startedAt` set edilir; atanmış görevde `claim` `409 TASK_ALREADY_CLAIMED` döner; başkasına atanmış görevde `start` `403 FORBIDDEN` döner; `release` görevi `TODO` yapar ve atamayı temizler.
- **Teknik alan güvenliği:** `GENERAL` görevde branch/MR güncellemesi `409 INVALID_STATE`, `javascript:` şemalı MR URL'si `422 VALIDATION_FAILED` döner.

---

## 5. Sonraki Test Fazları (Yol Haritası)

| Faz | Kapsam | Durum |
|---|---|---|
| **Aşama 1 — Unit Testler** | `AuthorizationService`, `InvitationService`, `ReviewService`, `TaskService` (33 test) | **Tamamlandı** |
| **Aşama 2 — Integration Testler** | `MockMvc` + `Testcontainers` (`postgres:17-alpine`) + Flyway `V1` ile Cookie Session, CSRF `403/200`, `AD-01` ve uçtan uca görev/inceleme akışı | Sıradaki |
| **Aşama 3 — Coverage & CI** | `JaCoCo` raporu + `.github/workflows/ci.yml` (her push'ta otomatik backend test + Angular build) | Planlandı |
| **Aşama 4 — E2E** | Playwright ile kritik 3 kullanıcı akışı (Login → Proje/Görev → Review) | Deploy öncesi |
