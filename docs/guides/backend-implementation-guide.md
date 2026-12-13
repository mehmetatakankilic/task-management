# 16 — Backend Implementation Guide | Backend Geliştirme Rehberi

**Proje:** Task Management Platform  
**Tarih:** 13 Aralık 2026  
**Sürüm:** 1.0 — Uygulama planı, tamamlanmış backend raporu değildir.  
**Önerilen konum:** `docs/guides/backend-implementation-guide.md`

Bu belge, 01–15 analiz ve tasarım dokümanlarından sonra doğrudan kodlama aşamasında kullanılacaktır. Amacımız Angular ile hazırlanan görev yönetimi platformunun mock verilerini adım adım gerçek Spring Boot API'leriyle değiştirmektir. Yeni bir ürün tasarlamıyoruz; mevcut ER modeli, iş kuralları ve OpenAPI sözleşmesini uyguluyoruz.

---

## 1. Şu anda neredeyiz?

| Konu | Durum |
|---|---|
| Analiz ve tasarım (docs/01–15) | Hazır |
| Angular 20.3, mock servisler ve API hazırlığı | Kullanıcı tarafından tamamlandığı bildirildi |
| Java 21 LTS (Temurin 21.0.13.1) | Terminal çıktısıyla doğrulandı |
| Maven Wrapper (3.10.3) | Terminal çıktısıyla doğrulandı |
| Spring Boot 4.2.0 / Maven / JAR | Initializr projesi oluşturuldu |
| İlk Java derlemesi | `BUILD SUCCESS`, release 21 doğrulandı |
| Artifact ve sınıf isimlendirmesi | Düzeltilmiş POM hazırlandı; dosya ve sınıfların son hali yeniden doğrulanacak |
| Monorepo | Ana dizinde mevcut Git geçmişi, frontend ve backend gözlemlendi; son klasör düzenlemesi doğrulanacak |
| PostgreSQL, Flyway, backend çalıştırma | Henüz doğrulanmadı |
| Gerçek API, yetkilendirme ve entegrasyon testleri | Geliştirilecek |

**Aktif aşama: P01 — Geliştirme altyapısı.** Önce P00'dan kalan repo/kontrat kontrollerini kapatacağız. Java kodunun derlenmesi veritabanının çalıştığı veya API'nin hazır olduğu anlamına gelmez.

## 2. Değişmeyecek referanslar

| Referans | Kullanım |
|---|---|
| [03 — Functional Requirements](../analysis/functional-requirements.md) | Fonksiyonel kapsam |
| [04 — Non-functional Requirements](../analysis/non-functional-requirements.md) | Güvenlik, erişilebilirlik, performans ve işletim |
| [08 — State Machine](../architecture/state-machine-diagrams.md) | Geçerli görev, teslim ve diğer durum geçişleri |
| [09 — RBAC Matrix](../architecture/rbac-permission-matrix.md) | İzin, rol verme, tenant/proje sınırları |
| [10 — ER Diagram](../architecture/er-diagram.md), [SQL taslağı](../architecture/er-diagram/schema-draft.sql) | 15 tablonun şeması ve kısıtları |
| [11 — Class Diagram](../architecture/class-diagram.md) | Domain modeli |
| [12 — Sequence Diagrams](../architecture/sequence-diagrams.md) | Kullanım senaryosu akışları |
| [13 — Architecture](../architecture/system-architecture.md) | Modular Monolith, oturum, transaction ve dağıtım kararları |
| [14 — API Design](../architecture/api-design.md), [OpenAPI YAML](../architecture/api-design/openapi.yaml) | 69 operasyon, 71 şema; DTO ve HTTP kontratı |
| [14 — Acceptance Tests](../architecture/api-design/acceptance-tests.md) | API-T01–T32 kabul senaryoları |
| [15 — Development Roadmap](development-roadmap.md) | P00–P09 ve DEV-001–033 iş sırası |

OpenAPI, SQL ve iş kuralları arasında çelişki bulunursa sessizce yeni bir kural uydurulmaz. Önce değişiklik kararı belgelenir; gerekiyorsa kontrat, frontend ve migration birlikte revize edilir. Bu rehber 15. dokümanı değiştirmez; backend uygulamasına yönelik ayrıntılı çalışma sırasıdır.

## 3. Kesin mimari kararımız

