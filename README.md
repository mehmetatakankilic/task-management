# TaskFlow — Multi-Tenant Proje ve Görev Yönetim Platformu

**Platform → Workspace → Project → Task** hiyerarşisine sahip, kapsam bazlı yetkilendirme (**Scoped RBAC**) ve projeye özel 17 yapılandırılabilir iş akışı/izin kuralı sunan full-stack proje ve görev yönetim platformu.

---

## Proje Durumu

| Katman | Durum | Özet |
|---|---|---|
| **Frontend (`frontend/`)** | Canlı API'ye bağlı | Angular 20.3 SPA. Mock veri yok; tüm ekranlar `core/api/` servisleri üzerinden gerçek `/api/v1` uçlarını kullanır. |
| **Backend (`backend/`)** | Çalışıyor | Java 21 + Spring Boot 4.2.0, Clean Architecture. OpenAPI'deki 69 REST ucunun tamamı yazıldı. |
| **Veritabanı** | Çalışıyor | Yerel PostgreSQL + Flyway `V1__initial_schema.sql` (15 tablo). Hibernate `ddl-auto: validate` ile şema doğrulanır. |
| **Test Verisi** | Hazır | `dev` profilinde `DevDataSeeder` 9 test hesabı, 2 workspace, 4 proje ve 14 görev oluşturur. |
| **Sıradaki** | Planlandı | Rol bazlı manuel QA, Testcontainers entegrasyon testleri, VPS üzerinde Docker + Caddy/Nginx ile yayına alma. |

---

## Monorepo Yapısı

```text
task-management/
├── frontend/               # Angular 20.3 SPA (Signals, Standalone, SCSS, CDK, Lucide)
├── backend/                # Java 21 + Spring Boot 4.2.0 (Clean Architecture, JPA, Security, Flyway)
│   └── docs/               # Backend ilerleme durumu ve dev test hesapları
├── docs/                   # Ortak ürün ve mimari dokümantasyonu
│   ├── analysis/           # Proje özeti, aktörler, FR/NFR, Use Case'ler
│   ├── architecture/       # OpenAPI 3.1, ER & SQL, RBAC matrisi, State Machine, Sequence, ADR
│   └── guides/             # Geliştirme yol haritası ve backend uygulama rehberi
├── infra/                  # Deploy aşamasında doldurulacak (şu an boş yer tutucular)
├── .gitattributes          # Satır sonu (LF/CRLF) standardı
├── .graphifyignore         # Graphify kod grafiği hariç tutma kuralları
└── .gitignore
```

---

## Gereksinimler

| Araç | Sürüm | Not |
|---|---|---|
| Node.js + npm | 20+ | Frontend |
| JDK | **21 LTS** | Backend. `JAVA_HOME` JDK 21'i göstermeli (Java 17 ile `UnsupportedClassVersionError` alınır). |
| PostgreSQL | 14+ | `task_management` adında boş bir veritabanı. Tabloları Flyway oluşturur. |
| Docker | Opsiyonel | Yalnızca Testcontainers testleri ve ileride deploy için. |

---

## Hızlı Başlangıç (Yerel Geliştirme)

**1. Veritabanı:** PostgreSQL'de (ör. DBeaver ile) `task_management` adında boş bir veritabanı oluştur.

**2. Backend** (`backend/` klasöründe, PowerShell):

```powershell
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot'   # kendi JDK 21 yolun
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
$env:DB_USERNAME = 'postgres'
$env:DB_PASSWORD = 'POSTGRES_SIFREN'
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"    # http://localhost:8080
```

**3. Frontend** (`frontend/` klasöründe, ayrı bir terminalde):

```bash
npm install
npm start        # http://localhost:4200  (/api istekleri localhost:8080'e proxy'lenir)
```

**4. Giriş yap:** [backend/docs/dev-test-accounts.md](backend/docs/dev-test-accounts.md) içindeki hesaplardan biriyle (`owner1@example.com` / `Testing12345.`) giriş yap.

---

## Yeni Geliştirici İçin Okuma Sırası

1. [docs/README.md](docs/README.md) — Tüm dokümanların indeksi
2. [System Architecture](docs/architecture/system-architecture.md) → [RBAC Matrisi](docs/architecture/rbac-permission-matrix.md) → [API Design](docs/architecture/api-design.md)
3. [frontend/README.md](frontend/README.md) ve [backend/README.md](backend/README.md)
4. [Dev Test Hesapları ve QA Senaryoları](backend/docs/dev-test-accounts.md)

---

## Değişmez Mimari Kurallar

- **Kimlik doğrulama:** JWT veya `localStorage` yok. DB destekli opaque `HttpOnly; SameSite=Lax` cookie session + `X-XSRF-TOKEN` CSRF kullanılır.
- **Tenant ve proje izolasyonu (`AD-01`):** Workspace `OWNER`/`ADMIN` proje listesinde metadata görür, ancak aktif proje üyesi olmadan görev, teslim veya proje audit içeriğine erişemez.
- **Hata sözleşmesi:** Tüm API ve Security (401/403) hataları RFC 9457 `application/problem+json` formatındadır (`code`, `requestId`, `errors[]`).
- **Görev güvenliği:** `expectedVersion` ile optimistic locking (`409 VERSION_CONFLICT`) ve kendi teslimini inceleme yasağı (`ST-05`) zorunludur.
- **Test verisi:** `DevDataSeeder` yalnızca `dev` profilinde çalışır; production'da demo hesap oluşmaz.
