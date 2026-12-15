# Dokümantasyon İndeksi

TaskFlow dokümantasyonu üç klasörde toplanır: **analiz** (ne yapıyoruz), **mimari** (nasıl yapıyoruz) ve **rehberler** (nasıl geliştiriyoruz).

## Yeni Geliştirici İçin Okuma Sırası

1. [Kök README](../README.md) ve [Genel Sonuç & Çalışma Mantığı](../sonuc.md) — Projeyi sıfırdan anlama ve hızlı kurulum
2. [System Architecture](architecture/system-architecture.md) — Mimari kararlar (ADR), oturum/CSRF, transaction ve izolasyon
3. [RBAC Permission Matrix](architecture/rbac-permission-matrix.md) — Platform, Workspace ve Project rolleri ile 17 proje ayarı
4. [API Design](architecture/api-design.md) ve [OpenAPI 3.1](architecture/api-design/openapi.yaml) — 69 endpoint, DTO'lar ve RFC 9457 hata sözleşmesi
5. Uygulama: [Frontend README](../frontend/README.md) · [Backend README](../backend/README.md) · [Backend İlerleme](../backend/docs/README.md)
6. Test & QA: [Dev Test Hesapları](../backend/docs/dev-test-accounts.md) · [Test Rehberi (52 Unit)](../backend/docs/testing-guide.md) · [Postman QA Paketi (100 Assertion)](postman/taskflow.postman_collection.json)

---

## 1. İş Analizi ve Gereksinimler (`analysis/`)

| # | Doküman | İçerik |
|---|---|---|
| 01 | [Project Overview](analysis/project-overview.md) | Ürün vizyonu, kapsam, hiyerarşi |
| 02 | [Actor Definitions](analysis/actor-definitions.md) | Kullanıcı tipleri ve rolleri |
| 03 | [Functional Requirements](analysis/functional-requirements.md) | `FR-xxx` gereksinimleri |
| 04 | [Non-Functional Requirements](analysis/non-functional-requirements.md) | Güvenlik, performans, erişilebilirlik |
| 05 | [Use Case Diagrams](analysis/use-case-diagrams.md) | Aktör–kullanım senaryosu ilişkileri |
| 06 | [Use Case Specifications](analysis/use-case-specifications.md) | Senaryoların adım adım akışları |
| 07 | [Activity Diagrams](analysis/activity-diagrams.md) | İş akışı diyagramları |

## 2. Mimari ve Teknik Sözleşmeler (`architecture/`)

Frontend ile backend arasındaki ortak sözleşmelerdir; kod değiştikçe güncel tutulmalıdır.

| # | Doküman | İçerik |
|---|---|---|
| 08 | [State Machine Diagrams](architecture/state-machine-diagrams.md) | Görev, teslim, davet ve üyelik durumları |
| 09 | [RBAC Permission Matrix](architecture/rbac-permission-matrix.md) | Rol × işlem yetki tablosu |
| 10 | [ER Diagram](architecture/er-diagram.md) | 15 tablo ([SQL taslağı](architecture/er-diagram/schema-draft.sql)) |
| 11 | [Class Diagram](architecture/class-diagram.md) | Katman ve sınıf ilişkileri |
| 12 | [Sequence Diagrams](architecture/sequence-diagrams.md) | Kritik akışların istek sırası |
| 13 | [System Architecture](architecture/system-architecture.md) | ADR'ler, güvenlik, deploy topolojisi |
| 14 | [API Design](architecture/api-design.md) | Endpoint kataloğu ([OpenAPI 3.1](architecture/api-design/openapi.yaml) · [Kabul Testleri](architecture/api-design/acceptance-tests.md)) |

> Çalışan veritabanı şemasının asıl kaynağı Flyway dosyalarıdır: [V1__initial_schema.sql](../backend/src/main/resources/db/migration/V1__initial_schema.sql) ve [V2__single_active_workspace_owner.sql](../backend/src/main/resources/db/migration/V2__single_active_workspace_owner.sql). `schema-draft.sql` tasarım aşamasındaki taslaktır.

## 3. Uygulama Rehberleri (`guides/`)

| # | Doküman | İçerik |
|---|---|---|
| 15 | [Development Roadmap](guides/development-roadmap.md) | Faz planı (`P00`–`P07`) |
| 16 | [Backend Implementation Guide](guides/backend-implementation-guide.md) | Paket yapısı, kodlama kuralları, faz detayları |

## 4. Otomatik API Test Paketi (`postman/`)

- [TaskFlow — Full Automated QA & Security Suite](postman/taskflow.postman_collection.json) — 9 klasör, 58 istek, 100 otomatik assertion (Cookie + CSRF, `AD-01`, `ST-05`, `409 VERSION_CONFLICT`, 2. proje & dış davet politikası, Suspend/Restore, Audit).
