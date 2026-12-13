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
- **Backend:** Java 21 + Spring Boot 4.2.0 (`../backend/README.md`) + PostgreSQL 17 *(Frontend şu an mock veriyle çalışır; `/api` proxy, CSRF ve RFC 9457 interceptor'ları gerçek API entegrasyonuna hazırdır)*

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

## Mimari ve Spesifikasyon Dokümanları (`../docs/`)

Tüm teknik dokümanlar monorepo kökündeki [`docs/`](../docs/README.md) klasöründe yer alır:
- **Mimari & Kontratlar:** `docs/architecture/` (`api-design.md`, `api-design/openapi.yaml`, `er-diagram.md`, `rbac-permission-matrix.md`, `state-machine-diagrams.md`, `sequence-diagrams.md`, `system-architecture.md`, `class-diagram.md`)
- **İş Analizi:** `docs/analysis/` (`project-overview.md`, `actor-definitions.md`, `functional-requirements.md`, `non-functional-requirements.md`, `use-case-diagrams.md`, `use-case-specifications.md`, `activity-diagrams.md`)
- **Uygulama Rehberleri:** `docs/guides/` (`development-roadmap.md`, `backend-implementation-guide.md`)