- **Modular Monolith:** Tek Spring Boot uygulaması, tek Maven projesi, tek PostgreSQL şeması ve tek backend deployment. İş alanları ayrı paketler.
- **Clean Architecture:** Her iş modülü kendi domain, application, infrastructure ve API sorumluluklarını ayırır.
- **Spring MVC:** HTTP ve REST katmanı; Angular ayrı frontend uygulaması.
- **Spring Data JPA / Hibernate:** PostgreSQL'e erişen persistence adapter'ları.
- **Flyway:** Veritabanı şemasının otoritesi. Hibernate şema üretmez; doğrular.
- **Spring Security:** Kimlik doğrulama, oturum, CSRF ve erişim altyapısı. İş alanına ait izin kontrolleri de application servislerinde yapılır.
- **Testcontainers:** Gerçek PostgreSQL ile otomatik entegrasyon testi.

MVC ve Clean Architecture rakip seçimler değildir. .NET'te tanıdığımız dört katmana karşılık gelen yapı Java'da paketlerle kurulacaktır; ayrıca her iş alanı ayrı bir modül olarak sınırlandırılacaktır. Klasör yapısı tek başına mimari güvence değildir; bağımlılık kuralları ve testler gerekir.

### 3.1 Monorepo dizin yapısı

```text
task-management/
├── .git/                         # mevcut Git geçmişi burada
├── .github/workflows/            # CI (ileride)
├── docs/                         # 01–16
├── frontend/
│   ├── src/
│   ├── angular.json
│   ├── package.json
│   ├── package-lock.json
│   └── proxy.conf.json
├── backend/
│   ├── .mvn/
│   ├── src/main/java/
│   ├── src/main/resources/
│   │   ├── application.yml
│   │   ├── application-dev.yml
│   │   └── db/migration/
│   ├── src/test/java/
│   ├── src/test/resources/       # gerekirse test konfigürasyonu
│   ├── pom.xml
│   ├── mvnw
│   └── mvnw.cmd
├── infra/
│   ├── compose.yml
│   ├── .env.example
│   └── nginx/                   # deployment aşamasında
├── .gitignore
└── README.md
```

`backend/pom.xml` doğrudan bu konumda olmalı; `backend/tast-management/pom.xml` gibi gereksiz iç içe yapı kalmamalı. Docs ana dizine taşınmalı. Tek `.git` ana dizinde kalmalı. Mevcut frontend commit geçmişini silme, yeni repo başlatma veya force push yapma. Java/IDE'ye özel yerel JDK yollarını, `.env`, parola, token, `target/`, `node_modules/`, `dist/` ve `.angular/` cache dosyalarını commit etme. Alt dizinlerdeki mevcut ignore kuralları korunur; Git tarafından daha önce izlenen dosyalar ayrıca kontrol edilir.

### 3.2 Backend paketleri

> **Uygulama Notu (Paketleme Tercihi):** Kök paket yapısında okunabilirlik ve Clean Architecture katman ayrımını net tutmak için **katman bazlı üst paketler** (`api/`, `application/`, `domain/`, `infrastructure/`, `shared/`) kullanılmaktadır; iş alanları (`identity`, `authorization`, `workspace`, `project`, `invitation`, `task`, `review`, `audit`, `platform`) bu katmanların içinde alt paketler olarak açılır. Bölüm 3.3'teki bağımlılık yönü (`api -> application -> domain <- infrastructure`) ve modül veri sahipliği kuralları aynen geçerlidir.

```text
com.mehmetatakankilic.taskmanagement/
├── TaskManagementApplication.java
├── api/                    # REST controller'lar ve HTTP request/response DTO'ları (özellik bazlı alt paketler)
├── application/            # Use case servisleri, transaction, yetki kontrolleri ve portlar
├── domain/                 # Saf Java iş modelleri, durum geçiş kuralları ve domain hataları
├── infrastructure/         # PostgreSQL/JPA persistence adapter'ları, Spring Security ve harici entegrasyonlar
└── shared/                 # RFC 9457 error, PageResponse, UTC Clock, request correlation
```

Review, Task modülünün veri sahipliğini devralmaz. Platform diğer modüllerin açık portlarını çağırır. Shared, tüm iş kurallarının toplandığı genel bir yardımcı klasöre dönüşmemeli.

Örnek hedef paketleme (Task geliştirildiğinde):

```text
task/
├── domain/
│   ├── model/               # Task, TaskStatus, TaskType, TaskPriority
│   └── exception/           # iş kuralı ihlalleri, gerektiğinde
├── application/
│   ├── service/             # TaskService, SubmissionService
│   ├── command/             # framework bağımsız use case girdileri
│   ├── query/               # use case okuma girdileri/çıktıları
│   └── port/                # TaskRepository ve çapraz modül portları
├── infrastructure/
│   └── persistence/         # JpaEntity, Spring Data repository, adapter, mapper
└── api/
    ├── controller/
    └── dto/
```

