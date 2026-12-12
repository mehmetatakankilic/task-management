# 08 — State Machine Diagrams

Durum: Tasarım taslağı | Önceki referanslar: 03, 04, 06, 07 dokümanları.

Mermaid stateDiagram-v2 kullanılır. Oklar iş olaylarını, köşeli parantezler koşulları gösterir. Tüm işlemlerde FR-026 kapsam/yetki kontrolü ve FR-044 kritik işlem kaydı uygulanır. Terminal iş durumları fiziksel silme anlamına gelmez.

## SM-G01 — Task

**Referans:** FR-027–035, FR-037–041

[Mermaid kaynağı](08-state-machine-diagrams/01-task.mmd)

```mermaid
stateDiagram-v2
    [*] --> TODO : create
    TODO --> IN_PROGRESS : claim or start
    IN_PROGRESS --> TODO : release
    IN_PROGRESS --> IN_REVIEW : submit [review required]
    IN_PROGRESS --> DONE : submit [review not required]
    IN_REVIEW --> IN_PROGRESS : request revision
    IN_REVIEW --> DONE : approve
```

| Başlangıç | Hedef | Aktör / koşul | Sonuç |
|---|---|---|---|
| — | TODO | Görev oluşturma izni | Görev oluşturulur |
| TODO | IN_PROGRESS | Üstlenme izni, atanmamış görev veya mevcut sorumlu | Tek sorumlu belirlenir / korunur |
| IN_PROGRESS | TODO | Sorumlu ve bırakma izni | Sorumlu kaldırılır |
| IN_PROGRESS | IN_REVIEW | Sorumlu, geçerli teslim, onay gerekli | PENDING_REVIEW teslimi |
| IN_PROGRESS | DONE | Sorumlu, geçerli teslim, onay gerekmiyor | AUTO_COMPLETED teslimi |
| IN_REVIEW | IN_PROGRESS | Yetkili farklı inceleyici, güncel teslim, geri bildirim | REVISION_REQUESTED, sorumlu korunur |
| IN_REVIEW | DONE | Yetkili farklı inceleyici, güncel teslim | APPROVED |

Atama tek başına durum değiştirmez. DONE terminal iş durumudur; kayıt ve geçmiş saklanır. Yeniden açma ve iptal MVP dışında. Diğer geçişler reddedilir.

## SM-G02 — Invitation

**Referans:** FR-013–018

[Mermaid kaynağı](08-state-machine-diagrams/02-invitation.mmd)

```mermaid
stateDiagram-v2
    [*] --> PENDING : issue
    PENDING --> ACCEPTED : accept [valid]
    PENDING --> EXPIRED : deadline reached
    PENDING --> REVOKED : revoke or replace
```

| Başlangıç | Hedef | Aktör / koşul |
|---|---|---|
| — | PENDING | Yetkili davet gönderen |
| PENDING | ACCEPTED | Doğrulanmış eşleşen e-posta, geçerli token ve güncel davet yetkisi |
| PENDING | EXPIRED | Sistem, süre dolmuş |
| PENDING | REVOKED | Yetkili iptal veya bekleyen daveti değiştirme |

Kabul ve üyelik oluşturma tek transaction. Süre kontrolü her kabul isteğinde yapılır; zamanlayıcıya bağımlı değildir. Yeniden gönderim yeni davet/token oluşturur; eski bekleyen davet iptal edilir. 7 gün AD-07 önerisidir. Terminal davetler tekrar kullanılamaz.

## SM-G03 — User

**Referans:** FR-001–006, FR-043

[Mermaid kaynağı](08-state-machine-diagrams/03-user.mmd)

```mermaid
stateDiagram-v2
    [*] --> UNVERIFIED : register
    UNVERIFIED --> ACTIVE : verify email
    ACTIVE --> SUSPENDED : suspend
    SUSPENDED --> ACTIVE : restore
```

| Başlangıç | Hedef | Aktör / koşul |
|---|---|---|
| — | UNVERIFIED | Kayıt |
| UNVERIFIED | ACTIVE | Geçerli e-posta doğrulama |
| ACTIVE | SUSPENDED | Yetkili platform yöneticisi, gerekçe |
| SUSPENDED | ACTIVE | Yetkili platform yöneticisi, doğrulama korunmuş |

Askıya alma/geri açma FR-043 için önerilen somut politikadır; kesin onay bekler. Askıya alınan hesap sonraki isteklerde reddedilir, oturumları iptal edilir. Üyelikler silinmez. Doğrulanmamış hesapların askıya alınması ve hesap silme ayrıca kararlaştırılacak. Giriş/çıkış hesap durumu değildir.

## SM-G04 — Workspace Membership

**Referans:** FR-007, FR-010–015

[Mermaid kaynağı](08-state-machine-diagrams/04-workspace-membership.mmd)

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : create or accept
    ACTIVE --> REMOVED : leave or remove
