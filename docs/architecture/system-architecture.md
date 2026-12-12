# 13 — System Architecture | Sistem Mimarisi

**Sürüm:** 0.1 — Önerilen MVP mimarisi; uygulama ve pilot doğrulama bekliyor.

**Referanslar:** [Project Overview](../analysis/project-overview.md), [FR](../analysis/functional-requirements.md), [NFR](../analysis/non-functional-requirements.md), [State Machine](state-machine-diagrams.md), [RBAC](rbac-permission-matrix.md), [ER](er-diagram.md), [Class Diagram](class-diagram.md), [Sequence Diagrams](sequence-diagrams.md).

## 1. Mimari hedef

Tek kişi, bağımsız yazılım ekibi veya 3G Vakfı gibi bir kurum aynı platformu kullanabilir. Bir hesap farklı çalışma alanlarına katılabilir, her projede farklı rol alabilir. Workspace tenant sınırıdır; Project ise alt yetkilendirme kapsamıdır.

MVP tek web uygulaması, tek backend deployment ve tek ilişkisel veritabanı olarak başlar. Kod tabanı modüler tutulur. İş akışları önce doğruluk, veri izolasyonu ve test edilebilirlik; sonra ölçüme dayalı ölçekleme hedefiyle geliştirilir.

## 2. Mimari kararlar (ADR özeti)

| ADR | Önerilen karar | Gerekçe / alternatif |
|---|---|---|
| ADR-01 | Modular Monolith | İşlemler tek DB transaction; mikroservis, dağıtık transaction ve mesaj broker'ı MVP için gereksiz. |
| ADR-02 | Angular SPA, tek uygulama | Kullanıcı birden fazla projede farklı rol alabilir; ayrı admin/developer build yerine kapsam bazlı ekran ve menü. |
| ADR-03 | Spring Boot REST ve modüler paketleme | Mevcut Java deneyimiyle uyumlu; ayrı domain/application/api/infrastructure sorumlulukları. |
| ADR-04 | PostgreSQL, ortak şema ve tenant sütunları | 10 ER modeline uyumlu, düşük operasyon yükü; ayrı tenant DB veya şema gerekirse sonra değerlendirilir. |
| ADR-05 | Sunucu tarafında iptal edilebilir opaque oturum | Mevcut user_sessions tablosunu kullanır; JWT içine rol gömme, refresh token zinciri ve uzun süreli istemci secret'ları gerekmez. |
| ADR-06 | Same-origin Nginx reverse proxy | SPA ve /api aynı origin, TLS tek girişte; üretim API'si ve DB dışarıya doğrudan açılmaz. |
| ADR-07 | Scoped RBAC + sahiplik + durum + politika | Varsayılan ret; platform ve Workspace rolleri özel proje içerik izni sağlamaz. |
| ADR-08 | Flyway migration ve PostgreSQL constraints | Şema versiyonlu, aynı DB üzerindeki transaction'lar tutarlı; ORM otomatik üretim schema değişikliği kapalı. |
| ADR-09 | Commit sonrası e-posta, hatada güvenli yeniden gönderim | SMTP başarısız olsa bile davet kaybolmaz. Outbox/worker ileride gerekirse, yeni ADR ve migration ile. |
| ADR-10 | Docker Compose ile tek sunucu başlangıcı; harici yedek | Kullanıcı sayısına uygun sade deployment. HA, Kubernetes, Redis, Kafka ancak ölçülmüş ihtiyaçla. |
| ADR-11 | Tek repo (frontend + backend + docs + infra) | API ve UI değişiklikleri aynı PR'da incelenebilir. Mevcut Angular repo korunup taşınabilir; taşınma uygulama kararıdır. |
| ADR-12 | Branch ve MR bilgisi manuel | Otomatik Git API, webhook, merge ve CI durum entegrasyonu MVP dışında. |

Kararlar bu belge ile önerilen teknik varsayımlardır, önceki AD-01–09 iş politikalarının onaylandığı anlamına gelmez. Ürünün ismi, gerçek domain, sağlayıcı, bütçe ve kesin Java/Spring sürümleri henüz sabitlenmedi.

## 3. Teknoloji seçimi

