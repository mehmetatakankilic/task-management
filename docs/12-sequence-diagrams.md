# 12 — Sequence Diagrams | Etkileşim ve Mesaj Sırası Diyagramları

**Sürüm:** 0.1 — Mimari taslak (uygulama ve politika onayı bekler)

**Referanslar:** [FR](03-functional-requirements.md), [NFR](04-non-functional-requirements.md), [Use Case](06-use-case-specifications.md), [State Machine](08-state-machine-diagrams.md), [RBAC](09-rbac-permission-matrix.md), [ER](10-er-diagram.md), [Class Diagram](11-class-diagram.md).

## 1. Amaç ve ortak okuma kuralları

Bu belge Angular istemcisi, Spring Boot uygulama servisleri ve PostgreSQL arasındaki mesaj sırasını tanımlar. Use case'ler ne yapılacağını, state diagram durum geçişlerini, sequence diagram ise işlemi hangi bileşenin hangi sırada gerçekleştirdiğini açıklar.

- Sınıf servis adları 11 ile uyumludur; API controller, Spring Security, repository adapter, domain metotları ve AuditService görsel sadelik için servis lifeline'ında birleştirilmiştir. DB okları doğrudan SQL yazan controller anlamına gelmez.
- Korunan her istek, her adım ve her opt dalı ayrı kimlik, aktif hesap/oturum, scope, güncel üyelik ve izin kontrolünden geçer. Diyagramda “izinli” dönüşü bu doğrulamanın başarılı dalının kısaltmasıdır; aksi halde sonraki adımlar yürütülmez. PermissionService yalnız Y/K/S izinlerini ve kaynak koşullarını karşılayan isteği kabul eder.
- Başarılı kritik yazma, iş kuralı, audit ve bağlı değişiklikler aynı transaction. Okuma sonuçları yazmadan önce kilit veya atomik koşulla tekrar doğrulanır; yetki ve üyelik iptali yarışlarında mutasyon ortak kilit/koşul protokolüyle koordineli olmalıdır. TX satırları tek transaction'ın içindeki aşamalardır; başarısızlık rollback ve güvenli hata yanıtı demektir.
- TX/commit etiketi kavramsaldır; çakışmalar, DB constraint hataları ve audit yazım hatası da rollback üretir. Başarı yanıtı commit'ten sonra gönderilir.
- İlk 11 belgede olmayan HTTP yolları, token taşıma, persistence lock tekniği ve e-posta teslim garantisi burada kesinleştirilmez. 13–14 aşamalarında seçilir.
- E-posta, commit sonrası dış sistem çağrısıdır; başarısız teslim yeniden gönderme akışıyla ele alınabilir. Ham token, parola veya oturum sırrı loglanmaz. Audit, iş olaylarının güvenli özetini taşır.
- Backend sonucu gelmeden UI kesin başarı göstermemelidir; optimistic UI kullanılırsa hatada sunucu durumu yeniden yüklenir.
- Roller, proje politikaları ve AD-01–09 önceki belgelerdeki önerilerdir; bu akışlar bunları değiştirmez. Bildirim, sohbet ve otomatik Git entegrasyonu eklenmemiştir.

## 2. Sequence diagram kataloğu

| ID | Diyagram | FR / UC numaraları |
|---|---|---|
| SD-01 | Kayıt ve e-posta doğrulama | 001, 002 |
| SD-02 | Giriş, oturum ve çıkış | 003, 004, 006 |
| SD-03 | Parola sıfırlama | 005 |
| SD-04 | Workspace oluşturma ve seçme | 007, 008, 009 |
| SD-05 | Proje oluşturma ve ayarları | 019, 024, 025 |
| SD-06 | Davet gönderme, iptal ve yeniden gönderme | 013, 014, 016, 018 |
| SD-07 | Davet kabulü: mevcut veya yeni hesap | 015, 017 |
| SD-08 | Projeye üye ekleme ve rol değiştirme | 010, 021, 022 |
| SD-09 | Proje listesi, Kanban ve görevlerim | 020, 026, 029, 036, 038, 042, 045 |
| SD-10 | Görev oluşturma ve atama | 027, 028, 032 |
| SD-11 | Eş zamanlı görev üstlenme | 030 |
| SD-12 | Göreve başlama, ilerleme ve bırakma | 031, 033, 034, 035 |
| SD-13 | Görev teslimi ve yeniden teslim | 037, 041 |
| SD-14 | İnceleme kuyruğu, onay ve revizyon | 038, 039, 040 |
| SD-15 | Üyelik kaldırma ve sahiplik devri | 011, 012, 023 |
| SD-16 | Platform operasyonları ve hesap askıya alma | 043, 044, 045 |

FR-026 ve FR-044 tüm uygun akışlarda çapraz kesendir. UC numaraları FR numarasıyla eşleşir; FR-026 ve 044 ayrı UC değildir.

