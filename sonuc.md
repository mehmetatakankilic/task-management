# TaskFlow — Projeyi Hiç Bilmeyen Biri İçin Adım Adım Çalışma Mantığı ve Sonuç Raporu

**Tarih:** 16 Aralık 2026  
**Durum:** Çekirdek Full-Stack ürün (**Angular + Spring Boot + PostgreSQL/Flyway + 52 Unit Test + 100 Canlı Postman Testi**) tamamen çalışır ve doğrulanmış durumdadır.

---

## 1. TaskFlow Nedir? (Tek Cümlede)

TaskFlow, birden fazla kurumun/şirketin (**Workspace**) kendi içinde projeler açıp görevlerini (`TODO → IN_PROGRESS → IN_REVIEW → DONE`) sıkı yetki ve gizlilik kurallarıyla yönettiği, **Jira / Linear benzeri** tam yığın (Full-Stack) proje ve görev yönetim platformudur.

---

## 2. Sistem Nasıl Çalışır? (Adım Adım Büyük Resim)

```mermaid
flowchart LR
    U["Kullanıcı (Tarayıcı)"] --> F["Angular 20.3 Frontend (:4200)"]
    F -->|"/api proxy + HttpOnly Cookie + X-XSRF-TOKEN"| B["Spring Boot 4.2 Backend (:8080)"]
    B --> S["Security & RBAC (AuthorizationService)"]
    S --> A["İş Kuralları (10 Service)"]
    A --> D["PostgreSQL (15 Tablo, Flyway V1 & V2)"]
```

Bir kullanıcı ekranda bir butona bastığında arka planda tam olarak şu 5 adım gerçekleşir:

1. **Tarayıcı → Angular (`frontend/`):** Kullanıcı örneğin *"Görevi Üstlen"* butonuna basar. Angular `core/api/` servisi üzerinden `/api/v1/...` adresine istek atar.
2. **Güvenlik Kapısı (`SessionAuthenticationFilter` + CSRF):**
   - Tarayıcı, giriş sırasında backend'in koyduğu **`HttpOnly` oturum çerezini (cookie)** otomatik gönderir (JWT veya `localStorage` kullanılmaz — XSS saldırılarına karşı güvenli).
   - Angular'daki `csrfInterceptor`, `XSRF-TOKEN` çerezini okuyup isteğin başlığına `X-XSRF-TOKEN` olarak ekler.
   - Backend çerezin SHA-256 özetini `user_sessions` tablosunda kontrol eder ve kullanıcının `ACTIVE` (askıya alınmamış) olduğunu doğrular.
3. **Yetki ve Gizlilik Motoru (`AuthorizationService`):**
   - *"Bu kullanıcı bu kurumun üyesi mi? Bu projenin üyesi mi? Rolü ve projenin 17 ayarından ilgili kural buna izin veriyor mu?"* diye bakar.
   - Yetkisiz bir dış kullanıcı özel bir kaynağa erişmeye çalışırsa **bilgi sızdırmamak için `404 Not Found`**, bilinen proje içinde yetkisi yetmeyen bir işlem yaparsa **`403 Forbidden`** döner.
4. **İş Kuralı ve Çakışma Koruması (`Service` + `@Version`):**
   - Görev işlemlerinde `expectedVersion` kontrol edilir (Optimistic Locking). İki kişi aynı milisaniyede aynı görevi üstlenmeye basarsa **sadece ilk gelen `200 OK`**, ikinci gelen **`409 VERSION_CONFLICT`** alır; görev asla iki kişiye birden atanmaz.
5. **Veritabanı + Denetim Kaydı (`PostgreSQL` + `activity_logs`):**
   - Değişiklik PostgreSQL'e atomik (`@Transactional`) olarak kaydedilir ve aynı işlem içinde `activity_logs` tablosuna kimin ne yaptığı yazılır. Hata olursa tümü geri alınır ve istemciye standart **RFC 9457 `application/problem+json`** formatında hata döner.

---

## 3. Gerçek Hayattan Örnekle Hiyerarşi ve Roller

Sistemi anlamak için **3G Vakfı** ve altındaki **Climate Together** projesini düşünelim:

```text
Platform (Sistem Geneli)
└── System Admin (PLATFORM_ADMIN) → Sadece hesap askıya alma / geri yükleme yapar; kurumların projelerine GİREMEZ (RB-01).

Kurum / Workspace: 3G Vakfı
├── Meltem Hoca  → Workspace OWNER  (Kurumun tek sahibi; sahiplik devredilebilir)
├── İlker Hoca   → Workspace ADMIN  (Kurum yöneticisi; proje açar, üye ekler/davet eder)
└── Ekip         → Workspace MEMBER (Kurum üyesi)
    │
    ├── Proje 1: Climate Together
    │   ├── Meltem Hoca  → PROJECT_ADMIN  (Proje yöneticisi)
    │   ├── İlker Hoca   → PROJECT_ADMIN  (Aynı projede birden fazla yönetici olabilir)
    │   ├── Atakan       → TECH_LEAD      (Hem çalışabilir hem ekip teslimlerini onaylayabilir)
    │   └── Enes, Sude, Nisa, Bünyamin... → DEVELOPER (Bug/görev açar, üstlenir, teslim eder)
    │
    └── Proje 2: Yeni Proje (Gizlilik — AD-01 Kuralı)
        ├── Meltem Hoca vakıfta ZATEN olan kişileri (ör. Atakan, Sude) davetsiz tek tıkla ekler.
        ├── Eklenmeyen diğer ekip arkadaşları 2. projenin varlığını bile görmez (404).
        ├── İlker Hoca 2. projeye eklenmezse sadece adını görür, görevlerine giremez (404).
        └── Vakıfta OLMAYAN dış biri davet edilecekse:
            • Varsayılan (allowExternalProjectInvitations=false): Önce vakfa davet edilir.
            • Açık (allowExternalProjectInvitations=true): Doğrudan 2. projeye davet edilir;
              kabul edince otomatik vakıf MEMBER + 2. proje DEVELOPER olur, 1. projeyi göremez!
```