| Katman | Teknoloji / yaklaşım | Görev |
|---|---|---|
| Frontend | Mevcut Angular 20.3, TypeScript, SCSS, CDK, lucide-angular | Kullanıcı ekranları, Kanban, formlar, route guard |
| Backend | Java 21 LTS önerisi, Spring Boot uyumlu kararlı sürüm, Maven Wrapper | REST API, servisler, domain ve transaction |
| Kimlik | Spring Security, BCrypt veya Argon2id | Oturum filtresi, parola doğrulaması, CSRF |
| Veri | PostgreSQL, Spring Data JPA, Flyway | Kalıcı veri, FK, kısıt, migration |
| API sözleşmesi | OpenAPI, Swagger UI (dev/test veya yetkili erişim) | Sözleşme, DTO, test |
| E-posta | MailGateway arkasında SMTP/API sağlayıcısı | Davet, doğrulama, password reset |
| Edge | Nginx, HTTPS | SPA, reverse proxy, izinli yönlendirme |
| Deployment | Docker, Compose; mevcut deneyime uygun Dokploy alternatifi | Reproducible build, ağ, volume |
| Test | JUnit, Spring Boot Test, Testcontainers/PostgreSQL; Angular testleri, Playwright | Domain, güvenlik, DB yarışları ve uçtan uca |
| Operasyon | Actuator sağlık, yapılandırılmış log, temel metrikler | İzleme ve hata teşhisi |

Sürüm matrisi geliştirme başında seçilen dependency BOM, Java ve Node/Angular uyumluluğu ile doğrulanacak. Bu tablo güncel sürüm iddiası veya kurulmuş ortam değildir.

## 4. Mimari diyagramlar

### ARCH-01 — Sistem bağlamı

Platform kullanıcıları aynı web uygulamasına farklı kapsamlarla erişir. Git sistemi harici ve manuel kullanılır.

[Mermaid kaynağı](13-system-architecture/01-context.mmd)

```mermaid
flowchart TD
    U["Ekip üyeleri / mentorlar"] --> W["Görev yönetim platformu"]
    A["Platform operatörü"] --> W
    W --> M["E-posta sağlayıcısı"]
    U --> G["GitLab / GitHub"]
    W -. "Manuel branch ve MR bağlantısı" .-> G
```

### ARCH-02 — Container ve ağ mimarisi

Internet yalnız HTTPS girişine ulaşır. Uygulama ve DB portları dış dünyaya açılmaz.

[Mermaid kaynağı](13-system-architecture/02-containers.mmd)

```mermaid
flowchart TD
    B["Tarayıcı"] -->|HTTPS| N["Nginx / TLS giriş noktası"]
    N -->|SPA dosyaları| F["Angular statik dosyaları"]
    N -->|/api| S["Spring Boot API"]
    S -->|Özel ağ| D["PostgreSQL"]
    S -->|TLS / SMTP veya API| M["E-posta sağlayıcısı"]
    D --> K["Şifreli harici yedek"]
    S --> L["Log ve metrik toplama"]
```

### ARCH-03 — Angular mimarisi

Tek uygulama, kapsam tabanlı layout ve lazy-loaded özellikler.

[Mermaid kaynağı](13-system-architecture/03-frontend.mmd)

```mermaid
flowchart TD
    R["Angular Router"] --> A["Auth alanı"]
    R --> W["Workspace Shell"]
    R --> O["Platform Shell"]
    W --> P["Project Shell"]
    P --> T["Görev panosu / detay / inceleme"]
    P --> C["Proje ayarları / üyeler"]
    A --> I["Core: session / HTTP / scope"]
    W --> I
    O --> I
    T --> I
    C --> I
    I --> S["REST API"]
```

### ARCH-04 — Modüler backend katmanları

Bir Spring Boot deployment içinde domain modülleri; bağımlılıklar adapter üzerinden.

[Mermaid kaynağı](13-system-architecture/04-backend.mmd)

```mermaid
flowchart TD
    H["HTTP / Controllers"] --> S["Security ve ActorContext"]
    S --> A["Application services"]
    A --> P["Authorization policies"]
    A --> D["Domain model"]
    A --> R["Repository / Mail portları"]
    I["Infrastructure adapters"] --> R
    I --> DB["PostgreSQL / e-posta"]
    D -. "Dış sisteme bağımlı değil" .-> V["Domain kuralları"]
```

### ARCH-05 — Tenant ve erişim sınırı

Tek global kullanıcı, ayrı Workspace ve Project üyelikleri. Rol taşınmaz.

[Mermaid kaynağı](13-system-architecture/05-tenant.mmd)