## SD-01 — Kayıt ve e-posta doğrulama

**Referans:** FR 001, 002.

Davetli olmayan kullanıcı da global hesap oluşturabilir; davet kabulü ayrıca yapılır.

[Mermaid kaynağı](12-sequence-diagrams/01-register-verify.mmd)

```mermaid
sequenceDiagram
    actor U as Ziyaretçi
    participant F as Angular
    participant S as AuthService
    participant D as PostgreSQL
    participant M as MailGateway
    U->>F: Kayıt bilgilerini gir
    F->>S: register(command)
    S->>S: Normalize et, parola hashle
    S->>D: TX: UNVERIFIED hesap ve token hash kaydet
    alt E-posta benzersiz ve kayıt geçerli
        D-->>S: Commit
        S->>M: Commit sonrası doğrulama bağlantısı
        S-->>F: Kayıt alındı
        U->>F: Doğrulama bağlantısını aç
        F->>S: verifyEmail(rawToken)
        S->>D: TX: Tokenı kilitle, süre ve kullanım kontrolü
        alt Token geçerli
            S->>D: ACTIVE yap, tokenı tüket ve audit kaydet
            D-->>S: Commit
            S-->>F: Doğrulandı, girişe yönlendir
        else Geçersiz veya kullanılmış
            S-->>F: Ret
        end
    else Kayıt geçersiz veya çakışma
        D-->>S: Rollback
        S-->>F: Güvenli hata yanıtı
    end
```

**İş kuralları:** E-posta gönderimi transaction dışında; başarısız gönderim hesabı ACTIVE yapmaz. Ham parola/token loglanmaz. Kayıt cevabı hesap keşfini kolaylaştırmamalıdır.

## SD-02 — Giriş, oturum ve çıkış

**Referans:** FR 003, 004, 006.

Kimlik doğrulama ile kaynak bazlı yetkilendirme ayrıdır.

[Mermaid kaynağı](12-sequence-diagrams/02-login-session.mmd)

```mermaid
sequenceDiagram
    actor U as Kullanıcı
    participant F as Angular
    participant S as AuthService
    participant D as PostgreSQL
    participant M as MailGateway
    U->>F: E-posta ve parola
    F->>S: login(command)
    S->>D: Kullanıcı ve hesap durumu
    S->>S: Parola doğrula
    alt Geçerli ve ACTIVE
        S->>D: TX: Oturum hash ve audit
        D-->>S: Commit
        S-->>F: SessionResult
        F-->>U: Workspace seçimi
        opt Kendi profilini düzenleme
            F->>S: updateProfile(command)
            S->>D: Aktif oturum ve kendi hesap alanları
            D-->>S: Commit
            S-->>F: Güncel profil
        end
        U->>F: Çıkış
        F->>S: logout(sessionId)
        S->>D: TX: Kendi oturumunu iptal et
        D-->>S: Commit
        S-->>F: Başarı
        F-->>U: Giriş ekranı
    else Geçersiz kimlik veya pasif hesap
        S-->>F: Güvenli ret
    end
```

**İş kuralları:** Kimlik ve sessionId doğrulanmış bağlamdan gelir. Sonraki isteklerde aktif oturum/hesap kontrol edilir. JWT veya cookie ayrıntıları 13–14 aşamasında seçilecek; istemci rolü güvenilir değildir.

## SD-03 — Parola sıfırlama

**Referans:** FR 005.

Hesap varlığına bakılmaksızın ilk yanıt aynı olmalıdır.

[Mermaid kaynağı](12-sequence-diagrams/03-password-reset.mmd)

```mermaid
sequenceDiagram
    actor U as Kullanıcı
    participant F as Angular
    participant S as AuthService
    participant D as PostgreSQL
    participant M as MailGateway
    U->>F: E-posta ile sıfırlama iste
    F->>S: Sıfırlama talebi
    S->>D: Geçerli hesap sorgusu
    opt Sıfırlamaya uygun hesap
        S->>D: TX: Önceki tokenları iptal et, yeni hash kaydet
        D-->>S: Commit
        S->>M: Commit sonrası bağlantı
    end
    S-->>F: Genel talep yanıtı
    U->>F: Link ve yeni parola
    F->>S: resetPassword(command)
    S->>D: TX: Token kilidi ve geçerlilik
    alt Geçerli token
        S->>D: Yeni parola hash, token tüketimi, oturum iptali, audit
        D-->>S: Commit
        S-->>F: Yeniden giriş
    else Geçersiz token
        S-->>F: Ret
    end
```

**İş kuralları:** Süreli tek kullanımlık token, hız sınırı ve mevcut oturumların iptali uygulanır. Pasif hesap sıfırlama yoluyla aktif edilemez.

## SD-04 — Workspace oluşturma ve seçme

**Referans:** FR 007, 008, 009.

Tek kişi ve ekip aynı Workspace modeliyle çalışır.