Bunlar hedef paketlerdir, mevcut dosyalar değildir. Boş klasör ve göstermelik interface üretmek yerine her paketi gerçek ihtiyacı oluşunca ekle.

### 3.3 Bağımlılık yönü

```mermaid
flowchart TD
    UI[Angular] --> API[API: Controller ve DTO]
    API --> APP[Application: use case ve transaction]
    APP --> D[Domain: iş kuralları]
    APP --> PORT[Repository ve harici sistem portları]
    INF[Infrastructure adapter] --> PORT
    INF --> DB[(PostgreSQL)]
```

| Katman | Yazacağımız kod | Kural |
|---|---|---|
| API | Controller, request/response DTO, validation | Repository'yi doğrudan çağırmaz |
| Application | Use case, izin ve transaction orkestrasyonu | Spring MVC DTO'larına bağımlı olmaz; port kullanır |
| Domain | İş kuralları, durum geçişleri, value object | HTTP, Spring MVC, JPA ve mail adapter'larından bağımsız |
| Infrastructure | JPA entity, sorgu, repository adapter, e-posta | İç katmanlardaki portları uygular |

Akış: Angular isteği → Controller → Application → Domain/Repository portu → PostgreSQL adapter → response DTO. Adapter'ın Spring Data repository'si private kalır; başka modülden doğrudan erişilmez. Bir use case'in kritikleri tek transaction içinde tamamlanır. Spring bean ve transaction yapılandırması application/infrastructure sınırında yönetilir; domain sade Java kalır.

## 4. Teknoloji ve dependency stratejisi

Başlangıç POM'u kullanıcı tarafından oluşturulmuştur: Boot 4.2.0, Java 21, Web MVC, Validation, Data JPA, PostgreSQL, Flyway + PostgreSQL modülü, Security, Actuator, DevTools ve ilgili test starter'ları/Testcontainers. Maven dependency yönetimini kullan; gereksiz manuel transitive dependency sürümleri ekleme.

| Ne zaman? | Eklenebilecek araç | Gerekçe |
|---|---|---|
| P01 | OpenAPI/Swagger UI (Boot 4 uyumluluğu doğrulanmış Springdoc sürümü), sözleşme doğrulama | API kontratı ve dev/test dokümantasyonu |
| P02/P04 | Spring Mail | Doğrulama, reset ve davet e-postası; MailGateway portu |
| P01 veya modüller geliştikçe | ArchUnit ya da uygun mimari test aracı | Bağımlılık sınırlarını otomatik kontrol |
| İhtiyaç halinde | MapStruct | Tekrarlayan DTO/domain/entity dönüşümleri |

JWT, ikinci bir Spring Session/JSESSIONID auth kaynağı, Redis, Kafka, RabbitMQ, microservices, Spring Cloud, Kubernetes, WebFlux ve H2 bu MVP'nin başlangıç gereksinimi değildir. Opaque session için mevcut `user_sessions` tablosunu kullanacağız. Lombok zorunlu değil.

## 5. Geliştirme yöntemi: dikey dilimler

Her modülde aşağıdaki sırayı izleyelim:

1. İlgili FR, use case, RBAC, state machine ve OpenAPI operasyonunu oku.
2. DB tablosu, constraint ve migration'ı kontrol et.
3. Domain kuralını ve unit testini yaz.
4. Application use case, portlar, actor/scope ve transaction sınırını yaz.
5. Infrastructure adapter ve PostgreSQL sorgusunu yaz.
6. Controller, istek doğrulama ve response DTO'yu yaz.
7. Pozitif/negatif API testleri, gerektiğinde concurrency ve rollback testleri.
8. Angular'daki yalnız ilgili mock servisini gerçek API'ye bağla.
9. Gerçek tarayıcı akışını doğrula, Git diff'i incele ve küçük bir commit oluştur.

Tüm entity'leri oluşturup sonra tüm repository'leri ve controller'ları yazmak yerine bir özelliği uçtan uca bitir. Böylece öğrenirken gerçek bir iş akışını çalışır görürüz.

## 6. Aşama aşama yol haritası

