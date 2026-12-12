# 09 — RBAC Permission Matrix | Rol Tabanlı Yetkilendirme

**Sürüm:** 0.1 — Onay bekleyen tasarım önerisi

Referanslar: [Aktörler](../analysis/actor-definitions.md), [FR](../analysis/functional-requirements.md), [NFR](../analysis/non-functional-requirements.md), [Use Case](../analysis/use-case-specifications.md), [State Machine](state-machine-diagrams.md).

## 1. Model

Tek global hesap; platform rolü, Workspace üyeliği ve Project üyeliği ayrı değerlendirilir. MVP'de her üyelikte tek sabit rol bulunur (AD-02 önerisi). RBAC, kaynak ilişkisi, görev sahipliği, durum ve proje politikası kontrolleriyle birlikte uygulanır. Varsayılan ret. Workspace yöneticisinin yönetim metadatası erişimi özel proje içeriği erişimi değildir (AD-01).

**Gösterim:** Y = temel rol izni; K = yapılandırılabilir, varsayılan kapalı; — = izin yok. Y dahi aktif hesap, doğru kapsam ve iş kurallarına tabidir. S = yalnızca kendi kaynağı/üyeliği. K/S = ayar açık ve kendi kaynağı. Bir rolün izinleri diğer kapsamlara taşınmaz.

## 2. Genel ve kişisel işlemler

| İzin / işlem | Aktör | FR | Koşul |
|---|---|---|---|
| ACCOUNT_REGISTER | Visitor | 001 | Geçerli kayıt bilgileri |
| EMAIL_VERIFY | Hesap sahibi | 002 | Geçerli doğrulama tokenı |
| ACCOUNT_LOGIN | Visitor | 003 | Geçerli kimlik; aktif hesap korumalı erişim için gerekli |
| ACCOUNT_LOGOUT | Oturum sahibi | 004 | Kendi oturumu |
| PASSWORD_RESET | Visitor / hesap sahibi | 005 | Talep genel, değişiklik geçerli token ile |
| PROFILE_UPDATE | Hesap sahibi | 006 | Kendi profili; rol ve durum değiştirilemez |
| WORKSPACE_CREATE | Aktif kullanıcı | 007 | Oluşturucu OWNER olur |
| WORKSPACE_LIST | Aktif kullanıcı | 008 | Yalnız aktif üyelikler |
| INVITATION_ACCEPT | Invitee | 015 | Doğrulanmış eşleşen e-posta ve geçerli davet |
| INVITATION_VALIDATE | Invitee | 017 | Token; özel içerik gösterilmez |
| MY_TASKS_VIEW | Aktif kullanıcı | 036 | Yalnız erişilebilir ve kendisine atanmış görevler |

## 3. Platform kapsamı

| İzin | PLATFORM_ADMIN | Diğer kullanıcı | FR |
|---|---|---|---|
| PLATFORM_OPERATIONS_VIEW | Y | — | 043 |
| PLATFORM_ACCOUNT_STATUS_MANAGE | Y | — | 043 |
| PLATFORM_WORKSPACE_STATUS_MANAGE | Y | — | 043 |
| PLATFORM_AUDIT_VIEW | Y | — | 045 |
| Özel tenant içeriğine platform rolüyle erişim | — | — | 026 |

Askıya alma ve geri açma politikası öneridir. Workspace yaşam döngüsü henüz modellenmedi; ilgili durum komutu bu karar tamamlanmadan uygulanmamalı. Platform audit yalnız operasyonel kayıtları kapsar. Platform admin ayrıca normal üyelik sahibiyse o üyeliğin izinleri ayrı değerlendirilir.

## 4. Workspace kapsamı

| İzin | OWNER | ADMIN | MEMBER | FR |
|---|---|---|---|---|
| WORKSPACE_VIEW | Y | Y | Y | 008 |
| WORKSPACE_SETTINGS_UPDATE | Y | Y | — | 009 |
| WORKSPACE_MEMBERS_MANAGE | Y | Y | — | 010 |
| WORKSPACE_OWNERSHIP_TRANSFER | Y | — | — | 011 |
| WORKSPACE_MEMBER_REMOVE | Y | Y | — | 012 |
| WORKSPACE_LEAVE | S | S | S | 012 |
| WORKSPACE_INVITE | Y | Y | — | 013 |
| WORKSPACE_INVITATION_MANAGE | Y | Y | — | 016,018 |
| PROJECT_CREATE | Y | Y | — | 019 |
| PROJECT_METADATA_LIST | Y | Y | — | 020 |
| PROJECT_MEMBER_INVITE | Y | Y | — | 014 |
| PROJECT_MEMBER_ADD | Y | Y | — | 021 |
| PROJECT_MEMBER_ROLE_UPDATE | Y | Y | — | 022 |
| PROJECT_MEMBER_REMOVE | Y | Y | — | 023 |
| PROJECT_INVITATION_MANAGE | Y | Y | — | 016,018 |
| WORKSPACE_AUDIT_VIEW | Y | Y | — | 045 |

