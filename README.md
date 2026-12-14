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
└── .gitignoreAtakan, Java Spring Boot ile geliştirdiğin projede test süreçlerini tek başına yönetiyorsan, her endpoint'i Postman üzerinden manuel olarak test etmek yerine **otomatik bir test altyapısı** kurmanı öneririm.

Daha önce Python FastAPI ile asenkron testler yazdıysan Spring Boot tarafında da benzer bir yapı oluşturabilirsin. Hatta veri tabanı, yetkilendirme, API ve iş kurallarını kapsayan kurumsal bir test altyapısı geliştirebilirsin.

## **1. Kullanacağımız test teknolojileri**

| Teknoloji      | Kullanım amacı                                   |
| -------------- | ------------------------------------------------ |
| JUnit 5        | Test senaryoları yazmak ve çalıştırmak           |
| Mockito        | Bağımlılıkları taklit etmek                      |
| MockMvc        | REST API endpoint'lerini test etmek              |
| AssertJ        | Test sonuçlarını doğrulamak                      |
| Testcontainers | Gerçek PostgreSQL ortamında test yapmak          |
| JaCoCo         | Kodun ne kadarının test edildiğini ölçmek        |
| REST Assured   | HTTP üzerinden API testleri yapmak               |
| Jenkins        | Testleri pipeline üzerinden otomatik çalıştırmak |
| Playwright     | Angular arayüzünü uçtan uca test etmek           |
| k6             | Performans ve yük testleri yapmak                |

Bunların tamamını aynı anda kullanmamız gerekmiyor. İlk aşamada JUnit, Mockito, MockMvc ve Testcontainers yeterli olacaktır.

## **2. FastAPI ile Spring Boot test karşılaştırması**

| Python / FastAPI  | Java / Spring Boot                                       |
| ----------------- | -------------------------------------------------------- |
| pytest            | JUnit                                                    |
| pytest-asyncio    | Asenkron yapıya göre JUnit, Awaitility veya Reactor Test |
| HTTPX AsyncClient | WebTestClient veya REST Assured                          |
| TestClient        | MockMvc                                                  |
| unittest.mock     | Mockito                                                  |
| pytest fixtures   | @BeforeEach                                              |
| pytest-cov        | JaCoCo                                                   |
| conftest.py       | TestConfiguration                                        |

Spring Boot projen klasik Spring MVC kullanıyorsa asenkron test yazmak zorunda değilsin. WebFlux kullanıyorsan WebTestClient ve StepVerifier tercih edebiliriz.

## **3. Test mimarimiz nasıl olacak?**

Test Pyramid — önerilen test stratejisi

Unit Test

Yaklaşık %70

Integration Test

Yaklaşık %20

End-to-End Test

Yaklaşık %10

Oranlar başlangıç önerisidir, zorunlu bir standart değildir.

### **Unit Test**

Bir sınıfı veya metodu diğer bağımlılıklardan izole ederek test edeceğiz.

Örneğin bir görev oluşturulurken proje mevcut mu, kullanıcının yetkisi var mı, görev başlığı boş mu gibi iş kurallarını test edeceğiz.

### **Integration Test**

Sistemdeki bileşenlerin birlikte çalışmasını test edeceğiz.

Controller → Service → Repository → PostgreSQL

Gerçekten veri tabanına kayıt yapılıyor mu, ilişkiler doğru kuruluyor mu, API doğru HTTP durum kodunu döndürüyor mu gibi kontroller yapacağız.

### **End-to-End Test**

Kullanıcının sistemi baştan sona kullanmasını test edeceğiz.

Örneğin Angular arayüzünden giriş yapacak, proje oluşturacak, geliştirici ekleyecek, görev atayacak ve görevi tamamlayacak.

## **4. Proje klasör yapısı**

Spring Boot tarafında şöyle bir test organizasyonu kurabiliriz:

&#x20;**src**

&#x20;main

&#x20;test

&#x20;java/com/taskmanagement

&#x20;unit

TaskServiceTest.java

ProjectServiceTest.java

UserServiceTest.java

&#x20;integration

TaskControllerIT.java

ProjectRepositoryIT.java

AuthControllerIT.java

&#x20;security

RolePermissionTest.java

JwtAuthenticationTest.java

&#x20;config

TestContainerConfig.java

&#x20;fixtures

TestDataFactory.java

&#x20;resources

&#x20;application-test.yml

Bu yapıyı örnek olarak geliştiriyor olduğun Jira benzeri görev yönetim projesi üzerinden hazırladım.

## **5. İlk testimizi yazalım**

Maven kullanıyorsan `pom.xml` içerisinde öncelikle şu bağımlılığı kontrol etmelisin:

```
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-test</artifactId>
    <scope>test</scope>
</dependency>
```

Bu bağımlılık temel test araçlarının büyük bölümünü sağlar.

Örnek bir `TaskServiceTest.java` dosyası:

```
@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @InjectMocks
    private TaskService taskService;

    @Test
    void shouldReturnTaskWhenTaskExists() {

        // Arrange
        Task task = new Task();
        task.setId(1L);
        task.setTitle("Backend geliştirme");

        when(taskRepository.findById(1L))
                .thenReturn(Optional.of(task));

        // Act
        Task result = taskService.getTaskById(1L);

        // Assert
        assertEquals("Backend geliştirme", result.getTitle());

        verify(taskRepository).findById(1L);
    }
}
```