| Faz | Backend odağı | Bir sonraki faza geçiş koşulu |
|---|---|---|
| P00 | Monorepo/kontrat/env kontrolü | Başlangıç build ve tasarım kararları kayıtlı |
| P01 | DB, Flyway, ortak altyapı, audit yazımı | Boş DB migration, health ve integration test |
| P02 | Authentication, opaque session, CSRF, profil | Gerçek login/logout, tekrar kullanım ve CSRF testleri |
| P03 | Workspace, Project, RBAC, settings | İki tenant ve kapsam izolasyonu |
| P04 | Davet ve ekip | Tekil kabul, doğru rol, e-posta hata senaryosu |
| P05 | Task, Kanban, atama, branch, not | Eşzamanlı claim tek kazanan; Angular pano çalışıyor |
| P06 | Submission ve Review | Teslim, revizyon, yeniden teslim, onay; self-review ret |
| P07 | Üyelik yaşam döngüsü, audit okuma, platform | Üyelik kaldırma/askı ve geçersiz erişim testi |
| P08 | Sistem doğrulama, güvenlik, performans | API-T01–32 ve gerekli E2E/operasyon testleri |
| P09 | Docker, CI/CD, staging ve pilot | HTTPS, yedek/restore, onaylı yayın |

### P00 — Mevcut projeyi koru (DEV-001–002)

- [ ] Repo kökü, branch, remote ve Git status kontrolü.
- [ ] Docs/01–15, SQL şeması ve OpenAPI gerçek monorepo içinde erişilebilir.
- [ ] Frontend'in yeni konumunda build ve proxy kontrolü.
- [ ] JDK, Maven, POM ve isimlendirmesi kontrol edilir.
- [ ] 13/15'teki açık iş kararları ilgili fazdan önce onaylanır.

### P01 — Geliştirme altyapısı (DEV-003–006) — Öncelik

**A. Repo ve ortam**

- [ ] Backend iç içe klasörünü düzelt, Java sınıf isimlerini ve artifactId'yi `task-management` ile uyumlu kıl.
- [ ] Properties → YAML geçişi (mevcut ayarları koru), dev/test/prod ortamı stratejisi.
- [ ] PostgreSQL için `infra/compose.yml`; local bağlantı yalnız localhost, kalıcı volume, healthcheck. PostgreSQL ana sürümü seçilip migration/Testcontainers ile doğrulanır ve aynı sürüm kullanılır.
- [ ] `.env.example` içinde örnek/boş değerler; gerçek DB secret'ları yalnız yerel/deployment ortamında. PostgreSQL şifresi Java kaynak koduna gömülmez.
- [ ] `application.yml` içinde `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` gibi ortam değişkenlerine referans.
- [ ] `spring.jpa.hibernate.ddl-auto=validate`, Flyway migration aktif; uygulama dışındaki production migration işlemi daha sonra ayrılır. `spring.jpa.open-in-view=false` ile DTO ve sorgu sınırları açık tutulur.
- [ ] Actuator health; hassas yönetim/diagnostic endpoint'lerini herkese açma.

**B. Migration**

- [ ] `docs/architecture/er-diagram/schema-draft.sql` incele; tablo ve constraint'leri rastgele değiştirme.
- [ ] Gerçek PostgreSQL'de temiz şema testi; geçerli hale gelen taslağı `backend/src/main/resources/db/migration/V1__initial_schema.sql` olarak sabitle.
- [ ] 15 iş tablosunun, FK/CHECK/unique/partial index ve gerekli scope kısıtlarının oluştuğunu doğrula. Flyway'in kendi history tablosu bu 15'e dahil değildir.
- [ ] İkinci startup migration tekrar çalıştırmamalı; paylaşılmış V1'i sonradan değiştirme, yeni migration kullan.
- [ ] Sentetik seed verisi yalnız dev/test; gerçek kullanıcı ve parola yok.

**C. API/test temeli**

- [ ] RFC 9457 Problem Details, GlobalExceptionHandler, requestId, validation ve hata kodları. Security filter kaynaklı 401/403 yanıtları da aynı sözleşmeyi kullanmalı.
- [ ] PageResponse, Clock, ActorContext ve scope tipleri, yalnız gerçekten ihtiyaç duyulduğu kadar.
- [ ] Testcontainers PostgreSQL setup ve migration smoke test. Generated test sınıflarındaki image/bağlantı sürümünü seçilen PostgreSQL ile uyumlu hale getir.
- [ ] OpenAPI doğrulama ve CI başlangıç testi.
- [ ] AuditService / ActivityLog append altyapısını kur. Kritik değişiklik ve audit aynı transaction'da; audit hatası testinde işlem rollback. Audit UI P07'de.