```

| Başlangıç | Hedef | Aktör / koşul |
|---|---|---|
| — | ACTIVE | Workspace oluşturma veya geçerli davet kabulü |
| ACTIVE | REMOVED | Yetkili çıkarma veya izinli ayrılma |

Son sahip ayrılmadan sahiplik devri gerekir. Workspace erişimi sonlanınca bağlı proje erişimleri de sonlanır; geçmiş korunur. Acil güvenlik iptali açık görev nedeniyle geciktirilmez. Yeniden katılım için yeni üyelik dönemi önerilir; fiziksel model ER aşamasında belirlenir.

## SM-G05 — Project Membership

**Referans:** FR-014–015, FR-019–023

[Mermaid kaynağı](08-state-machine-diagrams/05-project-membership.mmd)

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : add or accept
    ACTIVE --> REMOVED : leave or remove
    ACTIVE --> REMOVED : workspace membership removed
```

| Başlangıç | Hedef | Aktör / koşul |
|---|---|---|
| — | ACTIVE | İlk proje yöneticisi, yetkili ekleme veya davet kabulü; aktif Workspace üyeliği |
| ACTIVE | REMOVED | Yetkili çıkarma veya izinli ayrılma |
| ACTIVE | REMOVED | Workspace üyeliğinin sonlanması |

Rol değişimi durum geçişi değildir. Diğer projeler etkilenmez. Son proje yöneticisi ve açık görev politikası AD-05 kapsamında açık karardır. Yeni üyelik dönemi önerisi burada da geçerlidir.

## SM-G06 — Task Submission

**Referans:** FR-037–042

[Mermaid kaynağı](08-state-machine-diagrams/06-task-submission.mmd)

```mermaid
stateDiagram-v2
    state route <<choice>>
    [*] --> route : submit
    route --> PENDING_REVIEW : review required
    route --> AUTO_COMPLETED : review not required
    PENDING_REVIEW --> APPROVED : approve
    PENDING_REVIEW --> REVISION_REQUESTED : request revision
```

| Başlangıç | Hedef | Aktör / koşul |
|---|---|---|
| — | PENDING_REVIEW | Sorumlu, geçerli teslim, onay gerekli |
| — | AUTO_COMPLETED | Sorumlu, geçerli teslim, onay gerekmiyor |
| PENDING_REVIEW | APPROVED | Yetkili farklı inceleyici, güncel teslim |
| PENDING_REVIEW | REVISION_REQUESTED | Yetkili farklı inceleyici, zorunlu geri bildirim |

Her yeniden teslim yeni kayıt oluşturur. Önceki teslim içeriği ve karar geçmişi değişmez. Terminal teslimler tekrar karara bağlanamaz. AUTO_COMPLETED insan onayı anlamına gelmez. Durumun review kaydından türetilmesi veya saklanması ER aşamasında kararlaştırılacak.

## 7. Nesneler arası tutarlılık

| İşlem | Task | Güncel Task Submission |
|---|---|---|
| Onaylı akışa teslim | IN_REVIEW | PENDING_REVIEW |
| Onaysız teslim | DONE | AUTO_COMPLETED |
| Onay | DONE | APPROVED |
| Revizyon | IN_PROGRESS | REVISION_REQUESTED |

- Görev ve teslim geçişleri, inceleme kaydı ve kritik audit kaydı aynı transaction içinde tutarlı güncellenir.
- IN_REVIEW için tam bir güncel bekleyen teslim gerekir. Eski teslimler geçmişte kalır.
- Eş zamanlı claim/approve/revision işlemlerinde koşullu UPDATE veya optimistic locking kullanılması önerilir; başarısız işlem veri değiştirmez.
- Kanban sürükleme yalnızca izinli iş komutunu tetikler; genel status güncellemesiyle kurallar atlanamaz.
- AD-08 önerisi: devam eden inceleme ayar değişikliğiyle otomatik kapanmaz; yeni teslimlerde geçerli ayar uygulanır. Kesin politika onay bekler.

## 8. Kabul testleri

| ID | Senaryo | Beklenen |
|---|---|---|
| ST-01 | İki kullanıcı aynı görevi üstlenir | Tek başarı, tek sorumlu |
| ST-02 | TODO → DONE isteği | Reddedilir |
| ST-03 | Başkasının atanmış görevine başlama | Reddedilir |
| ST-04 | Eksik teslim | Durum değişmez |
| ST-05 | Kendi teslimini onaylama | Reddedilir |
| ST-06 | Eş zamanlı onay ve revizyon | Tek karar |
| ST-07 | Revizyon sonrası teslim | Yeni kayıt, eski geçmiş korunur |
| ST-08 | Süresi dolmuş davet | Üyelik oluşmaz |
| ST-09 | Aynı davetin eş zamanlı kabulü | Çift üyelik oluşmaz |
| ST-10 | Workspace üyeliği kaldırılır | Bağlı proje erişimi sonlanır |
| ST-11 | Askıya alınan hesap eski oturumla istek yapar | Erişim reddedilir (önerilen politika) |
| ST-12 | İnceleme sırasında onay ayarı kapatılır | Bekleyen teslim otomatik kapanmaz (öneri) |

## 9. Açık kararlar ve doğrulama

AD-04, AD-05, AD-07, AD-08, AD-09 önceki gereksinim dokümanındaki açık kararlardır. Üyelik dönemleri, hesap askıya alma ayrıntıları ve concurrency tekniği öneridir. Workspace/Project arşivleme ve hesap silme için ayrı yaşam döngüsü henüz tanımlanmadı. Diyagramlar Mermaid render motorunda ve çalışan backend üzerinde test edilmedi.

## 10. Sonraki aşama

09-rbac-permission-matrix.md — Aktör, kapsam, izin ve koşulların matrisi.