Burada **AAA (Arrange, Act, Assert)** test yaklaşımını kullanıyoruz.

- **Arrange:** Test verilerini ve bağımlılıkları hazırla.
- **Act:** Test etmek istediğin metodu çalıştır.
- **Assert:** Dönen sonucu beklenen değerle karşılaştır.

Bu test gerçek PostgreSQL veri tabanına bağlanmaz. Sadece ilgili iş mantığını kontrol eder. Sınıf ve metot isimlerini kendi projenin yapısına göre uyarlamamız gerekir.

Testleri terminal üzerinden çalıştırmak için:

```
.\mvnw.cmd test
```

Belirli bir test sınıfını çalıştırmak için:

```
.\mvnw.cmd "-Dtest=TaskServiceTest" test
```

## **6. Test senaryolarını nasıl yöneteceğiz?**

Bence tek başına test yaparken en önemli konu test senaryolarını kayıt altına almak.

Örneğin görev yönetim projen için:

| Test ID  | Senaryo                              | Beklenen sonuç      |
| -------- | ------------------------------------ | ------------------- |
| AUTH-001 | Doğru bilgilerle giriş               | 200 OK              |
| AUTH-002 | Yanlış şifreyle giriş                | 401 Unauthorized    |
| AUTH-003 | Geçersiz JWT                         | 401 Unauthorized    |
| PRJ-001  | Proje oluşturma                      | 201 Created         |
| PRJ-002  | Yetkisiz proje oluşturma             | 403 Forbidden       |
| TASK-001 | Görev oluşturma                      | 201 Created         |
| TASK-002 | Boş başlıkla görev oluşturma         | 400 Bad Request     |
| TASK-003 | Olmayan görevi görüntüleme           | 404 Not Found       |
| TASK-004 | Görevi geliştiriciye atama           | Başarılı            |
| TASK-005 | Görev durumunu değiştirme            | Başarılı            |
| SEC-001  | Başka workspace verisine erişme      | Erişim engellenmeli |
| SEC-002  | Developer'ın yönetici işlemi yapması | 403 Forbidden       |

Bunlar örnek beklentiler; gerçek HTTP durum kodlarını API sözleşmene göre belirleyeceğiz.

Özellikle workspace, proje yöneticisi ve developer rollerinin bulunduğu bir uygulamada **yetkilendirme testlerine öncelik vermeliyiz.** Bir workspace içerisindeki geliştiricinin başka bir workspace'e ait verilere erişemediğini mutlaka doğrulamalıyız.

## **7. Jenkins ile otomatik test süreci**

İlerleyen aşamada her kod gönderiminde testlerin otomatik çalışmasını sağlayabiliriz.

**Developer Push**

GitHub / GitLab

**Jenkins Pipeline**

Otomatik tetikleme

**Build**

Maven compile

**Unit Tests**

JUnit + Mockito

**Integration Tests**

Testcontainers + PostgreSQL

**Quality Report**

JaCoCo + JUnit Reports

**Test başarılı**

Deployment devam eder

**Test başarısız**

Pipeline durdurulur

Böylece her geliştirmeden sonra bütün sistemi manuel olarak kontrol etmek zorunda kalmazsın.

## **8. Adım adım çalışma planımız**

## **Test geliştirme yol haritası**

0/19

**Aşama 1 — Test altyapısı**

Mevcut backend mimarisini inceleme

Maven test bağımlılıklarını ekleme

Test klasörlerini oluşturma

Test senaryolarını belirleme

**Aşama 2 — Unit Test**

Authentication Service testleri

Workspace Service testleri

Project Service testleri

Task Service testleri

**Aşama 3 — Integration Test**

Testcontainers kurulumu

PostgreSQL repository testleri

REST API endpoint testleri

JWT ve rol bazlı yetkilendirme testleri

**Aşama 4 — End-to-End Test**

Playwright kurulumu

Kullanıcı giriş senaryoları

Proje ve görev yönetimi senaryoları

**Aşama 5 — CI/CD ve kalite**

JaCoCo raporlarının oluşturulması

Jenkins Pipeline entegrasyonu

Otomatik test raporları

Performans testleri

&#x20;Markdown olarak kopyala

## **Şimdi nereden başlayalım?**

Doğrudan test yazmaya başlamadan önce mevcut backend mimarini inceleyelim. Bana Spring Boot projenin ana dizininde şu komutların çıktılarını gönder:

```
tree src /F
```

```
Get-Content pom.xml
```

Böylece kullandığın Spring Boot sürümünü, bağımlılıklarını, katmanlı mimarini ve mevcut test altyapını görebiliriz.

Ardından seninle birlikte gerçek proje üzerinden önce test altyapısını kurarız, sonra ilk Unit Test'imizi yazarız. Her testin neden yazıldığını, neyi kontrol ettiğini ve nasıl çalıştığını da öğrenerek ilerleriz.

Amacımız sadece çalışan bir proje geliştirmek değil, **test edilebilir, sürdürülebilir ve kurumsal ekiplerin kullanabileceği bir yazılım geliştirmek** olsun.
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