**Kabul:** Temiz PostgreSQL ile migration, ikinci başlangıç, health ve otomatik testler başarılı. Bu kapı kapanmadan Auth modülüne geçmeyiz.

### P02 — Identity, Authentication ve Session (DEV-007–010)

**Kod sırası**

1. User domain modeli, hesap durumu, repository portu ve PostgreSQL adapter.
2. AuthToken modeli; kayıt, e-posta doğrulama ve resend; MailGateway ile dev/test gönderimi.
3. CSRF bootstrap, login, session saklama ve cookie üretme; Spring Security filter.
4. Logout, session iptali, password reset ve profil.
5. Sözleşmeye uygun API DTO'ları ve güvenlik testleri; Angular AuthService bağlantısı.

**İlk API'ler** (her yolun ön eki `/api/v1`):

| Method | Yol | Beklenen başarı |
|---|---|---|
| GET | /auth/csrf | 200 CsrfToken |
| POST | /auth/register | 202 Message |
| POST | /auth/verify-email | 204 |
| POST | /auth/verification/resend | 202 |
| POST | /auth/login | 200 SessionView + cookie |
| GET | /auth/session | 200 SessionView |
| POST | /auth/logout | 204 |
| POST | /auth/password-reset/request | 202 |
| POST | /auth/password-reset/confirm | 204 |
| GET / PATCH | /me | 200 UserProfile |

**Korunan tasarım:** 13 ADR-05 ve 14 API Design'a göre 12 saat mutlak TTL, kriptografik rastgele opaque token, DB'de yalnız hash; production `__Host-session` cookie HttpOnly/Secure/SameSite=Lax/Path=/, Domain yok. JWT, localStorage token ve ikinci auth session mekanizması yok. PasswordEncoder ile onaylı hash yaklaşımı uygulanır. Oturum ve güncel hesap durumu her korumalı istekte doğrulanır. Anonim CSRF bootstrap (öneri 15 dk) ve oturumla bağlı token; login/logout sonrasında yeniden bootstrap. Anonim public mutasyonlar da CSRF kontrolünden geçer. HTTP dev ile production HTTPS cookie ayarları ayrı ve testli tutulur.

**Testler:** API-T01–04, T32 ilgili senaryolar; doğrulamasız hesap, yanlış giriş, süresi dolan/iptal session, eksik CSRF, replay, hesap keşfi, password reset sonrası eski oturum ret. Sonra Angular login/register/session/guard/interceptor gerçek API.

### P03 — Workspace, Project ve Authorization (DEV-011–015)

1. Workspace ve ayarları; oluşturan OWNER üyeliğiyle atomik create.
2. PermissionService, aktif workspace/project üyelikleri, rol verme ve scoped query kontrolleri.
3. Project ve settings; workspace ile ilişkili code tekilliği, ilk PROJECT_ADMIN ve personal profile.
4. Proje ayarları: workflow ve permission PATCH ayrı; mevcut 17 toggle'dan fazlasını kendiliğinden ekleme.
5. Workspace/project member list, eligible ve assignable minimal DTO'lar; proje üyesi ekleme ve rol değiştirme.

**İş kuralı:** Platform admin global operasyon içindir. Workspace OWNER/ADMIN olmak tek başına proje içeriği erişimi sağlamaz (AD-01). Proje teknik lideri sadece ilgili izin ayarları ve rol verme sınırı içinde üye ekler/davet eder; başka tenant'a geçemez. Bir kullanıcının farklı projelerde farklı rolleri olabilir.

**Testler:** API-T05–07, T09–11, T24–25 ilgili aşamalar; iki workspace ve farklı proje üyelikleri; yetkisiz detay 404/403 ayrımı, rol yükseltme yasağı. Angular workspace/project seçimi, üye yönetimi ve settings gerçek API.

### P04 — Invitation (DEV-016–018)

- Workspace/project daveti oluşturma, listeleme, revoke ve resend.
- E-posta eşleşmesi, token hash, aktif hesap ve gönderenin güncel yetkisi.
- Davet kabulünde üyelik + tüketim atomik; paralel iki kabul tek sonuç; mevcut aktif üyeliğin rolü yükseltilmez.
- Kontrattaki genel validate yanıtı, teslim/deliveryStatus ve güvenli yeniden gönderim. Mail gönderimi commit sonrasında.
- Dış davet varsayılan kapalı; izin açılırsa 09/AD kurallarına göre.