```mermaid
flowchart TD
    U["Global kullanıcı"] --> A["Workspace A üyeliği"]
    U --> B["Workspace B üyeliği"]
    A --> PA["Proje A: TECH_LEAD"]
    A --> PB["Proje B: DEVELOPER"]
    B --> PC["Proje C: VIEWER"]
    PA --> TA["Proje A görevleri"]
    PB --> TB["Proje B görevleri"]
    PC --> TC["Proje C görevleri"]
```

### ARCH-06 — Korumalı istek akışı

UI görünürlüğünden bağımsız, server-side deny-by-default.

[Mermaid kaynağı](13-system-architecture/06-authorization.mmd)

```mermaid
flowchart TD
    Q["API isteği"] --> S{"Oturum ve hesap aktif mi?"}
    S -->|Hayır| N["401 / oturum sonu"]
    S -->|Evet| W{"Scope ve üyelik uygun mu?"}
    W -->|Hayır| X["Güvenli 404 / 403"]
    W -->|Evet| P{"Role ve politika izinli mi?"}
    P -->|Hayır| X
    P -->|Evet| C{"Sahiplik ve durum uygun mu?"}
    C -->|Hayır| E["İzin / doğrulama / çakışma hatası"]
    C -->|Evet| T["Transaction veya scoped sorgu"]
    T --> R["Filtreli DTO / commit"]
```

### ARCH-07 — CI/CD ve release akışı

Aynı build çıktısı önce test sonra onaylı production ortamına taşınır.

[Mermaid kaynağı](13-system-architecture/07-release.mmd)

```mermaid
flowchart TD
    G["Feature branch / PR"] --> V["Build ve otomatik testler"]
    V --> Q{"Kontroller başarılı mı?"}
    Q -->|Hayır| X["PR düzelt"]
    Q -->|Evet| I["Sürüm etiketli image"]
    I --> T["Staging deploy / migration"]
    T --> S{"Smoke ve kabul testleri"}
    S -->|Hayır| X
    S -->|Evet| A["Production onayı"]
    A --> D["Yedek / migration / deploy"]
    D --> H["Health ve smoke kontrolü"]
    H -->|Sorun| R["Güvenli rollback veya ileri düzeltme"]
```

## 5. Repository ve Angular organizasyonu

Önerilen tek Git deposu; mevcut Angular klasörlerini bir anda silme veya yeniden yazma yok. Mock authentication ve role guard, gerçek API ile kademeli değiştirilir.

```text
task-management/
  docs/                         # 01–15 tasarım dosyaları
  frontend/                     # mevcut Angular uygulaması
    src/app/
      core/
        auth/                   # session service, ActorContext görünümü
        http/                   # interceptor, hata eşlemesi, CSRF
        scope/                  # aktif Workspace/Project
        guards/
      shared/
        ui/
        models/
      layouts/
        auth-layout/
        workspace-layout/
        project-layout/
        platform-layout/
      features/
        auth/
        workspaces/
        projects/
        invitations/
        members/
        tasks/                  # board, detail, my-tasks
        reviews/
        settings/
        audit/
        profile/
        platform/
      app.routes.ts
  backend/
    src/main/java/com/example/taskmanagement/
    src/main/resources/db/migration/
    src/test/
    pom.xml
    mvnw
  infra/
    compose.yml
    nginx/
    env.example
  .github/workflows/
  README.md
```

### Route ve layout önerisi

| Route örneği | Ekran, erişim |
|---|---|
| /login, /register, /verify-email | Public auth layout |
| /invite/accept | Davet doğrulama; kabul auth sonrası |
| /workspaces | Aktif Workspace listesi ve oluşturma |
| /w/:workspaceId | Workspace dashboard |
| /w/:workspaceId/members | Workspace yönetimi |
| /w/:workspaceId/projects | Erişilebilir projeler, yöneticide izinli metadata |
| /w/:workspaceId/p/:projectId/board | Kapsam bazlı görev panosu |
| /w/:workspaceId/p/:projectId/tasks/:taskId | Görev detay ve izinli komutlar |
| /w/:workspaceId/p/:projectId/members | Proje üyelik yönetimi |
| /w/:workspaceId/p/:projectId/settings | Yalnız PROJECT_ADMIN ve ilgili izin |
| /w/:workspaceId/p/:projectId/reviews | İnceleme izni olan üyeler |
| /w/:workspaceId/p/:projectId/audit | Kapsam audit izni |
| /my-tasks | Tüm erişilebilir kendi görevleri |
| /profile | Kendi hesap ayarları |
| /platform | Platform operasyonları |

