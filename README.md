# TaskFlow — Multi-Tenant Proje ve Görev Yönetim Platformu

**Platform → Workspace → Project → Task** hiyerarşisine sahip, kapsam bazlı yetkilendirme (**Scoped RBAC**) ve projeye özel yapılandırılabilir iş akışı kuralları sunan tam yığın (Full-Stack) görev yönetim platformu.

## Monorepo Yapısı

```text
task-management/
├── frontend/     # Angular 20.3 SPA (Signals, Standalone, SCSS, CDK, Lucide)
├── backend/      # Java 21 + Spring Boot (Modular Monolith, Clean Architecture, Flyway, PostgreSQL)
├── docs/
│   ├── architecture/  # Canlı teknik kontratlar (OpenAPI 3.1, ER, RBAC, State Machine, Sequence, ADR)
│   ├── analysis/      # İş analizi, aktörler, FR/NFR ve Use Case spesifikasyonları
│   └── guides/        # Geliştirme yol haritası ve uygulama rehberleri
└── .gitignore
```

## Hızlı Başlangıç

### Frontend (Angular 20.3)
```bash
cd frontend
npm install
npm start       # http://localhost:4200 (/api -> localhost:8080 same-origin proxy)
npm run build
```

### Backend (Spring Boot / Java 21)
```bash
cd backend
./mvnw test-compile
```

## Dokümantasyon
Tüm teknik mimari, API sözleşmesi (`openapi.yaml`), veritabanı şeması ve yol haritası için [docs/README.md](docs/README.md) dosyasına bakın.