**Testler:** API-T10, T12–15, T32; yanlış e-posta, süresi dolan, tekrar kullanılan, yetkisi iptal edilen davet, mail hatası. Angular davet ekranı ve login/verify geri dönüş akışı.

### P05 — Task ve Kanban (DEV-019–022)

1. Task model, taskNumber/taskKey, TODO create, scoped read/list/pagination ve allowedActions.
2. Atama, claim, start ve release.
3. Metadata ve teknik bilgi (sourceBranch, targetBranch, mergeRequestUrl); immutable ilerleme notları.
4. My Tasks ve Angular Kanban entegrasyonu.

| Komut | Kural |
|---|---|
| create | TODO, başlangıçta boş sorumlu |
| assign | TODO iken uygun aktif üyeye; status değişmez |
| claim | Boş TODO → kendi IN_PROGRESS; eşzamanlı koşullu update |
| start | Kendi atanmış TODO → IN_PROGRESS |
| release | IN_PROGRESS → TODO, sorumlu temizlenir; izin ve sahiplik kontrolü |
| technical-info | İzinli SOFTWARE ve durum/sahiplik; URL yalnız manuel kayıt |
| progress-note | İzinli IN_PROGRESS; append-only, version artışı |

Mevcut görevi mutasyona uğratan komutlarda `expectedVersion` sözleşmesini uygula. Eski version için 409 VERSION_CONFLICT; frontend son durumu GET ile yeniler. Generic status PATCH ve doğrudan drag-drop ile keyfi durum değişikliği yok. Bir görevi iki geliştirici aynı anda üstlenirse yalnız biri kazanmalı. Her kritik işlem audit ile atomik.

**Testler:** API-T16–20, T29, T31; yetkisiz proje, görev sahibi olmayan kişi, yanlış state, stale version, paralel claim. Angular 4 kolonlu pano ve Task Detail gerçek API; her kolon scoped ve paginated.

### P06 — Submission/Review (DEV-023–025)

- Teslim notu ve teknik alan snapshot'ı, attempt geçmişi.
- Ekip profili: IN_PROGRESS → IN_REVIEW → DONE veya revizyonla IN_PROGRESS.
- İzinli kişisel profil, reviewRequired=false: sözleşmeye göre otomatik tamamlanma (AUTO_COMPLETED).
- Onay ve revizyon sadece güncel teslim için, ayrı komut endpoint'leri; revizyon nedeni zorunlu.
- Self-review yasağı (ST-05) değiştirilemez. Bekleyen inceleme bir ayar değişikliğiyle otomatik kapanmaz.
- Task, submission, review ve audit tek transaction; paralel review kararı tek kazanan.

**Testler:** API-T21–24; eksik zorunlu branch/not, snapshot değişmezliği, kendi teslimini onaylama reddi, iki paralel karar, revizyon sonrası yeni attempt. Angular teslim formu, inceleme kuyruğu ve geçmişi gerçek API.

### P07 — Lifecycle, Audit ve Platform (DEV-026–028)

- Üye çıkarma/ayrılma ve sahiplik devri; son OWNER/PROJECT_ADMIN korunur.
- Normal çıkarma öncesi açık görev çözümü, acil güvenlik iptalinde erişim anında kapanır.
- **Açık karar:** AD-05'te acil iptal sonrası açık görev recovery komutu/API ayrıntısı henüz netleşmedi. Bu fazdan önce ayrıca tasarım ve OpenAPI kararı gerekir. Yetkiyi geri açarak çözüm üretme.
- Platform overview/accounts, suspend/restore ve güvenli operator bootstrap. Hesap askısı oturumları iptal eder; restore eski oturumları canlandırmaz.
- Audit okuma endpoint'leri workspace, project, platform kapsamlarında ayrı. Workspace audit, yetkisiz proje audit içeriğini döndürmez.

**Testler:** API-T04, T08, T26–29, T31; son sahip, scope revoke, askı, rollback ve audit izolasyonu. Angular yönetim ekranlarına gerçek API.

### P08 — Test, güvenlik ve kalite (DEV-029–031)

