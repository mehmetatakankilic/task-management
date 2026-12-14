# TaskFlow — Frontend (Angular 20.3)

TaskFlow platformunun **Angular 20.3** ile yazılmış tek sayfa uygulamasıdır (SPA). Mock veri kullanmaz; tüm ekranlar Spring Boot backend'inin gerçek `/api/v1` uçlarına bağlıdır.

---

## Teknoloji Yığını

Angular 20.3 (Standalone Components, Signals, Lazy Loading) · TypeScript 5.9 · SCSS · Angular CDK · Reactive Forms · RxJS · `lucide-angular`

---

## Kurulum ve Çalıştırma

> Önce backend'in `http://localhost:8080` üzerinde çalışıyor olması gerekir. Bkz. [backend/README.md](../backend/README.md).

```bash
npm install
npm start        # ng serve → http://localhost:4200
npm run build    # Production derlemesi → dist/task-management
```

`npm start`, [proxy.conf.json](proxy.conf.json) üzerinden tüm `/api` isteklerini `http://localhost:8080` adresine yönlendirir. Bu sayede tarayıcı açısından istekler aynı origin'den gider ve cookie + CSRF sorunsuz çalışır.

Giriş için test hesapları: [backend/docs/dev-test-accounts.md](../backend/docs/dev-test-accounts.md)

---

## Klasör Yapısı

```text
src/app/
├── core/
│   ├── api/             # Backend uçlarını saran typed HTTP servisleri (8 servis, 69 uç)
│   ├── guards/          # authGuard, platformGuard, workspaceGuard, projectGuard
│   ├── http/            # csrfInterceptor, problemDetailInterceptor, CsrfService, ApiErrorService
│   ├── models/          # OpenAPI 3.1 ile uyumlu modeller, enum'lar, PageResponse, ProblemDetail
│   └── services/        # AuthService, ApiSyncService, WorkspaceStoreService, PermissionService, ThemeService, LayoutService
├── layouts/
│   ├── auth-layout/     # Giriş, kayıt ve davet ekranları
│   ├── platform-layout/ # Platform yöneticisi kapsamı
│   ├── workspace-layout/# Workspace kapsamı + Workspace Switcher
│   ├── project-layout/  # Proje kapsamı
│   └── components/      # Ortak Sidebar ve Navbar
├── shared/components/   # ConfirmDialog, Pagination
└── features/
    ├── auth/            # login, register, verify-email, forgot-password, accept-invitation
    ├── platform/        # Platform dashboard ve hesap yönetimi (suspend/restore)
    ├── workspace/       # Workspace oluşturma ve ayarlar
    ├── dashboard/       # Workspace genel bakış
    ├── members/         # Workspace üyeleri
    ├── invitations/     # Workspace ve proje davetleri
    ├── projects/        # Liste, oluşturma, detay, üyeler, 17 proje ayarı
    ├── tasks/           # Kanban board, görevlerim, görev detay, yönetici görev listesi
    ├── reviews/         # İnceleme merkezi (onay / revizyon)
    ├── audit/           # Aktivite geçmişi
    └── profile/         # Kullanıcı profili ve üyelikler
```

---

## Veri Akışı

```mermaid
flowchart LR
    C["Component"] --> A["core/api/*ApiService"]
    A --> I["csrfInterceptor + problemDetailInterceptor"]
    I --> P["/api proxy"]
    P --> B["Spring Boot :8080"]
    G["Route Guard"] --> S["ApiSyncService"]
    S --> A
    S --> W["WorkspaceStoreService (Signals)"]
    W --> C
```

| Parça | Görevi |
|---|---|
| **`core/api/*ApiService`** | Her backend modülü için tek bir servis. Sadece HTTP çağrısı yapar, iş kuralı içermez. |
| **`ApiSyncService`** | API yanıtlarını alıp `WorkspaceStoreService` içindeki signal'lara yazar (workspace, proje, görev, üye, davet, audit). |
| **`WorkspaceStoreService`** | Ekranların okuduğu tek durum kaynağı (Signals). |
| **Route Guard'ları** | Sayfaya girmeden önce oturumu ve yetkiyi kontrol eder, ilgili kapsamın verisini senkronize eder. |
| **`app.config.ts`** | Uygulama açılışında `bootstrapSession()` ile mevcut oturumu yükler. |

---

## Güvenlik ve Hata Yönetimi

- **Oturum:** Token saklanmaz. Backend'in koyduğu `HttpOnly` session cookie'si tarayıcı tarafından otomatik gönderilir.
- **CSRF:** `csrfInterceptor`, `XSRF-TOKEN` cookie'sini okuyup her değiştirici istekte (`POST/PUT/PATCH/DELETE`) `X-XSRF-TOKEN` başlığına ekler.
- **Hatalar:** `problemDetailInterceptor` RFC 9457 `ProblemDetail` yanıtlarını kullanıcıya gösterilecek mesaja çevirir. Açılışta oturum yokken gelen `GET /auth/session` 401 yanıtı sessizce yok sayılır.
- **Yetki:** UI'daki buton gizleme sadece kullanıcı deneyimi içindir; asıl yetki kontrolü backend'dedir.

---

## Kod Kuralları

- Her bileşen ayrı `.ts / .html / .scss` dosyalarından oluşur.
- Bileşenler doğrudan `HttpClient` kullanmaz, `core/api/` servislerini çağırır.
- Durum Signals ile tutulur. Yeni bir veri türü eklenirken önce `core/models/`, sonra `core/api/`, sonra `ApiSyncService` güncellenir.
- Tasarım: Light/Dark tema, responsive kırılımlar `360px / 768px / 1440px`.

---

## İlgili Dokümanlar

- [Kök README](../README.md) · [Doküman İndeksi](../docs/README.md)
- [API Design](../docs/architecture/api-design.md) · [OpenAPI 3.1](../docs/architecture/api-design/openapi.yaml)
- [RBAC Yetki Matrisi](../docs/architecture/rbac-permission-matrix.md)