[Mermaid kaynağı](12-sequence-diagrams/04-workspace.mmd)

```mermaid
sequenceDiagram
    actor U as Aktif kullanıcı
    participant F as Angular
    participant S as WorkspaceService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Alan adı gir
    F->>S: create(command)
    S->>P: WORKSPACE_CREATE
    P->>D: Aktif hesap ve oturum
    P-->>S: İzin sonucu
    alt İzinli ve bilgiler geçerli
        S->>D: TX: Workspace, settings, OWNER ve audit
        D-->>S: Commit
        S-->>F: Workspace kimliği
        F->>S: listAccessible()
        S->>D: Aktif üyelikle filtrele
        D-->>S: Erişilebilir alanlar
        S-->>F: Workspace listesi
        opt OWNER veya ADMIN ayar düzenler
            F->>S: updateSettings(command)
            S->>P: WORKSPACE_SETTINGS_UPDATE
            P->>D: Güncel üyelik ve kapsam
            P-->>S: İzinli
            S->>D: TX: İzinli alanlar ve audit
            D-->>S: Commit
            S-->>F: Güncel ayarlar
        end
    else Ret
        S-->>F: Hata, değişiklik yok
    end
```

**İş kuralları:** Workspace oluşturma, settings ve OWNER tek transaction. Seçim istemci bağlamını değiştirir, yetki vermez.

## SD-05 — Proje oluşturma ve ayarları

**Referans:** FR 019, 024, 025.

Workspace yöneticisi proje oluşturur; ilk proje yöneticisi açıkça atanır.

[Mermaid kaynağı](12-sequence-diagrams/05-project.mmd)

```mermaid
sequenceDiagram
    actor U as Workspace yöneticisi
    participant F as Angular
    participant S as ProjectService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Proje ve ilk yönetici bilgileri
    F->>S: create(command)
    S->>P: PROJECT_CREATE ve rol verme sınırı
    P->>D: Aktif Workspace, uygun hedef üye
    P-->>S: İzin sonucu
    alt Geçerli
        S->>D: TX: Project, ProjectSettings, PROJECT_ADMIN, audit
        D-->>S: Commit
        S-->>F: Proje kimliği
    else Yetkisiz veya çakışma
        S-->>F: Ret, proje oluşmaz
    end
    Note over F,S: Ayar isteğini yalnız aktif PROJECT_ADMIN gönderebilir
    F->>S: configure(command)
    S->>P: PROJECT_SETTINGS_UPDATE veya PROJECT_PERMISSIONS_UPDATE
    P->>D: Proje üyeliği ve güncel politika
    P-->>S: İzin ve koşullar
    alt İzinli ve iş kuralları sağlanıyor
        S->>D: TX: İzinli ayarları değiştir ve audit
        D-->>S: Commit
        S-->>F: Güncel ayar
    else Ret
        S-->>F: Hata
    end
```

**İş kuralları:** Workspace yöneticisi üyelik olmadan proje görevlerine erişemez. Kişisel proje başlangıç profili öneridir: allowAdminWork=true, reviewRequired=false. Mevcut incelemeler ayar değişince otomatik kapanmaz.

## SD-06 — Davet gönderme, iptal ve yeniden gönderme

**Referans:** FR 013, 014, 016, 018.

Proje liderlerinin davet yetkisi varsayılan kapalı ve proje kapsamına bağlıdır.

[Mermaid kaynağı](12-sequence-diagrams/06-invitation-issue.mmd)

```mermaid
sequenceDiagram
    actor U as Yetkili davetçi
    participant F as Angular
    participant S as InvitationService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: E-posta, kapsam ve hedef rol
    F->>S: invite(command)
    S->>P: WORKSPACE_INVITE veya PROJECT_MEMBER_INVITE
    P->>D: Üyelik, hedef rol, dış davet politikası
    P-->>S: İzin sonucu
    alt İzinli
        S->>D: TX: PENDING davet, token hash, süre ve audit
        D-->>S: Commit
        S->>S: MailGateway ile bağlantıyı gönder
        S-->>F: Davet kaydı
        opt Yetkili iptal veya yeniden gönderim
            F->>S: revoke veya resend
            S->>P: Güncel yönetim izni ve rol sınırı
            P-->>S: İzinli
            S->>D: TX: Bekleyen tokenı iptal et, resend ise yeni davet oluştur
            D-->>S: Commit
            S->>S: Resend ise commit sonrası e-posta
            S-->>F: Güncel durum
        end
        F->>S: list(query)
        S->>P: Davet yönetimi izni
        P-->>S: İzinli kapsam
        S->>D: Kapsam filtreli davetler
        D-->>S: Durum listesi
        S-->>F: Davet takibi
    else Yetkisiz hedef rol veya kapsam
        S-->>F: Ret
    end
```