- [ ] 69 OpenAPI operasyonu ve API-T01–32 sözleşme/kabul testleri.
- [ ] Domain/unit: state machine, policy, role grant.
- [ ] Application: izin, hata, transaction ve rollback testleri.
- [ ] PostgreSQL/Testcontainers: FK/unique/check, race, migration.
- [ ] API/security: 401/403/404, CSRF, eski session, tenant izolasyonu, 409 ve 422.
- [ ] Mimari test: domain framework bağımsız; modüller private repository'ye erişmiyor.
- [ ] Playwright E2E: gerçek tarayıcıyla iki kullanıcı/iki tenant; davet, claim, teslim, review.
- [ ] Performans ve operasyon: 04/15'teki öneri NFR hedeflerini sentetik veriyle ölç; logda secret yok, yedek/restore denemesi.

Bu faz toplu doğrulamadır. İlk testler P01'den itibaren her dilimde yazılır; güvenlik testlerini sona ertelemiyoruz.

### P09 — Docker, CI/CD ve pilot (DEV-032–033)

- Angular build/Nginx, Spring Boot JAR container ve PostgreSQL özel ağ.
- Same-origin HTTPS: public edge /api yollarını backend'e iletir; DB/API container portlarını production'da internete publish etme.
- GitHub Actions: frontend build/test, backend Maven verify, migration/contract test; onaylı değişiklikten sürüm etiketli image.
- Staging'de migration ve smoke, sonra onaylı pilot. Production şeması değişiminden önce restore planı.
- Retention/veri politikası (AD-09), yedekleme, log/health ve geri dönüş planı; gerçek kullanıcı verisi için uygun onay.

## 7. Backend–Angular kontrat kontrol listesi

- Base URL `/api/v1`; Angular proxy local backend 8080'e yönlendirir. Same-origin yaklaşımı korunur; genel CORS açılmaz.
- AuthService gerçek session endpoint'i kullanır, token localStorage'da tutulmaz.
- `GET /api/v1/auth/csrf` → `{ "token": "...", "headerName": "X-XSRF-TOKEN" }`. POST/PUT/PATCH/DELETE için uygulanır.
- Hata: `application/problem+json` (type, title, status, detail, code, requestId, sözleşmedeki validation errors). Security filtrelerinin hatası da uyumlu.
- Sayfalama: `items, page, size, totalElements, totalPages`; page 0-tabanlı, size varsayılan 25, maksimum 100. Sayım da aynı scope filtresinden.
- Tekil DTO doğrudan response; keyfi `data/success` wrapper yok. 204 yanıt body içermez.
- UUID, JSON camelCase, DB snake_case, UTC ISO 8601. PATCH whitelist, null ve omitted ayrımını YAML'a göre uygula.
- Görev durumları sadece iş komutlarıyla; `expectedVersion`, stale 409.
- Angular guard, role/toggle görünümü veya allowedActions tek başına güvenlik değildir.
- Mock servis yalnız ilgili API doğrulanınca değiştirilir. Demo/disconnected mod varsa dev/test ile sınırla.

### İlgili frontend dosyaları

İlk P01/P02 çalışmasında repository içinden şu dosyaları bul ve incele: `frontend/package.json`, `frontend/angular.json`, `frontend/proxy.conf.json`, AuthService, HTTP client/interceptor, auth DTO/model, route/guard. Gerçek yolları mevcut dosya ağacından doğrula; varsayılan eski yol üzerinden yeni dosya yaratma. Sonraki fazlarda sadece ilgili workspace/project/invitation/task/review service ve modelleri aç.

## 8. İlk çalışma oturumu — Windows PowerShell

Ana repository kökünde:

```powershell
Set-Location "<REPO_ROOT>"
Get-ChildItem -Force
git rev-parse --show-toplevel
git status --short
git branch --show-current
Test-Path .\backend\pom.xml
Test-Path .\frontend\package.json
Test-Path .\docs\architecture\er-diagram\schema-draft.sql
Test-Path .\docs\architecture\api-design\openapi.yaml
```

Eksik path varsa önce klasör düzenini kontrol et. Nested .git varsa geçmişi incelemeden silme. Proje sınıfı `TaskManagementApplication` ve test referanslarını doğrula.

Backend derleme (JDK 21 ve Maven aynı runtime):

```powershell
Push-Location .\backend
java -version
$env:JAVA_HOME
.\mvnw.cmd -version
.\mvnw.cmd clean test-compile
Pop-Location
```

Java 17 görünürse mevcut terminal için doğrulanmış JDK 21'i seç:

```powershell
$env:JAVA_HOME = "<JDK_21_HOME>"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

Ana klasör Antigravity'de açıldığından workspace JDK ayarının doğru scope'ta olduğundan emin ol. Bilgisayara özel absolute path'i ortak konfigürasyon olarak GitHub'a gönderme.

Frontend build:

```powershell
Push-Location .\frontend
npm run build
Pop-Location
```

Bağımlılıklar eksikse mevcut lockfile'a sadık kalarak frontend dizininde `npm ci` çalıştır. Build çıktısını kontrol et.

Docker kontrolü:

```powershell
docker --version
docker compose version
docker info
```

Bunlardan sonra yazacağımız ilk gerçek dosyalar:

1. `infra/compose.yml` ve `infra/.env.example` (PostgreSQL).
2. `backend/src/main/resources/application.yml`, gerekirse `application-dev.yml`.
3. `backend/src/main/resources/db/migration/V1__initial_schema.sql` (ER taslağı doğrulandıktan sonra).
4. PostgreSQL migration integration test.
5. `shared` altında Problem Details / exception / request ID.
6. Audit yazma temel kodu.

Compose dosyaları ve geçerli yerel env hazır olunca:

```powershell
docker compose --env-file .\infra\.env -f .\infra\compose.yml up -d
docker compose --env-file .\infra\.env -f .\infra\compose.yml ps
```

Backend JVM'ine gerekli ortam değişkenlerini ayrıca tanımla; Compose env dosyası tek başına ayrı PowerShell prosesine aktarılmaz. Sonrasında `backend/` içinde `.\mvnw.cmd spring-boot:run`, doğrulanmış konfigürasyon ile. Test için `.\mvnw.cmd verify` (Docker ve Testcontainers hazırken). Health kontrolü `/actuator/health` erişimi konfigürasyona ve security politikasına bağlıdır; 401 alırsan güvenliği topluca kapatmak yerine health erişimini planlı şekilde düzenle.

## 9. Git ve öğrenerek geliştirme düzeni

Önerilen ilk commit/PR sırası (yalnız gerçek değişiklikler doğrulandıktan sonra):

```text
chore: organise project as monorepo
chore(backend): initialise spring boot and local postgres
feat(db): add initial flyway migration
feat(core): add problem responses and integration tests
feat(audit): add transactional activity logging
feat(auth): implement registration and verification
feat(auth): implement opaque sessions and csrf
feat(frontend): connect authentication to real api
```

Mevcut frontend çalışmalarını koru. Git diff kontrolünden sonra ayrı bir `feature/backend-foundation` branch'i, repo akışına göre PR. Kullanıcının onayı olmadan push/merge/deploy yapılmaz.

**Çalışma biçimimiz:** Antigravity'yi kod açıklama, küçük refactor, test oluşturma, debug ve review için kullan. Bir seferde bütün backend'i yazdırma. Her use case için sen kuralı açıklayabilmeli, katman ve transaction sınırını çizebilmeli, başarısız senaryoyu test edebilmelisin. AI önerisini incelemeden kabul etme; log/build ve test sonuçları ile doğrula.

Örnek IDE görevi:

> Sadece P01/DEV-003 üzerinde çalış. Önce repository ağacını, pom.xml, mevcut konfigürasyonu ve docs/13–15'i incele. Mevcut frontend ile OpenAPI/SQL sözleşmesini değiştirme. Planlanan dosyaları ve gerekçelerini bana belirt; küçük parçalar halinde uygula. Sırları Git'e ekleme, auth güvenliğini kapatma, ilgisiz refactor yapma. Derleme ve test sonuçlarını gerçekten çalıştırabildiğin ölçüde raporla. P02'ye geçme.

## 10. Her özellik için tamamlanma kriteri

- [ ] İlgili iş kuralı ve API kontratı incelendi.
- [ ] Domain ve application sorumlulukları ayrıldı.
- [ ] DB, tenant/proje scope, role, ownership, state ve version kontrolü yapıldı.
- [ ] Kritik mutation ve audit aynı transaction; rollback test edildi.
- [ ] Pozitif, negatif ve gerektiğinde eşzamanlı testler başarılı.
- [ ] DTO ve hata formatı frontend ile uyumlu.
- [ ] Angular gerçek API ile çalışan ekranı gösteriyor.
- [ ] Git değişiklikleri incelendi; secret ve generated dosya yok.
- [ ] İlgili README ve dokümantasyon güncel.

**Sonraki gerçek adım:** Monorepo düzenini doğrula, iki uygulamanın build'ini kontrol et ve Docker ortamını hazırla. Ardından P01/DEV-003 PostgreSQL konfigürasyonu ve DEV-004 Flyway migration üzerinde çalışacağız. İlk migration ve backend health doğrulanmadan iş modüllerine başlamayacağız.