Workspace üzerinden proje yönetim izinleri yalnız aynı Workspace içindeki hedef projenin üyelik ve davet yönetimine ilişkindir; görev, teslim, proje audit veya proje güvenlik ayarlarına erişim sağlamaz. Üyelik yönetim ekranları minimum gerekli kimlik/rol bilgilerini döndürür. MEMBER kendi üyeliği ve yetkili projelerini görebilir. Son OWNER ayrılamaz; ADMIN, OWNER veya diğer ADMIN üzerinde rol değiştirme/çıkarma yapamaz (öneri).

## 5. Project kapsamı

PA = PROJECT_ADMIN, PM = PROJECT_MANAGER, TL = TECH_LEAD, DEV = DEVELOPER, V = VIEWER.

| İzin | PA | PM | TL | DEV | V | FR |
|---|---|---|---|---|---|---|
| PROJECT_VIEW | Y | Y | Y | Y | Y | 020 |
| PROJECT_MEMBER_INVITE | Y | K | K | — | — | 014 |
| PROJECT_INVITATION_MANAGE | Y | K | K | — | — | 016,018 |
| PROJECT_MEMBER_ADD | Y | K | K | — | — | 021 |
| PROJECT_MEMBER_ROLE_UPDATE | Y | — | — | — | — | 022 |
| PROJECT_MEMBER_REMOVE | Y | — | — | — | — | 023 |
| PROJECT_LEAVE | S | S | S | S | S | 023 |
| PROJECT_SETTINGS_UPDATE | Y | — | — | — | — | 024 |
| PROJECT_PERMISSIONS_UPDATE | Y | — | — | — | — | 025 |
| TASK_CREATE | Y | Y | Y | K | — | 027 |
| TASK_ASSIGN | Y | Y | Y | — | — | 028 |
| TASK_VIEW | Y | Y | Y | Y | Y | 029 |
| TASK_CLAIM | K | K | K | Y | — | 030 |
| TASK_START | K/S | K/S | K/S | S | — | 031 |
| TASK_UPDATE_METADATA | Y | Y | Y | — | — | 032 |
| TASK_UPDATE_OWN | K/S | K/S | K/S | S | — | 032 |
| TASK_PROGRESS_NOTE | K/S | K/S | K/S | S | — | 033 |
| TASK_TECHNICAL_INFO | K/S | K/S | K/S | S | — | 034 |
| TASK_RELEASE_OWN | K/S | K/S | K/S | S | — | 035 |
| TASK_RELEASE_MANAGED | Y | Y | Y | — | — | 035 |
| TASK_SUBMIT | K/S | K/S | K/S | S | — | 037 |
| REVIEW_QUEUE_VIEW | Y | Y | K | — | — | 038 |
| TASK_APPROVE | Y | Y | K | — | — | 039 |
| TASK_REQUEST_REVISION | Y | Y | K | — | — | 040 |
| TASK_RESUBMIT | K/S | K/S | K/S | S | — | 041 |
| SUBMISSION_HISTORY_VIEW | Y | Y | Y | Y | Y | 042 |
| PROJECT_AUDIT_VIEW | Y | Y | K | — | — | 045 |

PM inceleme izinleri başlangıçta açık önerilir; TL için kapalıdır. Viewer teslim geçmişini salt okunur görür; güvenlik audit kayıtlarını göremez. TASK_UPDATE_OWN yalnız ilerleme/teknik alanları kapsar; atama, durum, öncelik ve güvenlik alanları ayrı komutlardır. Yönetici metadata güncellemesi de durum/atama değiştiremez. DONE görevlerin iş içeriği ve eski teslimler değiştirilemez (öneri).

## 6. Rol verme sınırları