Mevcut /admin ve /developer URL'leri geçiş döneminde korunabilir; kalıcı navigasyon rol değil scope üzerinden gider. Route örnekleri API endpoint değildir.

### Frontend veri yönetimi

- SessionService kimliği ve uygun kapsamları API'den alır; açılışta session kontrolü tamamlanana kadar korumalı içerik render edilmez. Session veya rol localStorage'da otorite olarak saklanmaz.
- ScopeService route'tan workspaceId/projectId alır, erişilebilir kapsam ile eşleşmesini kontrol eder; server tarafı tekrar doğrular.
- Angular signals ile session, scope, loading ve görünüm durumu; HTTP için RxJS. İlk aşamada kapsamlı store kütüphanesi gerekli değil.
- Workspace geçişinde önceki scope cache, filtre ve bekleyen istekler iptal/temizlenir; geç gelen response scope kontrolü olmadan yeni ekrana yazılmaz. Cache key workspaceId + projectId + kullanıcı bağlamı.
- PermissionService görünüm modeli, API'nın izin verdiği action'ları gösterir. Guard ve gizli buton güvenlik kontrolü değildir.
- Kanban CDK drop olayı genel status PATCH değil anlamlı iş komutu çağırır. Claim, submit, approve ve revision için form veya buton alternatifleri klavyeyle kullanılabilir. 409'da güncel görevi yeniden yükle.
- Teknik bilgi alanları SOFTWARE görevinde ilgili ayarlara göre açılır; GENERAL görevde zorunlu değildir.
- Responsive breakpoint: 360, 768, 1440 px. Yükleniyor / boş / hata / yetkisiz durumları; metinler i18n'e uygun, tarihler UTC kaynaklı.

## 6. Spring Boot modülleri ve bağımlılıklar

Her modülün API arayüzü, application servisleri, domain ve infrastructure adapter'ları bulunabilir. API layer DTO validator ve response mapping, application layer transaction/izin orkestrasyonu, domain layer geçiş kuralları, infrastructure repository ve e-posta implementasyonudur.

| Modül | Sorumluluk | Servisler / sahip veri |
|---|---|---|
| identity | Hesap, oturum, doğrulama, reset | AuthService; users, auth_tokens, user_sessions |
| workspace | Tenant ve üyelik, devir | WorkspaceService; workspaces, workspace_settings, workspace_members |
| project | Proje, ayar, proje üyeliği | ProjectService; projects, project_settings, project_members |
| invitation | Davet oluşturma, kabul, mail | InvitationService; invitations |
| authorization | Role + scope + policy | PermissionService; diğer modüllerin salt-okunur portlarına erişim |
| task | Görev, ilerleme, teslim | TaskService, SubmissionService; tasks, task_progress_notes, task_submissions |
| review | İnceleme/application use case | ReviewService; task_reviews task domain sahipliğinde |
| audit | Kritik işlem kaydı ve scoped sorgu | AuditService; activity_logs |
| platform | Operasyonel yönetim | PlatformService; identity/workspace public portları |
| shared | Scope, clock, error, temel tipler | İş alanına bağımlı olmayan ortak kod |

Not: SQL taslağındaki kesin tablo adları korunur; domain sınıfları 11'de yer alır.

**Bağımlılık kuralları:**

- Controller repository çağırmaz; application servisinden geçer. Domain HTTP durum kodu, Angular, mail veya JPA adapter'ına bağımlı tasarlanmaz.
- Modül private repository'si dış modüle açılmaz; public command/query portu kullanılır. Özellikle InvitationService üyelik yazımını ilgili public portla, ReviewService task ve submission geçişini task portuyla aynı transaction'da yürütür.
- AuditService.record başarıyla sonuçlanan kritik transaction içinde; audit görünümü ayrıca yetkilendirilir.
- JPA entity doğrudan JSON serialize edilmez; bağımlılık döngüsü ve lazy-loading kaynaklı sorgu sorunları DTO ve açık query ile önlenir.
- Exception handler tek güvenli hata biçimi, requestId ve kullanıcıya uygun mesaj üretir; validation ve conflict hataları ayrıdır.

## 7. Authentication ve oturum kararı

### Opaque session: ADR-05

Bu tarayıcı odaklı MVP için JWT zorunlu değildir. user_sessions tablosu zaten iptal edilebilir sunucu oturumu modellemektedir. Öneri:

1. Kullanıcı doğrulanmış aktif hesapla giriş yapar.
2. Sunucu kriptografik rastgele 256-bit opaque token üretir. DB yalnız SHA-256 özeti, user_id, created_at, expires_at ve revoked_at saklar.
3. Ham token yalnız HTTPS response cookie'sinde bulunur: production adı `__Host-session`; Secure, HttpOnly, SameSite=Lax, Path=/; Domain yok.
4. Her korumalı istekte cookie özeti üzerinden süresi dolmamış ve iptal edilmemiş oturum, ACTIVE hesap ve gereken güncel üyelik sorgulanır. Spring Security context her istek için güvenli şekilde oluşturulur. Spring varsayılan HttpSession/JSESSIONID ikinci bir auth kaynağı haline gelmez.
5. Oturum için başlangıç önerisi **12 saat mutlak süre**, süre dolunca yeniden giriş. Cookie yaşam süresi DB expires_at ile uyumlu; server sonucu otorite. Refresh token, remember-me ve idle timeout MVP'de yok; idle timeout istenirse last_activity alanı ve güncelleme maliyeti ayrı tasarlanır.
6. Çıkış kendi oturumunu iptal eder ve cookie'yi temizler. Şifre sıfırlama veya askıya alma hesap oturumlarını iptal eder. Proje üyeliği kaldırıldığında tüm hesabı kapatmaya gerek yok: ilgili kapsam anında erişilemez.
7. Başarılı login'de yeni token; önceki tarayıcı oturumu varsa iptal. Session fixation ve token tekrar kullanım testleri yapılır. Şifre hash cost parametreleri gerçek sunucuda ölçülür.

### CSRF ve browser sınırı

Cookie tabanlı auth nedeniyle CSRF kontrolü gereklidir. SameSite tek başına yeterli değildir. Önerilen yaklaşım: Spring Security CSRF katmanı, oturumla bağlı CSRF token, Angular aynı origin mutasyon isteklerinde header gönderir (örn. `X-XSRF-TOKEN`). GET/HEAD veri değiştirmez.

- Auth session token HttpOnly kalır; CSRF token ayrı ve JS tarafından erişilebilir. Sessiona bağlı imzalı çift gönderim (signed double-submit) veya eşdeğer sunucu saklamalı synchronizer token seçilir; naif cookie eşitliği yeterli sayılmaz.
- 14 API aşamasına önerilen kontrat: CSRF bootstrap endpoint'i, kısa süreli anonim bağlam için de login/register/reset mutasyonlarını korur. Login/logout sonrası yeni CSRF değeri alınır. Koruma mekanizması ve anonymous binding uygulamada test edilmeden production'a çıkılmaz.
- Same-origin /api, üretim için CORS açmaya ihtiyaç bırakmaz; geliştirmede Angular dev proxy tercih edilir. Origin kontrolü, uygun Content-Type ve CSRF token doğrulaması beraber uygulanır.
- XSS için Angular güvenli binding, raw HTML kullanımından kaçınma, uygun CSP, frame-ancestors, nosniff, HTTPS/HSTS. CSP dağıtımdan önce Angular build ile test edilir. Hassas response `Cache-Control: no-store`.
- Davet/verification/reset tokenları rastgele, hash saklı ve tek kullanımlık. Linklerde query yerine örneğin fragment üzerinden UI token alır, history'yi temizler ve HTTPS POST body ile API'ye gönderir; referrer/log/analytics sızıntı testi yapılır. Link açmak tek başına mutasyon değildir.

Tasarım kaynakları: [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html), [OWASP CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html), [Spring Security CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html). Konfigürasyon seçilen Spring sürümünde doğrulanacaktır.

## 8. Multi-Tenant yetkilendirme ve veritabanı

### Kapsamlar

| Kapsam | Kaynaklar ve rol |
|---|---|
| Global | User ve session; PLATFORM_ADMIN operasyonel yetki, tenant içerik yetkisi değil |
| Workspace | OWNER / ADMIN / MEMBER, bağımsız tenant sınırı |
| Project | PROJECT_ADMIN / PROJECT_MANAGER / TECH_LEAD / DEVELOPER / VIEWER; proje üyelik rolü |
| Task | Project kapsamı + atanmış üye + durum + proje politikası |

Scope ID route veya request'ten gelebilir, yetki olarak kabul edilmez. Server ActorContext üzerinden gerçek userId belirler. Tenant ve proje eşleşmesini kaynak sorgusu doğrular. Platform operasyonları ve Workspace metadata sorguları özel ayrı DTO kullanır.