**İş kuralları:** MailGateway diyagramda servis iç çağrısı olarak kısaltılmıştır. PM/TL yalnız DEVELOPER/VIEWER davet edebilir, ilgili ayar açık olmalıdır. Kabul edilmiş üyelik davet iptaliyle silinmez. Süre önerisi 7 gün.

## SD-07 — Davet kabulü: mevcut veya yeni hesap

**Referans:** FR 015, 017.

Hesabı olmayan kişi önce kayıt/doğrulama yapar; davet üyelikleri kabul sırasında oluşur.

[Mermaid kaynağı](12-sequence-diagrams/07-invitation-accept.mmd)

```mermaid
sequenceDiagram
    actor U as Davetli
    participant F as Angular
    participant S as InvitationService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Davet linkini aç
    F->>S: Davet geçerlilik kontrolü
    S->>D: Token hash, süre ve durum sorgusu
    S-->>F: Özel içeriksiz davet bilgisi veya ret
    alt Geçerli davet
        alt Hesap yok
            F->>F: Kayıt ve e-posta doğrulama (SD-01)
        else Hesap var
            F->>F: Giriş (SD-02)
        end
        F->>S: accept(command) ve doğrulanmış hesap
        S->>D: TX: Daveti kilitle, güncel e-posta ve tokenı kontrol et
        S->>P: Gönderenin güncel izni ve hedef rol
        P->>D: Kapsam, üyelik ve dış davet ayarı
        P-->>S: İzin sonucu
        alt Tüm koşullar geçerli
            S->>D: Gerekiyorsa Workspace üyeliği oluştur
            S->>D: Proje davetiyse hedef proje üyeliğini oluştur
            S->>D: ACCEPTED ve audit
            D-->>S: Commit
            S-->>F: Erişilebilir kapsamı yeniden yükle
        else Süre dolmuş, rol çakışması veya yetki yok
            S->>D: Rollback
            S-->>F: Ret
        end
    else Geçersiz davet
        F-->>U: Bağlantı geçersiz
    end
```

**İş kuralları:** Dış proje davetinde Workspace MEMBER yalnız allowExternalProjectInvitations açıksa; Workspace daveti proje üyeliği yaratmaz. Mevcut aktif rol sessizce yükseltilmez; eş zamanlı kabul çift üyelik üretmez. Kabulde gönderen yetkisi yeniden doğrulanır.

## SD-08 — Projeye üye ekleme ve rol değiştirme

**Referans:** FR 010, 021, 022.

A projesi teknik liderinin yetkisi B projesine taşınmaz.

[Mermaid kaynağı](12-sequence-diagrams/08-membership.mmd)

```mermaid
sequenceDiagram
    actor U as Yetkili yönetici
    participant F as Angular
    participant S as ProjectService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Hedef üye ve rol
    F->>S: addMember veya changeRole
    S->>P: İlgili üye yönetim izni ve requireGrantableRole
    P->>D: Güncel kapsam, aktör ve hedef üyelik
    P-->>S: İzin sonucu
    alt İzinli, hedef aktif Workspace üyesi
        S->>D: TX: Üyelik kilidi, benzersizlik ve son admin kontrolü
        alt Geçerli değişiklik
            S->>D: Üyelik/rol ve audit kaydet
            D-->>S: Commit
            S-->>F: Güncel üye listesi
        else Geçersiz değişiklik
            S->>D: Rollback
            S-->>F: Ret
        end
    else İzin yok
        S-->>F: Ret
    end
```

**İş kuralları:** Workspace rol yönetiminde aynı şablon WorkspaceService ile WORKSPACE_MEMBERS_MANAGE kullanır. PM/TL ekleme izni ayrı ayardır ve yalnız alt roller; rol değiştirme yetkileri yoktur. Kendini yükseltme yasaktır.

## SD-09 — Proje listesi, Kanban ve görevlerim

**Referans:** FR 020, 026, 029, 036, 038, 042, 045.

Kapsam ve görünürlük listeleme, sayım, geçmiş ve denetim kayıtlarında da uygulanır.

[Mermaid kaynağı](12-sequence-diagrams/09-scoped-reads.mmd)

```mermaid
sequenceDiagram
    actor U as Proje üyesi
    participant F as Angular
    participant S as Query servisi
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Proje panosu veya listeyi aç
    F->>S: Kapsamlı query
    S->>P: Aktif hesap, üyelik, kaynak ve izin
    P->>D: WorkspaceId ve ProjectId ile güncel kontrol
    P-->>S: İzin ve görünürlük
    alt İzinli
        S->>D: Kapsam ve rol filtreli sorgu
        D-->>S: Yalnız izinli kayıtlar ve sayımlar
        S-->>F: Güvenli DTO
        F-->>U: İlgili ekran
    else Kapsam veya izin yok
        S-->>F: Güvenli ret
    end
```

