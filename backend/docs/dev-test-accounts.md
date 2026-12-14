# Geliştirme (Dev) Test Hesapları ve QA Senaryoları

> **Uyarı:** Bu dosyadaki tüm hesaplar ve örnek veriler yalnızca Spring Boot **`dev`** profilinde (`@Profile("dev")`) çalışan [`DevDataSeeder.java`](../src/main/java/com/mehmetatakankilic/taskmanagement/infrastructure/persistence/DevDataSeeder.java) tarafından otomatik oluşturulur. Production ortamında **asla** çalışmaz.

---

## 1. Seeder'ı Çalıştırma

1. Backend terminaliniz açıksa `Ctrl+C` ile durdurun.
2. `backend/` klasöründe JDK 21 ve yerel PostgreSQL bilgilerini tanımlayıp `dev` profiliyle yeniden başlatın:
   ```powershell
   $env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot'
   $env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
   $env:DB_USERNAME = 'postgres'
   $env:DB_PASSWORD = 'POSTGRES_SIFRENIZ'
   .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
   ```
3. Loglarda şu satırı gördüğünüzde veriler hazırdır:
   ```text
   DevDataSeeder: seeded 9 @example.com accounts, 2 workspaces, 4 projects, and 14 sample tasks.
   ```
4. Seeder **idempotent** çalışır: `owner1@example.com` veritabanında zaten varsa ikinci açılışta tekrar kayıt eklemez.

---

## 2. Ortak Geliştirme Şifresi

Tüm `@example.com` test hesapları için ortak şifre:

```text
Testing12345.
```

*(Tüm hesaplar `ACTIVE` ve e-posta doğrulaması yapılmış olarak oluşturulur; doğrudan `/login` ekranından giriş yapılabilir.)*

---

## 3. Test Kullanıcıları (9 Hesap — JSON / NoSQL Görünümü)

Her kullanıcının platform rolü, bağlı olduğu şirketler (`workspaces`) ve altındaki projeler (`projects`) iç içe doküman yapısında aşağıdadır:

```json
[
  {
    "email": "admin@example.com",
    "password": "Testing12345.",
    "platformRole": "PLATFORM_ADMIN",
    "workspaces": [],
    "testPurpose": "Platform hesap yonetimi (/platform/accounts) ve RB-01 izolasyonu (sirket/proje iceriklerine erisemez)"
  },
  {
    "email": "owner1@example.com",
    "password": "Testing12345.",
    "platformRole": "USER",
    "workspaces": [
      {
        "name": "Alpha Software",
        "role": "OWNER",
        "projects": [
          { "code": "ECOM", "role": "PROJECT_ADMIN" }
        ],
        "excludedProjects": ["MOB"]
      }
    ],
    "testPurpose": "Sirket sahibi yetkileri ve AD-01 testi (MOB uyesi olmadigi icin gorevlerine erisemez)"
  },
  {
    "email": "pm1@example.com",
    "password": "Testing12345.",
    "platformRole": "USER",
    "workspaces": [
      {
        "name": "Alpha Software",
        "role": "ADMIN",
        "projects": [
          { "code": "ECOM", "role": "PROJECT_MANAGER" },
          { "code": "MOB", "role": "PROJECT_ADMIN" }
        ]
      }
    ],
    "testPurpose": "Gorev olusturma/atama, review onaylama ve MOB proje yonetimi"
  },
  {
    "email": "lead1@example.com",
    "password": "Testing12345.",
    "platformRole": "USER",
    "workspaces": [
      {
        "name": "Alpha Software",
        "role": "MEMBER",
        "projects": [
          { "code": "ECOM", "role": "TECH_LEAD" }
        ]
      }
    ],
    "testPurpose": "ECOM'da allowTechLeadReview=true ile inceleme yapma ve 17 proje ayari testi"
  },
  {
    "email": "dev1@example.com",
    "password": "Testing12345.",
    "platformRole": "USER",
    "workspaces": [
      {
        "name": "Alpha Software",
        "role": "MEMBER",
        "projects": [
          { "code": "ECOM", "role": "DEVELOPER" },
          { "code": "MOB", "role": "DEVELOPER" }
        ]
      }
    ],
    "testPurpose": "Gorev ustlenme (claim), baslatma (start), branch/PR, ilerleme notu ve teslim (submit)"
  },
  {
    "email": "dev2@example.com",
    "password": "Testing12345.",
    "platformRole": "USER",
    "workspaces": [
      {
        "name": "Alpha Software",
        "role": "MEMBER",
        "projects": [
          { "code": "ECOM", "role": "DEVELOPER" }
        ]
      },
      {
        "name": "Beta Technology",
        "role": "MEMBER",
        "projects": [
          { "code": "CRM", "role": "DEVELOPER" }
        ]
      }
    ],
    "testPurpose": "Tek hesapla 2 farkli sirket (workspace) arasinda gecis testi"
  },
  {
    "email": "viewer1@example.com",
    "password": "Testing12345.",
    "platformRole": "USER",
    "workspaces": [
      {
        "name": "Alpha Software",
        "role": "MEMBER",
        "projects": [
          { "code": "ECOM", "role": "VIEWER" }
        ]
      }
    ],
    "testPurpose": "Salt-okunur (read-only) erisim: gorev olusturamaz, duzenleyemez, teslim edemez"
  },
  {
    "email": "owner2@example.com",
    "password": "Testing12345.",
    "platformRole": "USER",
    "workspaces": [
      {
        "name": "Beta Technology",
        "role": "OWNER",
        "projects": [
          { "code": "CRM", "role": "PROJECT_ADMIN" },
          { "code": "ERP", "role": "PROJECT_ADMIN" }
        ]
      }
    ],
    "testPurpose": "Multi-tenant izolasyon testi (Alpha Software'a ait hicbir seyi goremez)"
  },
  {
    "email": "dev3@example.com",
    "password": "Testing12345.",
    "platformRole": "USER",
    "workspaces": [
      {
        "name": "Beta Technology",
        "role": "MEMBER",
        "projects": [
          { "code": "CRM", "role": "DEVELOPER" },
          { "code": "ERP", "role": "DEVELOPER" }
        ]
      }
    ],
    "testPurpose": "Beta sirketindeki gelistirici akislari"
  }
]
```