Her özel sorgu: workspace_id; proje kaynakları için project_id; aktörün aktif workspace_members ve project_members ilişkisi; gereken permission ve görünürlük. UUID tahmin edilemiyor olması güvenlik kontrolü değildir. Export, sayı, filtre, search ve audit de aynı sınırı taşır. Project üyeliği içermeyen yönetim endpoint'leri yalnız açıkça tanımlı yönetim metadata veya üyelik işlemleri sunar.

DB şeması 10'daki 15 tablo, birleşik FK ve kısmi benzersiz indekslerle başlar. Uygulama servisinde tenant filtre zorunlu. PostgreSQL row-level security ek savunma olarak aday; MVP'de zorunlu olarak eklenmiyor çünkü transaction tenant context ve pool reset mekanizması ayrıca test gerektirir. Uygulama DB kullanıcısı superuser veya migration owner değildir.

### Transaction önerisi

- Write use case'leri application service transaction'ı. Task update için version ve current state kontrolü, claim için koşullu UPDATE; review ve davet için güncel satır kilidi ve benzersiz constraint.
- Başlangıçta basit, güvenli concurrency protokolü önerisi: tenant mutasyonları workspace satırıyla serialize edilir; aktör ve gerekiyorsa etkilenen hesaplar (davet gönderen, hedef kullanıcı vb.) user row kilidiyle koordine edilir. Login/logout/suspend ve hesap doğrulama uygun user/session kilidi kullanır. Korumalı mutasyonda session geçerliliği de transaction içinde tekrar denetlenir.
- Tek global kilit sırası: ilgili user satırları UUID sırasıyla, session (gerekiyorsa), workspace, proje, üyelik, görev, submission/invitation ve audit. Tam etkilenen küme ilk okumada belirlenir, lock sonrası tekrar kontrol edilir; kapsam değiştiyse rollback ve yeniden değerlendir. Tüm yazma yolları aynı protokolü uygulamalı; deadlock/serialization hatası yalnız güvenli idempotent işlemde sınırlı retry. Bu kaba kilit tenant başına throughput sınırlar; ölçümle inceltilir.
- Commit sonrası aynı kaynaktan yeni DTO. Audit yazma hatası kritik işlemle birlikte rollback; dış e-posta TX dışında.
- Okuma sırasında yetki ve scope filtreli tek sorgu/aynı snapshot; iptal işleminden sonra yeni istek yetkisiz veri alamaz. Zaten başlamış yanıtın geri çağrılması garanti edilemez.
- Flyway migration V1__initial_schema.sql, V2...; production Hibernate schema update/create kapalı, validate. Migration ayrı kısıtlı kullanıcıyla. Başlangıç SQL taslağı test PostgreSQL'de çalıştırılıp migration'a dönüştürülür.
- Tek DB, shared schema; indeksler 10 dokümanına göre, EXPLAIN ve N+1 kontrolleriyle iyileştirilir. UTC timestamptz, pagination 25 varsayılan ve 100 maksimum önerisi.

## 9. Davet ve e-posta mimarisi

MailGateway bir outbound port. Üretim SMTP/API seçimi konfigürasyon ve secret üzerinden değiştirilebilir. Önce auth/invitation transaction commit, sonra gönderim; invitations.delivery_status PENDING/SENT/FAILED ayrı kısa transaction ile güncellenir. E-posta gönderimi henüz tamamlanmadığı için üyelik açılmaz; yalnız davet kabulü açar.

- Ham token DB veya loga yazılmaz; commit sonrası aynı süreç belleğinden gönderilir.
- Gönderim başarısız veya uygulama commit sonrası kapanırsa ham token geri alınamaz. Davet PENDING/FAILED olarak yöneticiye görünür; kontrollü resend eski tokenı REVOKED yaparak yeni token üretir. Uzun süre PENDING kalan teslim için bakım/yeniden gönderim yolu gerekir.
- Auth doğrulama/reset için mevcut auth_tokens üzerinde eski kullanılabilir token iptal ve yenisi üretme işlemi; hata takip bilgisi secretsiz log ve metrik. Otomatik yeniden gönderim garantisi varsayılmaz.
- MVP'de Kafka/RabbitMQ yok; dayanıklı otomatik teslim gerekirse şifreli payload/secret retention tasarımı olan transactional outbox ve worker ayrı karar.
- Önerilen token süreleri: doğrulama 24 saat, parola reset 30 dakika, davet 7 gün (AD-07). Kabulde güncel gönderen yetkisi, davet durumu, eşleşen doğrulanmış e-posta kontrolü.
- Rate limit önerisi: login IP + normalize hesap için eşik, reset/register e-posta/IP, invite aktör/Workspace. Pilot örnek: login 5 başarısız deneme/15 dk per hesap, IP için 30/15 dk; reset 3/sa per hesap; invite 30/sa per aktör. Yanıtlar hesap varlığını ifşa etmez. Kalıcı hesap kilidi yok; geçici throttle. İlk instance'ta edge ve sınırlı ömürlü in-memory sayaç; çok instance geçişinden önce ortak rate limiter gerekir. Threshold ayarı yük ve kötüye kullanım testleriyle yapılır.

