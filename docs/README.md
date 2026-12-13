# Dokümantasyon İndeksi

TaskFlow monorepo dokümantasyonu üç ana klasörde düzenlenmiştir.

## Yeni Geliştirici İçin Hızlı Okuma Sırası

1. [Proje Genel Bakış (Kök README)](../README.md) — Monorepo yapısı, güncel durum ve hızlı kurulum
2. [System Architecture](architecture/system-architecture.md) — Mimari kararlar (ADR), oturum/CSRF, transaction ve izolasyon
3. [RBAC Permission Matrix](architecture/rbac-permission-matrix.md) — Platform, Workspace ve Project rolleri ile 17 proje ayarı
4. [API Design](architecture/api-design.md) & [OpenAPI 3.1](architecture/api-design/openapi.yaml) — 69 endpoint, DTO ve RFC 9457 hata sözleşmesi
5. Uygulama detayları: [Frontend README](../frontend/README.md) · [Backend README](../backend/README.md) · [Backend İlerleme Durumu](../backend/docs/README.md)

---

## 1. Mimari & Teknik Kontratlar (`docs/architecture/`)
Kod ile birlikte yaşayan, frontend ve backend arasında ortak sözleşme niteliğindeki belgeler:
- [08 — State Machine Diagrams](architecture/state-machine-diagrams.md)
- [09 — RBAC Permission Matrix](architecture/rbac-permission-matrix.md)
- [10 — ER Diagram](architecture/er-diagram.md) ([SQL Taslağı](architecture/er-diagram/schema-draft.sql))
- [11 — Class Diagram](architecture/class-diagram.md)
- [12 — Sequence Diagrams](architecture/sequence-diagrams.md)
- [13 — System Architecture](architecture/system-architecture.md)
- [14 — API Design](architecture/api-design.md) ([OpenAPI 3.1](architecture/api-design/openapi.yaml) · [Kabul Testleri](architecture/api-design/acceptance-tests.md))

## 2. İş Analizi & Gereksinimler (`docs/analysis/`)
- [01 — Project Overview](analysis/project-overview.md)
- [02 — Actor Definitions](analysis/actor-definitions.md)
- [03 — Functional Requirements](analysis/functional-requirements.md)
- [04 — Non-Functional Requirements](analysis/non-functional-requirements.md)
- [05 — Use Case Diagrams](analysis/use-case-diagrams.md)
- [06 — Use Case Specifications](analysis/use-case-specifications.md)
- [07 — Activity Diagrams](analysis/activity-diagrams.md)

## 3. Uygulama Rehberleri (`docs/guides/`)
- [15 — Development Roadmap](guides/development-roadmap.md)
- [16 — Backend Implementation Guide](guides/backend-implementation-guide.md)
