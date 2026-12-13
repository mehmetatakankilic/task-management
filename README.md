# TaskFlow — Multi-Tenant Proje ve Görev Yönetim Platformu

**Platform → Workspace → Project → Task** hiyerarşisine sahip, kapsam bazlı yetkilendirme (**Scoped RBAC**) ve projeye özel 17 yapılandırılabilir iş akışı/izin kuralı sunan tam yığın (Full-Stack) proje ve görev yönetim platformu.

---

## Proje Durumu (Güncel Özet)

| Katman | Durum | Özet |
|---|---|---|
| **Frontend (`frontend/`)** | Tamamlandı *(Mock + API Hazır)* | Angular 20.3 SPA; tüm Platform/Workspace/Project/Task/Review/Audit ekranları, Scoped RBAC guard'ları, Light/Dark tema, `/api` dev proxy, CSRF ve RFC 9457 hata interceptor'ları hazır (`npm run build` hatasız). |
| **Backend (`backend/`)** | İş Mantığı & API Kodlandı | Java 21 + Spring Boot 4.2.0 Clean Architecture; **16 domain enum**, **15 `@Entity`**, **15 `JpaRepository`**, RFC 9457 `shared/` altyapısı, opaque cookie session + CSRF güvenliği ve OpenAPI'deki **69 REST ucunun tamamı** yazıldı (`98` kaynak dosya, `mvnw clean test-compile` hatasız). |
| **Altyapı & Veritabanı (`infra/`, Flyway)** | Sıradaki Adım | `infra/compose.yml` (`postgres:17-alpine`), Flyway `V1__initial_schema.sql`, Testcontainers entegrasyon testleri ve Angular servislerinin mock'tan canlı `/api/v1` uçlarına bağlanması. |

---

## Monorepo Yapısı

```text
task-management/
├── frontend/               # Angular 20.3 SPA (Signals, Standalone, SCSS, CDK, Lucide)
│   └── README.md           # Frontend kurulum, klasör yapısı ve geliştirme rehberi
├── backend/                # Java 21 + Spring Boot 4.2.0 (Clean Architecture, JPA, Security, Flyway)
│   ├── README.md           # Backend hızlı başlangıç ve katman rehberi
│   └── docs/README.md      # Backend detaylı ilerleme durumu ve API özeti
├── docs/                   # Ortak mimari ve ürün dokümantasyonu
│   ├── README.md           # Tüm dokümanların indeksi ve okuma sırası
│   ├── architecture/       # OpenAPI 3.1, ER diyagramı & SQL, RBAC matrisi, State Machine, Sequence, ADR
│   ├── analysis/           # Proje özeti, aktörler, FR/NFR ve Use Case spesifikasyonları
│   └── guides/             # Geliştirme yol haritası ve backend uygulama rehberi
├── infra/                  # PostgreSQL Docker Compose ve ortam şablonları (sıradaki aşama)
├── .gitattributes          # Windows/Linux/Docker satır sonu (LF/CRLF) standardı
└── .gitignore
```

---

## Gereksinimler

- **Node.js:** 20+ ve **npm** (Frontend için)
- **Java:** **JDK 21 LTS** (Backend için — `JAVA_HOME` JDK 21'i göstermelidir)
- **Docker Desktop:** PostgreSQL 17 ve Testcontainers çalıştırmak için

---

## Yeni Geliştirici Nereden Başlamalı?

1. **5 Dakikada Sistemi Tanı:** [docs/README.md](docs/README.md) içindeki okuma sırasını takip ederek önce `system-architecture.md`, `rbac-permission-matrix.md` ve `api-design.md` belgelerine göz at.
2. **Frontend'i Çalıştır:** Ayrıntılar için [frontend/README.md](frontend/README.md) dosyasına bak.
   ```bash
   cd frontend
   npm install
   npm start        # http://localhost:4200
   npm run build    # Production build doğrulaması
   ```
3. **Backend'i Derle ve İncele:** Ayrıntılar için [backend/README.md](backend/README.md) ve [backend/docs/README.md](backend/docs/README.md) dosyalarına bak.
   ```bash
   cd backend
   ./mvnw clean test-compile    # Windows PowerShell: .\mvnw.cmd clean test-compile
   ```
4. **Temel Mimari Kurallar (Değişmezler):**
   - **Kimlik doğrulama:** JWT / `localStorage` yok; DB destekli opaque `HttpOnly; SameSite=Lax` cookie session + `X-XSRF-TOKEN` CSRF kullanılır.
   - **Tenant & Proje İzolasyonu (`AD-01`):** Workspace `OWNER`/`ADMIN` proje listesinde metadata görür; ancak aktif proje üyesi olmadan özel görev, teslim veya proje audit içeriğine erişemez.
   - **Hata Sözleşmesi:** Tüm API ve Security (401/403) hataları RFC 9457 `application/problem+json` formatındadır (`code`, `requestId`, `errors[]`).
   - **Görev Güvenliği:** `expectedVersion` ile optimistic locking (`409 VERSION_CONFLICT`) ve kendi teslimini inceleme yasağı (`ST-05`) zorunludur.