## 10. Deployment ve ortamlar

### Topoloji önerisi

Tek VPS veya mevcut Dokploy kurulumu: tek public TLS reverse proxy; Nginx SPA sunar ve /api yollarını API container'a iletir. Dokploy hazır edge proxy kullanıyorsa TLS katmanı gereksiz çift proxy olmaz; Nginx yalnız statik frontend ve route proxy görevi alabilir. Backend ve PostgreSQL yalnız Docker iç ağında; DB port publish edilmez. Migration işi başarısızsa yeni API release başlamaz. E-posta ve yedek için kontrollü outbound.

| Ortam | Frontend | Backend/DB | Amaç |
|---|---|---|---|
| Local dev | Angular dev server + /api proxy | Local Spring Boot + Compose PostgreSQL | Hızlı geliştirme, seed demo |
| CI test | Test build | İzole disposable PostgreSQL/Testcontainers | Unit, entegrasyon, security, concurrency |
| Staging | Production benzeri image | Ayrı backend, ayrı DB/secret | Smoke, migration, E2E |
| Production | Aynı test edilmiş image digest | Ayrı persistent DB volume, offsite yedek | Pilot gerçek kullanım |

Production verisi development/staging'e taşınmaz; sentetik/anonim test verisi. Ayrı domain, TLS, credentials, DB ve volume.

### Konteynerler ve secret planı

| Container / bileşen | Sorumluluk | Public port |
|---|---|---|
| edge/web | Angular build + Nginx reverse proxy (veya mevcut edge arkasında web) | 443; 80 yalnız yönlendirme |
| api | Spring Boot Java runtime | Yok |
| db | PostgreSQL, kalıcı volume | Yok |
| migration job | Flyway versioned schema | Yok |
| backup job | DB dump ve şifreli dış depolama | Yok |

Build multi-stage, runtime gereksiz build tool içermez; mümkünse non-root, minimum izin, health check, CPU/RAM limitleri, pinned image sürümü/digest ve düzenli güncelleme. Örnek env isimleri: APP_BASE_URL, DB_URL, DB_USERNAME, DB_PASSWORD, MAIL_HOST, MAIL_USERNAME, MAIL_PASSWORD, CSRF_HMAC_KEY, SESSION_TTL, INVITATION_TTL. Gerçek değerler Git, Angular bundle ve loglarda tutulmaz. Production secret yönetimi deployment platformunda; env.example yalnız alan isimleri ve sahte örnekler. Reverse proxy forwarded headers yalnız güvenilir edge'den.

Başlangıç VPS için **2 vCPU / 4 GB RAM** ölçüm öncesi deneme önerisidir, kapasite garantisi değildir. JVM heap, DB connection pool, disk büyümesi ve yük testinden sonra boyutlandırılır. Tek sunucu noktası arıza riskidir; %99 pilot hedefi ölçülmeden sağlandı denemez.

### CI/CD

1. feature branch -> PR; backend test, Angular test/build, migration test, secret/dependency taraması.
2. İnceleme sonrası merge. CI immutable image; staging aynı digest.
3. Staging migration + smoke + E2E; release notları, DB uyumluluk kontrolü.
4. Production onayı, güncel yedek, migration, yeni image ve health/smoke.
5. Uygulama rollback yalnız eski sürüm yeni şemayla uyumluysa; destructive migration'da veri kayıpsız ileri düzeltme veya planlı restore. Expand/contract tercih edilir. Müşteri DB'si otomatik silinmez.

## 11. Operasyon, performans ve test