**İş kuralları:** Query servisi TaskService.board, SubmissionService.history, ReviewService.queue, AuditService.list veya ilgili listeleme metodu anlamındadır. Workspace ADMIN/OWNER yalnız yönetim metadata izniyle içerik göremez. MyTasks yalnız kendi erişilebilir atamalarını içerir. UI guard tek başına güvenlik değildir.

## SD-10 — Görev oluşturma ve atama

**Referans:** FR 027, 028, 032.

Görev havuza bırakılabilir veya uygun proje üyesine atanabilir.

[Mermaid kaynağı](12-sequence-diagrams/10-task-create-assign.mmd)

```mermaid
sequenceDiagram
    actor U as Proje yöneticisi
    participant F as Angular
    participant S as TaskService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Başlık, açıklama, tür, öncelik
    F->>S: create(command)
    S->>P: TASK_CREATE
    P->>D: Güncel proje üyeliği ve ayar
    P-->>S: İzin sonucu
    alt İzinli ve geçerli
        S->>D: TX: Proje görev numarası ayır, TODO ve audit
        D-->>S: Commit
        S-->>F: Görev
        opt Yetkili atama
            F->>S: assign(command)
            S->>P: TASK_ASSIGN ve uygun hedef
            P-->>S: İzinli
            S->>D: TX: TODO kilidi, aktif hedef ve audit
            D-->>S: Commit
            S-->>F: Atanmış TODO
        end
        opt Metadata düzenleme
            F->>S: updateMetadata(command)
            S->>P: TASK_UPDATE_METADATA
            P-->>S: İzinli
            S->>D: TX: İzinli alanlar ve audit
            D-->>S: Commit
            S-->>F: Güncel görev
        end
    else Ret
        S-->>F: Hata
    end
```

**İş kuralları:** Atama durum değiştirmez; normal atama TODO ile sınırlı. Genel metadata komutu status/assignee içermemeli; DONE düzenlenmez.

## SD-11 — Eş zamanlı görev üstlenme

**Referans:** FR 030.

Aynı görevi iki geliştirici üstlenirse yalnız tek işlem başarılıdır.

[Mermaid kaynağı](12-sequence-diagrams/11-task-claim-race.mmd)

```mermaid
sequenceDiagram
    actor A as Geliştirici A
    actor B as Geliştirici B
    participant F as Angular
    participant S as TaskService
    participant D as PostgreSQL
    par A üstlenir
        A->>F: Görevi üstlen
        F->>S: claim(A, taskId)
        S->>S: PermissionService ve kapsam kontrolü A
        S->>D: TX A: Koşullu claim
        D-->>S: 1 satır
        S->>D: TX A: Audit ve commit
        S-->>F: A için IN_PROGRESS
        F-->>A: Görev sana atandı
    and B aynı görev için yarışır
        B->>F: Görevi üstlen
        F->>S: claim(B, taskId)
        S->>S: PermissionService ve kapsam kontrolü B
        S->>D: TX B: Koşullu claim (A kilidi beklenebilir)
        D-->>S: A commit sonrası 0 satır
        S->>D: TX B: Rollback
        S-->>F: Çakışma
        F-->>B: Pano yenile
    end
```

**İş kuralları:** A kazanması yalnız örnek; B de kazanabilir. ActorContext sunucudan gelir; koşullu UPDATE workspace/project/task, TODO, assignee IS NULL ve uygunluk kontrolü içerir. İşlem yetkisi kaldırılamayacak şekilde transaction içinde doğrulanır. Audit yalnız kazanan işlemle commit olur.

## SD-12 — Göreve başlama, ilerleme ve bırakma

**Referans:** FR 031, 033, 034, 035.

Görevli geliştirici çalışma sırasında branch, MR ve ilerleme bilgisi kaydeder.

[Mermaid kaynağı](12-sequence-diagrams/12-task-work.mmd)

```mermaid
sequenceDiagram
    actor U as Görev sorumlusu
    participant F as Angular
    participant S as TaskService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Atanmış göreve başla
    F->>S: start(command)
    S->>P: TASK_START ve kendi TODO ataması
    P->>D: Aktif üyelik, görev kapsamı
    P-->>S: İzinli
    S->>D: TX: IN_PROGRESS ve audit
    D-->>S: Commit
    S-->>F: Güncel görev
    loop Çalışma sürerken
        U->>F: İlerleme notu veya teknik bilgi
        F->>S: addProgressNote veya updateTechnicalInfo
        S->>P: İlgili izin ve kendi IN_PROGRESS görevi
        P-->>S: İzin sonucu
        alt İzinli ve alanlar geçerli
            S->>D: TX: Not veya sourceBranch, targetBranch, mergeRequestUrl
            D-->>S: Commit
            S-->>F: Güncel bilgiler
        else Ret
            S-->>F: Hata, kayıt yok
        end
    end
    opt Görevi bırakma
        F->>S: release(command)
        S->>P: TASK_RELEASE_OWN veya TASK_RELEASE_MANAGED
        P-->>S: İzinli
        S->>D: TX: IN_PROGRESS kilidi, TODO ve assignee null, audit
        D-->>S: Commit
        S-->>F: Görev havuzda
    end
```