---

## 4. Oluşturulan Workspace, Proje ve Görev Özeti

### Workspace 1: **Alpha Software** (`owner1@example.com`)
- **`ECOM` — E-Commerce Platform** (`allowTechLeadReview = true`, 6 görev):
  - `ECOM-1` (`TODO`, atanmamış) — *Sepet kupon kodu dogrulama servisi* → `dev1` veya `dev2` ile **Claim** testi
  - `ECOM-2` (`TODO`, `dev1`) — *Urun filtreleme sayfasinda marka ve fiyat araligi filtresi* → `dev1` ile **Start** testi
  - `ECOM-3` (`IN_PROGRESS`, `dev1`, branch + not var) — *3D Secure odeme callback entegrasyonu* → `dev1` ile **Submit** testi
  - `ECOM-4` (`IN_REVIEW`, `dev2`, bekleyen submission var) — *Siparis ozeti PDF fatura olusturma* → `pm1` / `owner1` / `lead1` ile **Approve / Request Revision** testi
  - `ECOM-5` (`DONE`, `dev1`, `pm1` onaylı) — *Urun stok dusumu icin optimistic locking eklenmesi* → Tamamlanmış geçmiş + review görünümü
  - `ECOM-6` (`TODO`, `GENERAL`, atanmamış) — *Canliya gecis oncesi KVKK ve gizlilik metni kontrolu* → Yazılım dışı görev (`GENERAL`) testi
- **`MOB` — Mobile Application** (varsayılan 17 ayar, `owner1` **üye değil**, 3 görev):
  - `MOB-1` (`TODO`, atanmamış), `MOB-2` (`IN_PROGRESS`, `dev1`), `MOB-3` (`IN_REVIEW`, `dev1`)

### Workspace 2: **Beta Technology** (`owner2@example.com`)
- **`CRM` — CRM System** (3 görev): `CRM-1` (`TODO`), `CRM-2` (`IN_PROGRESS`, `dev2`), `CRM-3` (`IN_REVIEW`, `dev3`)
- **`ERP` — ERP System** (2 görev): `ERP-1` (`TODO`, `dev3`), `ERP-2` (`DONE`, `dev3`, `owner2` onaylı)

---

## 5. Adım Adım Kontrollü QA Test Senaryoları

Aynı anda birden fazla rolü test etmek için **Chrome'da farklı profiller** veya **Normal Pencere + Gizli Sekme** kullanabilirsiniz.

