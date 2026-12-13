# TaskFlow — Backend (Spring Boot / Java 21)

TaskFlow platformunun **Java 21 LTS** ve **Spring Boot 4.2.0** tabanlı REST API ve iş kuralları katmanıdır.

Detaylı ilerleme tablosu, faz durumu ve kalan veritabanı/test adımları için [docs/README.md](docs/README.md) dosyasına bakın.

---

## Gereksinimler

- **JDK 21 LTS** (örn. Eclipse Temurin 21)
- **Maven Wrapper:** Depoda hazır gelir (`./mvnw` / `.\mvnw.cmd`), harici Maven kurulumu gerekmez.
- **Docker:** PostgreSQL 17 ve Testcontainers entegrasyon testleri için.

---

## Hızlı Komutlar

```powershell
# Windows PowerShell (JDK 21 aktifken)
.\mvnw.cmd clean test-compile
```

```bash
# macOS / Linux
./mvnw clean test-compile
```

> **Not:** `application.yml` içinde `ddl-auto: validate` ve Flyway etkindir. Uygulamayı ayağa kaldırmak (`spring-boot:run`) veya `@SpringBootTest` çalıştırmak için PostgreSQL 17 ve `V1__initial_schema.sql` migration adımı tamamlanmalıdır.

---

## Clean Architecture Paket Yapısı

Bağımlılık yönü tek yönlüdür: **`api → application → domain ← infrastructure`**.

```text
src/main/java/com/mehmetatakankilic/taskmanagement/
├── TaskManagementApplication.java
├── api/             # REST Controller'lar (/api/v1/**) ve @Valid DTO'lar (Repository çağırmaz)
├── application/     # @Service use case'leri, @Transactional sınırlar, RBAC motoru ve outbound portlar
├── domain/          # Saf Java enum'ları ve iş kuralları (Spring/JPA bağımlılığı yok)
├── infrastructure/  # JPA @Entity sınıfları, Spring Data JpaRepository'ler, Security & Mail adapter'ları
└── shared/          # RFC 9457 ProblemDetail, PageResponse<T>, RequestIdFilter, UTC Clock
```

### Temel Tasarım Kuralları
- **Repository & Port'lar `interface`**, **Application Service'ler somut `@Service`** sınıflarıdır (gereksiz `XxxServiceImpl` kalabalığı yoktur).
- **UUID Primary Key** uygulama tarafında üretilir (`@GeneratedValue` kullanılmaz); ilişkiler `open-in-view: false` ile uyumlu olacak şekilde `UUID` foreign key olarak tutulur.
- **Kimlik Doğrulama:** `SessionAuthenticationFilter` her istekte `HttpOnly` oturum cookie'sinin SHA-256 özetini `user_sessions` tablosunda ve kullanıcının `ACTIVE` durumunu doğrular.
- **Yetkilendirme:** `AuthorizationService` varsayılan ret ilkesiyle çalışır; yetkisiz özel tenant/proje kaynaklarında bilgi sızıntısını önlemek için `404`, bilinen kapsamda yetkisiz işlemde `403` döner.

---

## İlgili Dokümanlar
- [Backend İlerleme ve Modül Özeti](docs/README.md)
- [OpenAPI 3.1 Sözleşmesi](../docs/architecture/api-design/openapi.yaml)
- [RBAC Yetki Matrisi](../docs/architecture/rbac-permission-matrix.md)
- [ER Şeması ve SQL Taslağı](../docs/architecture/er-diagram/schema-draft.sql)
- [Backend Uygulama Rehberi](../docs/guides/backend-implementation-guide.md)
