# TaskFlow — Backend (Spring Boot / Java 21)

TaskFlow platformunun **Java 21 LTS** ve **Spring Boot 4.2.0** ile yazılmış REST API ve iş kuralları katmanıdır.

- Modül bazlı ilerleme ve endpoint özeti: [docs/README.md](docs/README.md)
- Test hesapları ve QA senaryoları: [docs/dev-test-accounts.md](docs/dev-test-accounts.md)
- Otomatik test rehberi (Unit / Integration): [docs/testing-guide.md](docs/testing-guide.md)

---

## Gereksinimler

- **JDK 21 LTS** (ör. Eclipse Temurin 21). Java 17 ile çalıştırılırsa `UnsupportedClassVersionError` alınır.
- **PostgreSQL 14+** ve içinde boş bir `task_management` veritabanı.
- **Maven Wrapper** depoda hazırdır (`./mvnw` / `.\mvnw.cmd`); ayrıca Maven kurmaya gerek yok.
- **Docker** (opsiyonel): Yalnızca Testcontainers entegrasyon testleri için.

---

## Yapılandırma (Ortam Değişkenleri)

Şifreler koda yazılmaz; [application.yml](src/main/resources/application.yml) değerleri ortam değişkenlerinden okur:

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `DB_URL` | `jdbc:postgresql://localhost:5432/task_management` | JDBC bağlantı adresi |
| `DB_USERNAME` | `taskflow` | Yerel kurulumda genellikle `postgres` |
| `DB_PASSWORD` | *(boş)* | PostgreSQL şifren |
| `SERVER_PORT` | `8080` | HTTP portu |

---

## Çalıştırma

```powershell
# Windows PowerShell — backend/ klasöründe
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot'   # kendi JDK 21 yolun
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
$env:DB_USERNAME = 'postgres'
$env:DB_PASSWORD = 'POSTGRES_SIFREN'
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

```bash
# macOS / Linux
export DB_USERNAME=postgres DB_PASSWORD=POSTGRES_SIFREN
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

Açılışta sırasıyla şunlar olur:

1. **Flyway** `db/migration/V1__initial_schema.sql` dosyasını uygular (ilk açılışta 15 tablo oluşur).
2. **Hibernate** `ddl-auto: validate` ile `@Entity` sınıflarının tablolarla birebir uyuştuğunu kontrol eder.
3. **`DevDataSeeder`** (sadece `dev` profili) test hesaplarını ve örnek verileri ekler. Veri zaten varsa atlar.
4. Uygulama `http://localhost:8080` üzerinde hazır olur.

Sadece derleme kontrolü için: `.\mvnw.cmd clean test-compile`

### Sık Karşılaşılan Hatalar

| Hata | Sebep | Çözüm |
|---|---|---|
| `UnsupportedClassVersionError ... 65.0 ... 61.0` | Terminal Java 17 kullanıyor | `JAVA_HOME`'u JDK 21'e ayarla |
| `password authentication failed for user "taskflow"` | `DB_USERNAME` tanımlı değil | `$env:DB_USERNAME = 'postgres'` |
| `database "task_management" does not exist` | Veritabanı oluşturulmamış | PostgreSQL'de boş `task_management` veritabanı oluştur |
| `Port 8080 was already in use` | Eski backend hâlâ açık | Eski terminalde `Ctrl+C` |

> **E-posta:** Gerçek mail gönderimi henüz yok. Doğrulama, şifre sıfırlama ve davet token'ları backend terminaline log olarak yazılır (`LoggingAuthMailAdapter`, `LoggingInvitationMailAdapter`).

---

## Clean Architecture Paket Yapısı

Bağımlılık yönü tek yönlüdür: **`api → application → domain ← infrastructure`**

```text
src/main/java/com/mehmetatakankilic/taskmanagement/
├── api/             # REST Controller'lar (/api/v1/**) ve @Valid DTO'lar. Repository çağırmaz.
├── application/     # @Service use case'leri, @Transactional sınırları, RBAC motoru, outbound port'lar
├── domain/          # Saf Java enum'ları ve iş kuralları (Spring/JPA bağımlılığı yok)
├── infrastructure/
│   ├── persistence/ # JPA @Entity, JpaRepository, DevDataSeeder
│   └── security/    # SecurityConfig, SessionAuthenticationFilter, mail adapter'ları
└── shared/          # RFC 9457 hata altyapısı, PageResponse<T>, RequestIdFilter, UTC Clock
```

### Tasarım Kuralları

- **Repository ve port'lar `interface`**, application servisleri somut `@Service` sınıflarıdır (`XxxServiceImpl` kalabalığı yok).
- **UUID primary key** uygulamada üretilir (`@GeneratedValue` yok). İlişkiler `open-in-view: false` ile uyumlu olması için `UUID` foreign key olarak tutulur.
- **Kimlik doğrulama:** `SessionAuthenticationFilter` her istekte session cookie'sinin SHA-256 özetini `user_sessions` tablosunda ve kullanıcının `ACTIVE` olduğunu doğrular.
- **Yetkilendirme:** `AuthorizationService` varsayılan ret ilkesiyle çalışır. Erişimi olmayan tenant/proje kaynaklarında bilgi sızmasın diye `404`, bilinen kapsamda yetkisiz işlemde `403` döner.
- **Şema değişikliği:** Mevcut migration dosyaları değiştirilmez; her değişiklik yeni bir `V2__...sql` dosyasıyla yapılır.

---

## İlgili Dokümanlar

- [Backend İlerleme ve Modül Özeti](docs/README.md)
- [Dev Test Hesapları](docs/dev-test-accounts.md)
- [OpenAPI 3.1 Sözleşmesi](../docs/architecture/api-design/openapi.yaml)
- [RBAC Yetki Matrisi](../docs/architecture/rbac-permission-matrix.md)
- [ER Diyagramı](../docs/architecture/er-diagram.md)
- [Backend Uygulama Rehberi](../docs/guides/backend-implementation-guide.md)