| Yetkili | Verebileceği roller (öneri) |
|---|---|
| Workspace OWNER | ADMIN, MEMBER; OWNER yalnız sahiplik devriyle |
| Workspace ADMIN | MEMBER |
| Workspace OWNER / ADMIN (proje yönetimi) | PROJECT_ADMIN, PROJECT_MANAGER, TECH_LEAD, DEVELOPER, VIEWER |
| PROJECT_ADMIN | PROJECT_MANAGER, TECH_LEAD, DEVELOPER, VIEWER |
| PROJECT_MANAGER / TECH_LEAD | DEVELOPER, VIEWER; yalnız ilgili davet/ekleme izni açıksa |

Kendi rolünü değiştirme, kendini davet ederek yükseltme ve mevcut üyeliği davetle sessizce yükseltme yasaktır. PROJECT_ADMIN diğer PROJECT_ADMIN üyelerini değiştiremez/çıkaramaz; Workspace yönetimi bu işlemi son aktif proje yöneticisini koruyarak yapabilir. Workspace ADMIN'in proje rolü verme yetkisi Workspace OWNER tarafından verilen yönetim yetkisidir, Workspace rolünü yükseltmez. İlk proje yöneticisi proje oluşturma transaction'ında atanır. Son aktif yönetici ayrılmadan önce yeni yönetici atanır (öneri). Hesap güvenliği için zorunlu askıya alma geciktirilmez; yönetici kalmadığında Workspace yönetimi kurtarma ataması yapar.

## 7. Yapılandırılabilir politikalar

| Ayar | Varsayılan öneri | Etki |
|---|---|---|
| allowExternalProjectInvitations (Workspace) | false | Dış e-posta davetinde sınırlı MEMBER oluşturulabilmesi |
| allowManagerInvite / allowTechLeadInvite | false | Alt rol daveti ve kendi yetki sınırındaki davet yönetimi |
| allowManagerAddMember / allowTechLeadAddMember | false | Mevcut Workspace üyesini alt rolle ekleme |
| allowDeveloperCreateTask | false | Görev oluşturma |
| allowAdminWork / allowManagerWork / allowTechLeadWork | false | Kendi görevini üstlenme, başlama, güncelleme, bırakma, teslim |
| allowTechLeadReview | false | İnceleme kuyruğu, onay ve revizyon |
| allowTechLeadAuditView | false | Proje audit görünümü |
| reviewRequired | true | Yeni teslimin IN_REVIEW veya DONE olması |
| submissionNotesRequired | true | Teslim notu doğrulaması |

Kişisel projede oluşturucuya PROJECT_ADMIN üyeliği atanır; allowAdminWork=true ve reviewRequired=false başlangıç profili önerilir. Bunlar ayrı rol veya tenant tipi gerektirmez. Proje yöneticisi yalnız önceden tanımlanmış ayarları değiştirebilir; tenant izolasyonu, kendi teslimini inceleme yasağı ve rol verme sınırları değiştirilemez. Kendi rolüne çalışma izni açma, önceden tanımlı ve açıkça izin verilen görev yürütme özelliğidir; yönetim rolü yükseltmesi değildir. Çalışma iznini kapatmadan önce aktif sorumluluklar çözülmeli; bekleyen incelemeler otomatik kapanmamalı. İnceleme zorunluysa uygun bağımsız inceleyici bulunması operasyonel ön koşuldur; yoksa görev bekler, onay atlanmaz.

## 8. İşlem bazlı zorunlu kontroller

| İşlem | Ek kontrol |
|---|---|
| Davet | Güncel gönderen yetkisi, hedef rol, kapsam, token süresi ve e-posta; kabul atomik |
| Atama | Aktif hedef proje üyesi ve görev yürütme izni; normal atama TODO ile sınırlı önerilir |
| Claim | Atanmamış TODO; atomik koşullu güncelleme |
| Start | TODO ve kendi ataması |
| Release | IN_PROGRESS; sorumlu veya yetkili yönetici; geçmiş korunur |
| Progress / teknik bilgi | Kendi IN_PROGRESS görevi; teknik alanlar yalnız yazılım görevinde |
| Submit / resubmit | Kendi IN_PROGRESS görevi, geçerli alanlar; yeni teslim kaydı |
| Approve / revision | IN_REVIEW, güncel PENDING_REVIEW teslim, aktif yetkili farklı inceleyici; revizyon notu zorunlu |
| Üye çıkarma | Son yönetici/sahip kontrolü; açık görev politikası; geçmiş korunur |
| Audit | Kapsama uygun filtreleme; token/şifre gösterilmez; normal kullanıcı yazamaz |