---

## 4. Bir Görevin Baştan Sona Yaşam Döngüsü

1. **`TODO` (Yapılacak):** Yönetici veya (`allowDeveloperCreateTask=true` ise) bir Developer hata/görev açar.
2. **`IN_PROGRESS` (Üzerinde Çalışılıyor):**
   - Bir Developer boş göreve **Üstlen (`claim`)** der (veya kendisine atanmış görevi **Başlat (`start`)** der).
   - Yazılım göreviyse (`SOFTWARE`) **branch** ve **Merge Request URL** bilgilerini günceller, **ilerleme notu** ekler.
   - İsterse görevi **Bırak (`release`)** diyerek `TODO`'ya geri alabilir.
3. **`IN_REVIEW` (İncelemede):**
   - Developer teslim notuyla **Teslim Et (`submit`)** der.
   - *(Proje ayarında `reviewRequired=false` ise inceleme beklemeden doğrudan `DONE` olur.)*
   - **`ST-05` Kuralı:** Kimse kendi teslim ettiği görevi kendisi onaylayamaz (`403 FORBIDDEN`).
4. **Revizyon veya Onay (`DONE`):**
   - **Revizyon İste:** Yönetici/Tech Lead geri bildirim yazar → görev `IN_PROGRESS`'e döner → Developer düzeltip 2. denemeyi (`attemptNumber: 2`) gönderir.
   - **Onayla:** Görev `DONE` olur ve tamamlanma zamanı kaydedilir.

---

## 5. Projeyi Bilgisayarında 3 Komutla Nasıl Çalıştırırsın?

1. **Veritabanı:** Yerel PostgreSQL'de (ör. DBeaver ile) `task_management` adında boş bir veritabanı oluştur.
2. **Backend:** `backend/.env` dosyasına kendi PostgreSQL şifreni yaz ve proje kökünden çalıştır:
   ```powershell
   .\backend\run-dev.ps1
   ```
   *(Açılışta Flyway `V1` ve `V2` şemasını otomatik kurar, Hibernate tabloları doğrular ve `DevDataSeeder` 9 adet `@example.com` test hesabını şifre `Testing12345.` ile ekler.)*
3. **Frontend:** Ayrı bir terminalde:
   ```powershell
   cd frontend
   npm start        # http://localhost:4200
   ```

---

## 6. Doğrulanmış Sonuçlar ve Test Skoru (152 / 152 Yeşil)

| Alan | Ölçülen & Doğrulanan Sonuç |
|---|---|
| **Backend Kod Tabanı** | **99** Java dosyası · **10** Controller · **69** REST ucu · **15** `@Entity` / `15` `JpaRepository` · Flyway **`V1` + `V2`** |
| **Backend Unit Testleri** | **52 / 52 PASS** (`9` test sınıfı — tüm iş/sorgu servisleri kapsandı, `mvnw clean test` hatasız) |
| **Canlı Postman QA Paketi** | **100 / 100 PASS** (`9` klasör, `58` istek, `0` hata, ortalama `100 ms` — gerçek PostgreSQL üzerinde doğrulandı) |
| **Frontend (`Angular 20.3`)** | **62** TypeScript dosyası · **33** bileşen · **8** typed API servisi · **0** mock · `npm run build` **0 hata / 0 uyarı** |
| **Güvenlik & Sağlamlaştırma** | `AD-01` gizlilik, `ST-05` self-review engeli, `409 VERSION_CONFLICT`, `IN_REVIEW` görevli üye çıkarma engeli, çıkarılan üyenin `TODO` görevlerini otomatik boşa düşürme, son `PROJECT_ADMIN` `FOR UPDATE` kilidi, DB seviyesinde tek aktif `OWNER` kısıtı (`V2`) |
| **Dokümantasyon & Hijyen** | **25+** Markdown dosyası · **0** kırık link · **0** `// TODO` / `// FIXME` · **0** sabit şifre (`backend/.env` gitignored) |

---

## 7. Canlıya (Production) Almak İçin Kalan Adımlar

Çekirdek yazılım ve test doğrulaması tamamlandı. Ürünü gerçek kullanıcıların önüne açmak için yalnızca şu **3 altyapı adımı** kaldı:

1. **Gerçek E-posta Gönderimi (SMTP / Mailpit):** Şu an doğrulama, şifre sıfırlama ve davet token'ları backend terminaline yazılıyor; `spring-boot-starter-mail` ile gerçek posta kutusuna (yerelde Mailpit, canlıda SMTP/Resend/Brevo) bağlanacak.
2. **GitHub Actions CI (`.github/workflows/ci.yml`):** Her `git push`'ta 52 backend testi + Angular build otomatik çalışacak.
3. **VPS Deploy & Yedekleme:** Sunucu üzerinde `Dockerfile` + `infra/compose.yml` + Caddy/Nginx (otomatik HTTPS) + günlük PostgreSQL `pg_dump` yedeklemesi kurulacak.

*(v2 için planlanan ek özellikler: GitHub/GitLab webhook ile PR/Issue senkronizasyonu, proje oluştururken tek tıkla "Çevik / Kurumsal / Kişisel" hazır ayar profilleri, Playwright E2E testleri.)*
