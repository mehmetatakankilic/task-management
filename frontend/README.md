# TaskFlow — Multi-Tenant Proje ve Görev Yönetim Platformu

**Platform → Workspace → Project → Task** hiyerarşisine sahip, kapsam bazlı yetkilendirme (**Scoped RBAC**) ve projeye özel yapılandırılabilir iş akışı kuralları sunan modern **Angular 20.3** frontend uygulaması.

## Öne Çıkan Özellikler

- **Multi-Tenant Kapsam Mimarisi:** Tek kullanıcı hesabıyla birden fazla Workspace ve projede farklı roller (`OWNER`, `ADMIN`, `MEMBER`, `PROJECT_ADMIN`, `PROJECT_MANAGER`, `TECH_LEAD`, `DEVELOPER`, `VIEWER`).
- **Projeye Özel Yapılandırma (`ProjectSettings`):** Her proje için 17 bağımsız yetki ve iş akışı kuralı (onay zorunluluğu, teslim notu, branch/MR zorunluluğu, görev üstlenme/bırakma, teknik lider yetkileri).
- **Kontrollü Görev Yaşam Döngüsü:** `TODO → IN_PROGRESS → IN_REVIEW → DONE` akışı, `claim / start / release / submit / approve / request-revision` komutları, `version` tabanlı optimistic locking ve kendi teslimini onaylama yasağı (`ST-05`).
- **OpenAPI 3.1 & RFC 9457 Hazırlığı:** Same-origin `/api` dev proxy (`proxy.conf.json`), `X-XSRF-TOKEN` CSRF interceptor, `ProblemDetail` hata eşleyici ve `PageResponse<T>` sayfalama altyapısı.
- **Tasarım Sistemi:** Minimalist kurumsal Light & Dark Mode, responsive kırılımlar (`360px / 768px / 1440px`), tüm bileşenlerde ayrı `.ts / .html / .scss` mimarisi.

## Teknoloji Yığını

- **Frontend:** Angular 20.3 (Standalone Components, Signals, Lazy Loading), TypeScript 5.9, SCSS, Angular CDK, Reactive Forms, RxJS, `lucide-angular`
- **Planlanan Backend:** Java Spring Boot (Modular Monolith) + PostgreSQL (`docs/10–14`)

## Kurulum ve Çalıştırma

```bash
npm install
npm start       # http://localhost:4200 (/api istekleri proxy.conf.json ile localhost:8080'e yönlenir)
npm run build   # Production derlemesi (dist/task-management)
```

## Klasör Yapısı

```text
src/app/
├── core/
│   ├── guards/          # authGuard, platformGuard, workspaceGuard, projectGuard
│   ├── http/            # CsrfService, csrfInterceptor, ApiErrorService, problemDetailInterceptor
│   ├── models/          # OpenAPI 3.1 uyumlu domain modelleri, enum'lar, PageResponse, ProblemDetail
│   └── services/        # AuthService, PermissionService, WorkspaceStoreService, LayoutService, ThemeService
├── layouts/
│   ├── auth-layout/     # Kimlik doğrulama ve davet ekranları layout'u
│   ├── platform-layout/ # Platform operasyon kapsamı
│   ├── workspace-layout/# Workspace kapsamı + Workspace Switcher
│   ├── project-layout/  # Proje kapsamı
│   ├── components/      # Ortak Sidebar ve Navbar
│   └── shell.scss       # Ortak uygulama kabuğu stilleri
├── shared/components/   # ConfirmDialog, Pagination
├── mocks/               # Geliştirme için çoklu Workspace/Proje örnek verileri
└── features/
    ├── auth/            # login, register, verify-email, forgot-password, accept-invitation
    ├── platform/        # platform-dashboard, platform-accounts (suspend/restore)
    ├── workspace/       # create, settings (sahiplik devri, ayrılma)
    ├── dashboard/       # Workspace genel bakış
    ├── members/         # Workspace üyeleri
    ├── invitations/     # Workspace & Proje davet yönetimi
    ├── projects/        # projects-list, project-create, project-detail, project-members, project-settings
    ├── tasks/           # board (Kanban), my-tasks, pages (admin-tasks, task-detail, global-my-tasks)
    ├── reviews/         # Onay ve revizyon merkezi
    ├── audit/           # Denetim / aktivite geçmişi
    └── profile/         # Kullanıcı profili ve aktif üyelikler
```

## Mimari ve Spesifikasyon Dokümanları (`docs/`)

| Doküman | İçerik |
|---|---|
| `docs/01-project-overview.md` | Ürün vizyonu, kapsam ve MVP sınırları |
| `docs/02-actor-definitions.md` | Aktörler ve kapsam bazlı rol tanımları |
| `docs/03-functional-requirements.md` | İşlevsel gereksinimler (`FR-001..045`) |
| `docs/04-non-functional-requirements.md` | Güvenlik, erişilebilirlik (WCAG 2.2 AA) ve performans (`NFR-001..034`) |
| `docs/05-use-case-diagrams.md` & `06-*` | Use case diyagramları ve ayrıntılı senaryolar |
| `docs/07-activity-diagrams.md` & `08-*` | Aktivite akışları ve durum makineleri (`SM-G01..06`) |
| `docs/09-rbac-permission-matrix.md` | Scoped RBAC yetki matrisi ve 17 proje ayarı |
| `docs/10-er-diagram.md` & `10-er-diagram/` | Veritabanı ER diyagramları ve `schema-draft.sql` |
| `docs/11-class-diagram.md` | Domain entity sınıfları ve enum'lar |
| `docs/12-sequence-diagrams.md` & `12-*/` | Uçtan uca sequence diyagramları (oturum, claim race, teslim, onay) |
| `docs/13-system-architecture.md` | Multi-tenant Modular Monolith sistem mimarisi |
| `docs/14-api-design.md` & `openapi.yaml` | 69 REST endpoint, RFC 9457 hata formatı ve 32 kabul testi |
| `docs/15-development-roadmap.md` | `P00–P09` geliştirme yol haritası ve Definition of Done |