FR-026 tüm korumalı işlemlerde zorunludur. FR-044 audit yazımı sistem sorumluluğudur; kullanıcı izni değildir. Kritik değişiklik ve audit aynı transaction içinde kaydedilir. AD-05 önerisi: normal çıkarmadan önce IN_PROGRESS görevler havuza döndürülür veya geçerli iş akışıyla yeniden atanır; IN_REVIEW teslimi korunur. Güvenlik iptalinde erişim hemen kesilir, çözülmemiş görevler yöneticiye bildirilir. Çıkarılan kullanıcının revizyon gereken görevi için yeniden atama kurtarma akışı henüz açık karardır.

## 9. Backend uygulama yaklaşımı

```text
Request -> Authentication -> Active account -> Resource lookup scoped to tenant
        -> Active membership / explicit management scope -> Permission check
        -> Ownership + state + policy check -> Transaction + audit
```

Spring Security kimlik doğrulama ve kaba platform kontrolleri; service katmanı kaynak bazlı yetkilendirme ve iş kuralları. JWT içindeki rol bilgisi tek başına yeterli değildir; güncel üyelik ve ayarlar doğrulanır. Angular guard ve buton görünürlüğü yalnız UX. Kapsam istemciden gelen ID ile güvenilir sayılmaz. Listeler, sayımlar, arama ve geçmiş sorguları da kapsam filtreli olmalıdır. Yetkisiz özel kaynaklarda bilgi sızıntısını önleyen tutarlı 404/403 politikası API tasarımında belirlenir.

## 10. Yetkilendirme kabul testleri

| ID | Senaryo | Beklenen |
|---|---|---|
| RB-01 | Platform admin özel görevi açar (üyelik yok) | Ret |
| RB-02 | Workspace OWNER proje üyesi değil | Metadata var, içerik yok |
| RB-03 | Workspace A üyesi B kaynağına istek yapar | Ret |
| RB-04 | Aynı Workspace, farklı özel proje | Ret |
| RB-05 | TL davet izni kapalı | Ret |
| RB-06 | TL izin açıkken PROJECT_ADMIN davet eder | Ret |
| RB-07 | TL izin açıkken DEVELOPER davet eder | Diğer koşullar geçerliyse başarı |
| RB-08 | Dış davet Workspace politikası kapalı | Ret |
| RB-09 | Davet gönderen yetkisini kaybetmiş | Kabul reddedilir |
| RB-10 | Developer başkasının görevini teslim eder | Ret |
| RB-11 | Yetkili yönetici kendi teslimini onaylar | Ret |
| RB-12 | Viewer doğrudan API ile görev oluşturur | Ret |
| RB-13 | Üyeliği kaldırılan kullanıcı eski token ile erişir | Ret |
| RB-14 | Son OWNER ayrılır | Ret |
| RB-15 | İki kişi aynı görevi üstlenir | Tek başarı |
| RB-16 | Onay beklerken reviewRequired kapanır | Otomatik DONE olmaz |
| RB-17 | Kişisel proje sahibi onaysız geçerli teslim yapar | DONE / AUTO_COMPLETED |
| RB-18 | Genel PATCH ile status veya assignee değiştirilir | Ret |
| RB-19 | Workspace ADMIN kendisini OWNER yapar | Ret |
| RB-20 | Proje üyeliği iptali diğer projeyi etkiler | Etkilemez |

## 11. ER tasarımına aktarılacak kararlar

User, Workspace, WorkspaceMember, Project, ProjectMember, Role, Permission, RolePermission, WorkspaceSettings, ProjectSettings, Invitation, Task, TaskSubmission, TaskReview, ActivityLog. Sabit rol/izinlerin kod enum veya seed tabloları olarak saklanması ER aşamasında kararlaştırılacak; kullanıcı tanımlı rol MVP dışında. Üyelik benzersizliği, kapsam FK'leri, aktif üyelik ve tek sorumlu kısıtları modellenmeli. Rol izinleri ile proje ayarları birbirine karıştırılmamalı.

## 12. Açık kararlar ve doğrulama

AD-01–09 önceki belgelerdeki açık kararlar korunmuştur; bu dosya önerilen başlangıç matrisidir. Özellikle PM/TL davet ve inceleme varsayılanları, Workspace ADMIN rol verme sınırı, kişisel proje profili, dış davet varsayılanı, Viewer geçmiş erişimi ve aktif görev kurtarma akışı kullanıcı onayı gerektirir. Önceki 02, 03 ve 08 belgeleriyle karşılaştırılmıştır; çalışan backend veya güvenlik testleri yapılmamıştır. Bir sonraki aşama: `10-er-diagram.md`.