**İş kuralları:** Claim ile zaten IN_PROGRESS olan görevde start tekrarlanmaz. Branch/MR bilgileri manuel; GitLab veya GitHub API çağrısı, otomatik merge, garanti edilmiş conflict önleme yok. İlerleme ve teslim geçmişi korunur.

## SD-13 — Görev teslimi ve yeniden teslim

**Referans:** FR 037, 041.

İnceleme gereksinimi yeni teslim sırasında geçerli politikadan alınır.

[Mermaid kaynağı](12-sequence-diagrams/13-submission.mmd)

```mermaid
sequenceDiagram
    actor U as Görev sorumlusu
    participant F as Angular
    participant S as SubmissionService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Teslim notu ve teknik bilgiler
    F->>S: submit veya resubmit(command)
    S->>P: TASK_SUBMIT veya TASK_RESUBMIT
    P->>D: Aktif üyelik ve sahiplik
    P-->>S: İzin sonucu
    S->>D: TX: Scope ile görev kilidi ve güncel politika
    alt Kendi IN_PROGRESS görevi ve geçerli alanlar
        S->>S: Yeni attempt ve değişmez teslim snapshotı
        alt reviewRequired true
            S->>D: PENDING_REVIEW teslim ve IN_REVIEW görev
        else reviewRequired false
            S->>D: AUTO_COMPLETED teslim ve DONE görev
        end
        S->>D: Audit
        D-->>S: Commit
        S-->>F: Teslim kimliği ve güncel durum
    else Yetkisiz, stale durum veya eksik alan
        S->>D: Rollback
        S-->>F: Ret
    end
```

**İş kuralları:** Teslim notu, branch ve MR zorunluluğu proje politikasına ve görev türüne göre uygulanır. Önceki teslim değiştirilmez. AUTO_COMPLETED insan onayı veya Git merge anlamına gelmez.

## SD-14 — İnceleme kuyruğu, onay ve revizyon

**Referans:** FR 038, 039, 040.

Yetkili farklı kullanıcı, yalnız güncel bekleyen teslimi karara bağlar.

[Mermaid kaynağı](12-sequence-diagrams/14-review.mmd)

```mermaid
sequenceDiagram
    actor U as Yetkili inceleyici
    participant F as Angular
    participant S as ReviewService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: İnceleme kuyruğunu aç
    F->>S: queue(query)
    S->>P: REVIEW_QUEUE_VIEW
    P-->>S: İzinli kapsam
    S->>D: Kapsamlı IN_REVIEW sorgusu
    D-->>S: Bekleyen teslimler
    S-->>F: İnceleme listesi
    U->>F: Onay veya revizyon gerekçesi
    F->>S: approve veya requestRevision
    S->>P: TASK_APPROVE veya TASK_REQUEST_REVISION
    P->>D: Güncel rol ve inceleme politikası
    P-->>S: İzin sonucu
    S->>D: TX: Task ve güncel teslim kilidi
    alt İzinli, PENDING_REVIEW ve inceleyici farklı hesap
        alt Onay
            S->>D: TaskReview, APPROVED, DONE
        else Revizyon ve boş olmayan gerekçe
            S->>D: TaskReview, REVISION_REQUESTED, IN_PROGRESS
        end
        S->>D: Audit
        D-->>S: Commit
        S-->>F: Güncel karar
    else Kendi teslimi, stale karar veya geçersiz gerekçe
        S->>D: Rollback
        S-->>F: Ret
    end
```

**İş kuralları:** TaskReview tekil submission_id; rakip approve/revision yalnız bir karar üretebilir. Revizyonda sorumlu korunur, yeni teslim SD-13 ile oluşturulur. Önceki teslim içeriği değişmez.

## SD-15 — Üyelik kaldırma ve sahiplik devri

**Referans:** FR 011, 012, 023.

Geçmiş korunur; Workspace erişimi sona ererse bağlı proje erişimleri de biter.

[Mermaid kaynağı](12-sequence-diagrams/15-removal.mmd)

```mermaid
sequenceDiagram
    actor U as Yetkili yönetici
    participant F as Angular
    participant S as Membership işlemi
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Üyelik işlemini seç
    F->>S: transferOwnership veya removeMember
    S->>P: İşlem izni, rol sınırı ve hedef kapsam
    P->>D: Güncel üyelik ve yetki
    P-->>S: İzin sonucu
    S->>D: TX: Üyelik kilidi, sahip/yönetici ve açık görev kontrolü
    alt Geçerli sahiplik devri
        S->>D: Yeni OWNER ve önceki rol güncellemesi, audit
        D-->>S: Commit
        S-->>F: Güncel roller
    else İzinli normal çıkarma ve iş kuralları sağlanıyor
        S->>D: REMOVED, gerekirse bağlı proje üyelikleri, audit
        D-->>S: Commit
        S-->>F: Erişim sonlandı
    else Son sahip/admin veya çözülmemiş açık görev
        S->>D: Rollback
        S-->>F: Önce gerekli devir veya görev çözümü
    end
```