| Alan | MVP planı / kabul hedefi |
|---|---|
| Health | Liveness process; readiness DB erişimi; hassas actuator endpoint dış erişime kapalı |
| Log | JSON, requestId, endpoint, süre, status; token, cookie, tam e-posta veya payload yok |
| Audit | İş kritik mutation ile aynı transaction; rol bazlı okuma; normal kullanıcı edit/delete yok |
| Metrik | p95, throughput, hata oranı, DB pool, CPU/RAM, disk, e-posta hata oranı |
| Yedek | Günlük şifreli DB backup, offsite; öneri 14 günlük saklama, üretim öncesi onay |
| Restore | İzole DB'ye düzenli deneme, veri tutarlılığı ve zaman ölçümü; öneri RPO ≤24 saat, RTO ≤4 saat |
| Yük | 50 eşzamanlı aktif kullanıcı, 10 Workspace, 50 proje, 10.000 görev; 15 dk test |
| Yanıt | Öneri okuma p95 ≤500 ms, yazma ≤1000 ms; dış e-posta hariç; beklenmeyen 5xx <%1 |
| Erişilebilirlik | Klavye, kontrast, odak, form label, ekran okuyucu ve Kanban alternatifleri |

Veri saklama ve silme politikasını AD-09 kapsamında üretim öncesi belirle; backup TTL, audit TTL, kullanıcı erişim/silme süreçleri ve incident planı ayrıca onaylanmalı. Bu doküman KVKK uyum raporu veya güvenlik denetimi değildir.

**Test seviyeleri:** domain unit (state transition); service/permission unit; real PostgreSQL integration (constraints, membership/claim/review yarışları); REST authz/CSRF ve scoped list tests; Angular feature/component; Playwright uçtan uca invite/login/claim/submit/review; staging smoke, yük ve restore. H2 tek başına PostgreSQL constraint davranışını doğrulamak için yeterli kabul edilmez.

## 12. Ölçeklenme yol haritası (yalnız ihtiyaç oluşursa)

- Yavaş sorgu -> ölç, indeks/query optimizasyonu ve pagination; DB pool ayarı.
- Tek API doygun -> birden fazla instance; DB-backed oturum ve transaction korunur; shared rate limit/secrets, e-posta koordinasyonu ve load balancer eklenir.
- Mail güvenilirliği gereksinimi -> outbox + worker; gerekiyorsa queue.
- Veri büyümesi -> arşiv politika, partition veya read replica; replica lag nedeniyle yetki ve mutasyon sorguları primary.
- Gerçek bağımsız deployment ihtiyacı -> seçili modülü dışarı çıkar; önce API/event sözleşmesi, consistency ve operasyon gerekçesi. Başlangıçta mikroservis, Redis, Kubernetes, Kafka zorunlu değil.

## 13. NFR izlenebilirliği

| NFR | Mimari karşılık |
|---|---|
| 001–005 | Scope + RBAC, ayrı yönetim metadata, ARCH-05/06, özel sorgu |
| 006–012 | Session, parola, TLS, CSRF, token, rate limit, secret (7/9/10) |
| 013–018 | PostgreSQL constraints, transaction ve lock, state machine (8) |
| 019–023 | Pagination, indeks, p95/yük testi, scale planı (8/11/12) |
| 024–029 | Health, backup, mail, güvenli hata, metrik/audit (9–11) |
| 030–034 | Angular scope, responsive, erişilebilirlik, UTC (5/11) |
| 035–038 | Modülerlik, Compose/migration, CI/tests, API contract (5/6/10/11) |
| 039–040 | DTO minimizasyonu, gizli log yok, üretim öncesi retention/silme (8/11) |

## 14. Açık kararlar ve sonraki aşama

- Bu mimari öneri; Java/Spring/Node/PG sürümleri, hosting/mail sağlayıcı, secret/CSRF implementasyonu, rate limit dağıtımı, lock protokolü, maliyet ve pilot kapasite henüz gerçek ortamda doğrulanmadı.
- AD-01–09: önceki rol ve iş politikaları, acil erişim iptali sonrası açık görev kurtarma, arşivleme/silme ve müşteri veri saklama onayı korunur.
- 15 mevcut tablo korunur; outbox, idle timeout ve paylaşılmış rate-limit persistence gerekirse sonraki ER değişikliği ayrı migration olarak ele alınır.
- 7 Mermaid kaynak dosyası ve 40 NFR izlenebilirlik eşleşmesi statik kontrol edildi; gerçek uygulama, Docker deployment, yük, güvenlik veya Mermaid render testi yapılmadı.
- Sonraki belge: 14-api-design.md — REST kaynak yolları, command endpoint'leri, authorization, status/error, request/response DTO ve OpenAPI sözleşmesi.