### Senaryo 1 — Multi-Tenant (Şirket) İzolasyonu
1. `owner1@example.com` ile giriş yapın → Yalnızca **Alpha Software** görünmeli (**Beta Technology** görünmemeli).
2. Gizli sekmede `owner2@example.com` ile giriş yapın → Yalnızca **Beta Technology** (`CRM`, `ERP`) görünmeli.
3. `dev2@example.com` ile giriş yapın → Workspace seçicisinde hem **Alpha Software** hem **Beta Technology** arasında sorunsuz geçiş yapılabilmeli.

### Senaryo 2 — AD-01 Gizli Proje İzolasyonu (`owner1` vs `MOB`)
1. `owner1@example.com` (Alpha `OWNER`) ile giriş yapın.
2. **Alpha Software → Projeler** ekranında `MOB` projesini listede görebilirsiniz (metadata), ancak `MOB` üyesi olmadığınız için görev panosuna veya görev detaylarına erişmeye çalıştığınızda **403 Forbidden** ile engellenmelisiniz.
3. `pm1@example.com` ile giriş yaptığınızda `MOB` içindeki 3 görevi (`MOB-1`, `MOB-2`, `MOB-3`) ve review kuyruğunu sorunsuz görebilmelisiniz.

### Senaryo 3 — Uçtan Uca Görev & İnceleme Akışı (`dev1` ↔ `pm1` / `lead1`)
1. `dev1@example.com` ile `ECOM` panosunu açın:
   - `ECOM-1` görevini **Üstlen (Claim)** → `dev1` üzerine atanır.
   - `ECOM-2` görevini **Başlat (Start)** → `IN_PROGRESS` olur.
   - `ECOM-3` detayına girip **İlerleme Notu** ekleyin, **Merge Request URL** girin ve **İncelemeye Gönder (Submit)** deyin → `IN_REVIEW` olur.
2. Diğer sekmede `pm1@example.com` (veya `lead1@example.com`) ile **İnceleme Merkezi (Review Center)** sayfasını açın:
   - `ECOM-4` (ve az önce gönderilen `ECOM-3`) bekleyen inceleme listesinde görünmeli.
   - Birine **Revizyon İste (Request Revision)** (geri bildirim metniyle), diğerine **Onayla (Approve)** verin ve `dev1` ekranında durumların (`IN_PROGRESS` / `DONE`) güncellendiğini doğrulayın.

### Senaryo 4 — Self-Review Engeli (`ST-05`) ve 17 Proje Ayarı
1. `owner1@example.com` ile `ECOM → Proje Ayarları` ekranına girin.
2. **`allowAdminWork`** ayarını açın ve kaydedin.
3. Kendinize bir görev atayıp teslim (`Submit`) edin, ardından kendi tesliminizi onaylamaya çalışın → Sistem **ST-05** kuralı gereği kendi tesliminizi onaylamanıza izin vermemelidir.
4. **`allowTechLeadReview`** ayarını kapatıp `lead1@example.com` ile `ECOM` inceleme merkezine girdiğinizde artık inceleme yetkisinin kalktığını doğrulayın.

### Senaryo 5 — Salt-Okunur Rol (`VIEWER`) ve Platform Yöneticisi (`RB-01`)
1. `viewer1@example.com` ile `ECOM` görevlerini okuyabilmeli; ancak görev oluşturma, üstlenme, düzenleme veya teslim etme işlemlerini yapamamalıdır.
2. `admin@example.com` ile giriş yapıldığında `/platform/accounts` sayfasına erişebilmeli; bir hesabı askıya alıp (`Suspend`) tekrar aktif (`Restore`) edebilmeli, ancak şirketlerin proje/görev içeriklerine girememelidir.

### Senaryo 6 — Kilitli E-posta ile Davet Akışı
1. `owner1@example.com` ile **Alpha Software → Davetler** ekranından yeni bir e-posta (ör. `yeni.uye@example.com`) için davet oluşturun.
2. Backend terminal loglarından üretilen davet token'ını kopyalayın.
3. Gizli sekmede `/invitations/accept` sayfasına yapıştırın → Kayıt ekranında e-posta alanının **`yeni.uye@example.com` olarak kilitli (`readonly`)** geldiğini ve kayıt + doğrulama + giriş sonrasında davetin otomatik kabul edildiğini doğrulayın.