**İş kuralları:** WorkspaceService / ProjectService ilgili kapsamı yürütür. Projeden çıkarma başka projeyi etkilemez. Güvenlik kaynaklı acil iptal geciktirilmez, geçmiş ve IN_REVIEW teslimleri korunur; açık görev kurtarma akışı AD-05 kapsamında kesinleşecek. Eski oturum güncel üyelik kontrolünden geçemez.

## SD-16 — Platform operasyonları ve hesap askıya alma

**Referans:** FR 043, 044, 045.

Platform yöneticisi operasyonel yetkilere sahiptir; tenant içeriklerine otomatik erişemez.

[Mermaid kaynağı](12-sequence-diagrams/16-platform.mmd)

```mermaid
sequenceDiagram
    actor U as Platform yöneticisi
    participant F as Angular
    participant S as PlatformService
    participant P as PermissionService
    participant D as PostgreSQL
    U->>F: Operasyon ekranı
    F->>S: listOperations(query)
    S->>P: PLATFORM_OPERATIONS_VIEW
    P-->>S: İzinli operasyon kapsamı
    S->>D: Operasyonel metadata
    D-->>S: Güvenli kayıtlar
    S-->>F: Operasyon özeti
    opt Hesap askıya alma veya geri açma
        F->>S: suspendAccount veya restoreAccount
        S->>P: PLATFORM_ACCOUNT_STATUS_MANAGE
        P->>D: Aktif platform rolü ve hedef hesap
        P-->>S: İzin sonucu
        alt İzinli ve geçerli hesap durumu
            S->>D: TX: Hesap geçişi, suspend ise oturum iptali, audit
            D-->>S: Commit
            S-->>F: Güncel durum
        else Ret
            S-->>F: Hata
        end
    end
```

**İş kuralları:** Askıya alma/geri açma önceki taslak önerisi. Workspace askıya alma yaşam döngüsü henüz tasarlanmadığından komut uygulanmaz; platform audit yalnız operasyon kapsamındadır.

## 3. Transaction ve güvenlik sınırları

| İşlem | Atomik kayıtlar | Eş zamanlılık / doğrulama |
|---|---|---|
| Kayıt / doğrulama | user, auth token, kritik audit | Benzersiz normalize e-posta, tek tüketim |
| Workspace create | workspace, settings, OWNER, audit | Oluşturucu aktif, tek commit |
| Project create | project, settings, ilk PROJECT_ADMIN, audit | Aynı Workspace ve benzersiz project key |
| Davet kabulü | invitation, gereken membership kayıtları, audit | Davet kilidi, aktif üyelik tekilliği, güncel gönderen izni |
| Task create | proje numarası, task, audit | Proje numara tahsisi atomik |
| Claim | task assignee, IN_PROGRESS, audit | Koşullu güncelleme, yalnız bir kazanan |
| Submission | task_submission, task, audit | Task kilidi; attempt tekilliği; politika snapshotı |
| Review | task_review, task_submission kararı, task, audit | Güncel PENDING_REVIEW; tek karar; öz-onay yasak |
| Üyelik sonu | ilgili üyelikler, gereken çözüm, audit | Son sahip/admin korunur; güvenlik iptalinde istisna |
| Hesap askıya alma | user, session iptali, audit | Sonraki isteklerde erişim ret |

### Claim için kavramsal SQL

```sql
-- Aktif hesap, uygun proje üyeliği ve claim izni önceden ve transaction içinde doğrulanır.
UPDATE tasks
SET assignee_member_id = :verifiedMemberId,
    status = 'IN_PROGRESS',
    started_at = :now,
    updated_at = :now,
    version = version + 1
WHERE id = :taskId
  AND workspace_id = :workspaceId
  AND project_id = :projectId
  AND status = 'TODO'
  AND assignee_member_id IS NULL
  AND version = :expectedVersion;
-- 1 satır: audit yaz, commit; 0 satır: rollback ve çakışma yanıtı.
```

Bu örnek iş kuralını gösterir; 10 SQL taslağı ve 11 sınıf alanları bağlayıcıdır. Üyelik/ayar değişiklikleriyle yarışmayı engelleyen transaction protokolü ayrıca test edilir. İstemciden gelen memberId aktör kimliği olarak kabul edilmez.

## 4. Örnek: 3G Vakfı

1. Workspace OWNER, “3G Vakfı” çalışma alanını oluşturur (SD-04).
2. Yetkili yönetici “ClimateTogether” projesi açar ve ilk PROJECT_ADMIN belirler (SD-05).
3. Proje yöneticisi teknik lidere izin verirse teknik lider DEVELOPER/VIEWER daveti gönderebilir (SD-06).
4. Davetli hesap yoksa kayıt olur, e-postasını doğrular ve daveti kabul eder (SD-01, SD-07).
5. Yetkili proje üyesi “Aile paydaşı frontend” görevini oluşturur (SD-10).
6. Atanmamış TODO görevini Atakan üstlenir ve IN_PROGRESS olur (SD-11).
7. Atakan örneğin `feature/aile-frontend` kaynak branch ve `develop` hedef branch bilgilerini girer, ilerleme notu kaydeder (SD-12). MR bağlantısı manuel kaydedilebilir.
8. Teslim notu ekler, inceleme zorunlu ise görev IN_REVIEW olur (SD-13).
9. Yetkili farklı inceleyici onaylarsa DONE, revizyon isterse IN_PROGRESS olur (SD-14).
10. Revizyon sonrası yeni teslim oluşur; önceki teslim ve kararlar aynı şekilde saklanır (SD-13).

Bu örnek manuel koordinasyon içindir; branch adı kaydetmek tek başına merge conflict'leri engellemez ve DONE olmak gerçek Git merge işleminin gerçekleştiğini kanıtlamaz.

## 5. Uygulama ve kabul testi planı

| Test | Dayanak | Beklenen |
|---|---|---|
| SQ-01 | SD-01/03 | Aynı doğrulama/reset tokenı iki kez tüketilemez |
| SQ-02 | SD-02 | Çıkış sonrası eski oturumla erişilemez |
| SQ-03 | SD-04/05 | Settings veya ilk yönetici yazımı başarısızsa bütün işlem rollback |
| SQ-04 | SD-06/07 | TL izin kapalı veya aşırı rol: ret; geçerli alt rol izinli |
| SQ-05 | SD-07 | Yanlış e-posta, süresi dolmuş davet veya yetkisini kaybetmiş gönderen: ret |
| SQ-06 | SD-07 | İki eş zamanlı kabul: tek üyelik; rol yükselmez |
| SQ-07 | SD-08/09 | A projesi rolü B projesinde geçmez; yönetim metadata yolu içerik sızdırmaz |
| SQ-08 | SD-10 | Başka Workspace/proje üyesine görev ataması reddedilir |
| SQ-09 | SD-11 | Gerçek PostgreSQL üzerinde iki paralel claim: tek başarı ve tek audit |
| SQ-10 | SD-12 | Başkasının ilerleme/teknik bilgisi düzenlenemez; IN_REVIEW release yok |
| SQ-11 | SD-13 | Eksik teslimde task ve submission değişmez; politika onaysızsa AUTO_COMPLETED |
| SQ-12 | SD-14 | Öz-onay, boş revizyon, eski submission kararı reddedilir |
| SQ-13 | SD-14 | Eş zamanlı onay/revizyon: tek review, tutarlı task ve submission |
| SQ-14 | SD-13/14 | Revizyondan sonra yeni attempt; önceki teslim korunur |
| SQ-15 | SD-05/14 | Review ayarı kapatılsa dahi mevcut PENDING_REVIEW otomatik kapanmaz |
| SQ-16 | SD-15/16 | Üyelik/hesap iptaliyle eski oturum, liste ve doğrudan istekler reddedilir |
| SQ-17 | Tüm kritik TX | Audit yazımı hata verirse iş mutasyonu commit olmaz |
| SQ-18 | SD-09/16 | Platform admin rolü tenant içeriğine erişim sağlamaz |
| SQ-19 | SD-11/13/14/15 | Üyelik iptali ve iş mutasyonu yarışı: tanımlı transaction sırasına göre, iptal sonrası yetkisiz yazma yok |

## 6. Açık kararlar ve doğrulama

- AD-01–09 onay beklemektedir; kilit stratejisi, e-posta yeniden gönderme ayrıntıları, özel proje görünürlüğü, erişim iptalinde açık görev kurtarma, HTTP hata kodları ve oturum taşıma tasarımı henüz kesin değildir.
- Sequence diagram'lar 03/06 gereksinimleri, 08 durum makineleri, 09 RBAC ve 10/11 model taslağı temelinde oluşturuldu. Kaynakların dosya bütünlüğü, katılımcı sayıları, blok dengesi ve gereksinim kapsamı statik olarak kontrol edilir. Mermaid render veya gerçek Angular/Spring/PostgreSQL entegrasyon testleri yapılmamıştır.
- Çalışan uygulama kodu veya Git entegrasyonu bu aşamada oluşturulmamıştır.

## 7. Sonraki aşama

13-system-architecture.md — Deployment/topoloji, Angular/Spring Boot modülleri, PostgreSQL, e-posta, güvenlik sınırları, Docker ve operasyon tasarımı.
