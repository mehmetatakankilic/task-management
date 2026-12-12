# 03 — Functional Requirements | Fonksiyonel Gereksinimler

**Sürüm:** 0.1  
**Durum:** Tasarım taslağı — onay bekliyor  
**Referanslar:** [Project Overview](01-project-overview.md), [Actor Definitions](02-actor-definitions.md)

## 1. Amaç ve okuma kuralları

Bu belge MVP işlevlerini tanımlar. FR kimlikleri Use Case, API ve kabul testlerinde korunacaktır. Aktör listeleri tek başına izin vermez; kapsam, aktif üyelik ve izin kontrolleri birlikte uygulanır. Her gereksinim MVP kapsamındadır; açık politika kararları aşağıda ayrıca işaretlenmiştir.

## 2. Kimlik ve hesap yönetimi

### FR-001 — Kayıt

- **Aktör:** ACT-01, ACT-03
- **Ön koşul:** Geçerli e-posta ve hesap bilgileri
- **İş kuralı / sonuç:** Kullanıcı kendi hesabını oluşturur. Aynı e-posta için ikinci hesap oluşturulmaz.
- **Kabul kriteri:** Kayıt sonrası doğrulama beklenir; doğrulanmamış hesap özel kaynaklara erişemez.

### FR-002 — E-posta doğrulama

- **Aktör:** ACT-02, ACT-13
- **Ön koşul:** Geçerli doğrulama bağlantısı
- **İş kuralı / sonuç:** E-posta doğrulanır; bağlantı tekrar kullanılamaz.
- **Kabul kriteri:** Geçersiz veya süresi dolmuş bağlantı reddedilir.

### FR-003 — Giriş

- **Aktör:** ACT-01, ACT-03
- **Ön koşul:** Geçerli hesap bilgileri
- **İş kuralı / sonuç:** Aktif hesap için oturum açılır.
- **Kabul kriteri:** Yanlış bilgiler veya pasif hesap erişim sağlamaz.

### FR-004 — Çıkış

- **Aktör:** ACT-02
- **Ön koşul:** Aktif oturum
- **İş kuralı / sonuç:** Oturum sonlandırılır.
- **Kabul kriteri:** Sonlandırılan oturumla korumalı işlem yapılamaz.

### FR-005 — Şifre sıfırlama

- **Aktör:** ACT-01, ACT-13
- **Ön koşul:** Şifre sıfırlama talebi
- **İş kuralı / sonuç:** Süreli tek kullanımlık bağlantıyla yeni şifre belirlenir.
- **Kabul kriteri:** Talep yanıtı hesabın varlığını ifşa etmez; kullanılmış bağlantı reddedilir.

### FR-006 — Profil yönetimi

- **Aktör:** ACT-02
- **Ön koşul:** Aktif oturum
- **İş kuralı / sonuç:** Kullanıcı kendi profil bilgilerini görüntüler ve günceller.
- **Kabul kriteri:** Başka hesabın profili yetkisiz değiştirilemez.

## 3. Workspace yönetimi

### FR-007 — Workspace oluşturma

- **Aktör:** ACT-02
- **Ön koşul:** Doğrulanmış aktif hesap
- **İş kuralı / sonuç:** Kullanıcı isim belirleyerek çalışma alanı oluşturur ve OWNER olur.
- **Kabul kriteri:** Tek kişilik alan da oluşturulabilir; başka alanların üyelikleri değişmez.

### FR-008 — Workspace listeleme ve geçiş

- **Aktör:** ACT-02
- **Ön koşul:** Aktif oturum
- **İş kuralı / sonuç:** Kullanıcının aktif üye olduğu alanlar listelenir ve seçilebilir.
- **Kabul kriteri:** Üye olunmayan alan listelenmez; kimlik değiştirilerek erişilemez.

### FR-009 — Workspace ayarları

- **Aktör:** ACT-05, ACT-06
- **Ön koşul:** İlgili ayar izni
- **İş kuralı / sonuç:** Alan adı ve izin verilen genel ayarlar güncellenir.
- **Kabul kriteri:** Başka alanın ayarları etkilenmez.

### FR-010 — Workspace üyelerini yönetme

- **Aktör:** ACT-05, ACT-06
- **Ön koşul:** Üye yönetimi izni
- **İş kuralı / sonuç:** Yetkili kişi üyeleri listeler ve izin verilen rolleri değiştirir.
- **Kabul kriteri:** Kendi yetkisini yükseltemez; son Owner kaldırılamaz.

### FR-011 — Sahiplik devri

- **Aktör:** ACT-05
- **Ön koşul:** Aktif hedef Workspace üyesi
- **İş kuralı / sonuç:** Sahiplik yetkili işlemle devredilir.
- **Kabul kriteri:** İşlem sonunda en az bir aktif Owner bulunur.

### FR-012 — Workspace üyeliğini sonlandırma

- **Aktör:** ACT-05, ACT-06, ACT-07
- **Ön koşul:** Çıkarma izni veya kendi üyeliğinden ayrılma
- **İş kuralı / sonuç:** İlgili üyelik ve bağlı proje erişimleri sonlandırılır.
- **Kabul kriteri:** Diğer alanlar etkilenmez; son Owner ayrılmadan sahipliği devreder.

## 4. Davet ve katılım

### FR-013 — Workspace daveti

- **Aktör:** ACT-05, ACT-06, ACT-13
- **Ön koşul:** Davet ve hedef rol verme izni
- **İş kuralı / sonuç:** E-posta ve Workspace rolüyle bekleyen davet oluşturulur, bağlantı gönderilir.
- **Kabul kriteri:** Kabul edilmeden üyelik verilmez; proje erişimi otomatik açılmaz.

### FR-014 — Proje daveti

- **Aktör:** ACT-08, ACT-09, ACT-10, ACT-05, ACT-06, ACT-13
- **Ön koşul:** Hedef projede davet ve rol verme izni
- **İş kuralı / sonuç:** E-posta ve proje rolüyle hedef projeye davet gönderilir.
- **Kabul kriteri:** Yetkisiz rol veya başka projeye davet reddedilir.

### FR-015 — Davet kabulü

- **Aktör:** ACT-03
- **Ön koşul:** Doğrulanmış eşleşen e-posta, geçerli davet
- **İş kuralı / sonuç:** Mevcut hesapla veya kayıt sonrası davet kabul edilir; gerekiyorsa sınırlı MEMBER üyeliği oluşturulur.
- **Kabul kriteri:** Üyelikler atomik oluşturulur; tekrar kabul çift üyelik yaratmaz; mevcut rol sessizce yükseltilmez.

### FR-016 — Davet iptali ve yeniden gönderme

- **Aktör:** Yetkili davet yöneticisi
- **Ön koşul:** Bekleyen veya süresi dolmuş davet
- **İş kuralı / sonuç:** Davet iptal edilir veya yeni bağlantı üretilir.
- **Kabul kriteri:** Eski bağlantı geçersiz olur; kabul edilmiş üyelik davet iptaliyle silinmez.

### FR-017 — Davet geçerlilik kontrolü

- **Aktör:** ACT-03
- **Ön koşul:** Davet bağlantısı
- **İş kuralı / sonuç:** Sistem süre, kullanım, iptal, e-posta ve güncel davet yetkisini doğrular.
- **Kabul kriteri:** Geçersiz davet erişim sağlamaz; özel proje içeriği açılmaz.

### FR-018 — Davet takibi

- **Aktör:** Yetkili davet yöneticisi
- **Ön koşul:** İlgili kapsamda davet yönetimi izni
- **İş kuralı / sonuç:** Bekleyen, kabul edilen, iptal edilen ve süresi dolan davetler görüntülenir.
- **Kabul kriteri:** Başka kapsamın davetleri görüntülenemez.

## 5. Proje yönetimi ve yetkilendirme

### FR-019 — Proje oluşturma

- **Aktör:** ACT-05, ACT-06
- **Ön koşul:** Aktif Workspace ve proje oluşturma izni
- **İş kuralı / sonuç:** Proje ilgili alanda varsayılan ayarlar ve ilk proje yöneticisiyle oluşturulur.
- **Kabul kriteri:** Proje başka alana bağlanamaz; başlangıç yöneticisi olmadan oluşmaz.

### FR-020 — Proje listeleme ve görüntüleme

- **Aktör:** ACT-02
- **Ön koşul:** Aktif üyelik ve ilgili erişim izni
- **İş kuralı / sonuç:** Kullanıcı yetkili olduğu projeleri ve izin verilen içeriği görür.
- **Kabul kriteri:** Workspace yönetim metadatası ile özel proje içeriği erişimi ayrı değerlendirilir.

### FR-021 — Mevcut üyeyi projeye ekleme

- **Aktör:** Yetkili proje veya Workspace yöneticisi
- **Ön koşul:** Aktif Workspace üyesi ve rol verme izni
- **İş kuralı / sonuç:** Kullanıcı hedef projeye seçilen rolle eklenir.
- **Kabul kriteri:** Başka alandaki üye eklenemez; çift üyelik oluşmaz.

### FR-022 — Proje rolü değiştirme

- **Aktör:** ACT-08, ACT-05, ACT-06
- **Ön koşul:** Rol yönetimi ve hedef rol verme izni
- **İş kuralı / sonuç:** Üyenin proje rolü değiştirilir.
- **Kabul kriteri:** Değişiklik diğer projeleri etkilemez; yetki yükseltme engellenir.

### FR-023 — Proje üyeliğini sonlandırma

- **Aktör:** Yetkili yönetici veya ilgili üye
- **Ön koşul:** Aktif üyelik ve işlem izni
- **İş kuralı / sonuç:** Proje erişimi kaldırılır, geçmiş korunur.
- **Kabul kriteri:** Diğer proje üyelikleri etkilenmez; açık görev politikası uygulanır.

### FR-024 — Proje yapılandırması

- **Aktör:** ACT-08
- **Ön koşul:** Ayar değiştirme izni
- **İş kuralı / sonuç:** Yetkili kişi proje adı, görev kuralları ve izin verilen ayarları düzenler.
- **Kabul kriteri:** Başka proje etkilenmez; güvenlik sınırları kapatılamaz.

### FR-025 — Proje izinlerini yapılandırma

- **Aktör:** ACT-08
- **Ön koşul:** İzin yönetimi yetkisi
- **İş kuralı / sonuç:** Sabit roller için izin verilen seçenekler düzenlenir.
- **Kabul kriteri:** Kullanıcı kendisine veya başkasına devredemeyeceği yetkiyi veremez.

### FR-026 — Kapsam ve izin doğrulama

- **Aktör:** Tüm aktörler
- **Ön koşul:** Her korumalı işlem
- **İş kuralı / sonuç:** Sistem aktif hesap, üyelik, kaynak ilişkisi, izin ve işlem koşullarını doğrular.
- **Kabul kriteri:** Yetkisiz doğrudan istekler ve çapraz Workspace/Project erişimi reddedilir.

## 6. Görev yönetimi

### FR-027 — Görev oluşturma

- **Aktör:** ACT-08, ACT-09, ACT-10; izinli ACT-11
- **Ön koşul:** Görev oluşturma izni
- **İş kuralı / sonuç:** Başlık, açıklama, tür, öncelik ve isteğe bağlı tarih ile TODO görevi oluşturulur.
- **Kabul kriteri:** Zorunlu alanlar eksikse kayıt yapılmaz.

### FR-028 — Görev atama

- **Aktör:** Yetkili proje üyesi
- **Ön koşul:** Atama izni ve aktif uygun hedef üye
- **İş kuralı / sonuç:** Göreve tek ana sorumlu atanır veya görev havuzunda bırakılır.
- **Kabul kriteri:** Başka proje üyesine atama yapılamaz; atama tek başına durumu değiştirmez.

### FR-029 — Görev panosu

- **Aktör:** Yetkili proje üyeleri
- **Ön koşul:** Proje ve görev görüntüleme izni
- **İş kuralı / sonuç:** Görevler TODO, IN_PROGRESS, IN_REVIEW, DONE sütunlarında görüntülenir.
- **Kabul kriteri:** Görünürlük politikası uygulanır; başka proje verisi gelmez.

### FR-030 — Görev üstlenme

- **Aktör:** ACT-11 ve izinli diğer üyeler
- **Ön koşul:** Atanmamış TODO görevi ve üstlenme izni
- **İş kuralı / sonuç:** Görev kullanıcıya atanır ve IN_PROGRESS olur.
- **Kabul kriteri:** Eş zamanlı iki talebin yalnızca biri başarılı olur.

### FR-031 — Atanmış göreve başlama

- **Aktör:** Görev sorumlusu
- **Ön koşul:** Kendisine atanmış TODO görevi
- **İş kuralı / sonuç:** Durum IN_PROGRESS olur.
- **Kabul kriteri:** Başka kişinin görevi yetkisiz başlatılamaz.

### FR-032 — Görev bilgilerini güncelleme

- **Aktör:** Yetkili yönetici veya görev sorumlusu
- **Ön koşul:** Alan bazlı güncelleme izni
- **İş kuralı / sonuç:** İzin verilen görev bilgileri değiştirilir.
- **Kabul kriteri:** Sorumlu kişi durum veya atamayı genel güncelleme yoluyla atlatamaz.

### FR-033 — İlerleme notu ekleme

- **Aktör:** Görev sorumlusu
- **Ön koşul:** IN_PROGRESS ve güncelleme izni
- **İş kuralı / sonuç:** Yapılan işler ve ilerleme bilgileri kaydedilir.
- **Kabul kriteri:** Not görev ve yazarıyla ilişkilendirilir.

### FR-034 — Teknik bilgileri ekleme

- **Aktör:** Görev sorumlusu
- **Ön koşul:** Yazılım görevi ve güncelleme izni
- **İş kuralı / sonuç:** Branch ve MR bağlantısı manuel kaydedilir.
- **Kabul kriteri:** Genel görevlerde teknik alanlar zorunlu tutulmaz; otomatik merge yapılmaz.

### FR-035 — Görevi bırakma

- **Aktör:** Görev sorumlusu veya yetkili yönetici
- **Ön koşul:** IN_PROGRESS ve bırakma izni
- **İş kuralı / sonuç:** Sorumlu kaldırılır, görev TODO olur.
- **Kabul kriteri:** Geçmiş notlar korunur; incelemedeki görev doğrudan bırakılamaz.

### FR-036 — Görevlerim

- **Aktör:** ACT-02
- **Ön koşul:** Aktif üyelikler
- **İş kuralı / sonuç:** Kullanıcı kendisine atanmış erişilebilir görevleri listeler.
- **Kabul kriteri:** Üyeliği kaldırılan projenin görevleri listelenmez.

## 7. Teslim ve inceleme

### FR-037 — Görev teslimi

- **Aktör:** Görev sorumlusu
- **Ön koşul:** IN_PROGRESS ve teslim izni
- **İş kuralı / sonuç:** Teslim kaydı oluşturulur; gerekli not ve teknik alanlar doğrulanır.
- **Kabul kriteri:** Onay zorunluysa IN_REVIEW, değilse DONE olur; eksik teslim reddedilir.

### FR-038 — İnceleme kuyruğu

- **Aktör:** Yetkili inceleyici
- **Ön koşul:** İnceleme izni
- **İş kuralı / sonuç:** Erişilebilir IN_REVIEW görevleri ve teslimleri listelenir.
- **Kabul kriteri:** Başka projenin teslimi görüntülenmez.

### FR-039 — Görev onaylama

- **Aktör:** Yetkili inceleyici
- **Ön koşul:** IN_REVIEW, güncel teslim, onay izni
- **İş kuralı / sonuç:** İnceleme kaydı oluşturulur ve görev DONE olur.
- **Kabul kriteri:** Kendi teslimini onaylama ve aynı teslimi ikinci kez karara bağlama reddedilir.

### FR-040 — Revizyon isteme

- **Aktör:** Yetkili inceleyici
- **Ön koşul:** IN_REVIEW, güncel teslim, inceleme izni
- **İş kuralı / sonuç:** Zorunlu açıklama ile revizyon kaydı oluşturulur; görev IN_PROGRESS olur.
- **Kabul kriteri:** Sorumlu korunur; eski teslim değişmez.

### FR-041 — Yeniden teslim

- **Aktör:** Görev sorumlusu
- **Ön koşul:** Revizyon sonrası IN_PROGRESS
- **İş kuralı / sonuç:** Yeni teslim kaydı oluşturulur ve geçerli teslim akışı uygulanır.
- **Kabul kriteri:** Önceki teslim ve incelemeler korunur.

### FR-042 — Teslim geçmişi

- **Aktör:** Yetkili proje üyesi
- **Ön koşul:** Görev ve geçmiş görüntüleme izni
- **İş kuralı / sonuç:** Teslimler ve inceleme kararları kronolojik görüntülenir.
- **Kabul kriteri:** Geçmiş kararlar normal görev güncellemesiyle değiştirilemez.

## 8. Platform yönetimi ve denetim

### FR-043 — Platform operasyonel yönetimi

- **Aktör:** ACT-04
- **Ön koşul:** Platform yönetim izni
- **İş kuralı / sonuç:** Hesap ve Workspace operasyonel metadatası görüntülenir; izinli durum işlemleri yapılır.
- **Kabul kriteri:** Özel proje içeriğine varsayılan erişim verilmez.

### FR-044 — İşlem geçmişi kaydetme

- **Aktör:** Sistem
- **Ön koşul:** Başarılı kritik işlem
- **İş kuralı / sonuç:** Üyelik, rol, davet, ayar, atama, teslim ve durum değişiklikleri aktör, zaman ve kaynakla kaydedilir.
- **Kabul kriteri:** Normal kullanıcı geçmiş kayıtlarını değiştiremez; şifre ve token kaydedilmez.

### FR-045 — İşlem geçmişi görüntüleme

- **Aktör:** Yetkili yönetici veya proje üyesi
- **Ön koşul:** İlgili geçmiş görüntüleme izni
- **İş kuralı / sonuç:** Kapsama uygun kayıtlar listelenir.
- **Kabul kriteri:** Başka alanın kayıtları veya yetkisiz hassas bilgiler gösterilmez.

## 9. Ortak durum geçişleri

| Başlangıç | Hedef | İşlem |
|---|---|---|
| TODO | IN_PROGRESS | Üstlenme veya başlama |
| IN_PROGRESS | TODO | Yetkili bırakma |
| IN_PROGRESS | IN_REVIEW | Onay gerektiren teslim |
| IN_PROGRESS | DONE | Onay gerektirmeyen teslim |
| IN_REVIEW | IN_PROGRESS | Revizyon |
| IN_REVIEW | DONE | Yetkili onay |

Diğer geçişler MVP için reddedilir. Yeniden açma ve iptal ayrı karar gerektirir.

## 10. Açık kararlar ve önerilen başlangıç politikaları

| ID | Konu | Öneri (henüz onaylanmadı) |
|---|---|---|
| AD-01 | Workspace yönetimi ve içerik erişimi | Özel proje içeriği için açık proje üyeliği; yönetim metadatası ayrı. |
| AD-02 | Rol sayısı | Her üyelikte tek sabit rol; yapılandırılabilir sınırlı izinler. |
| AD-03 | Teknik lider daveti | İzin verilirse yalnızca DEVELOPER ve VIEWER. |
| AD-04 | Yönetici görev üstlenmesi | Açık izinle mümkün; kendi teslimini onaylayamaz. |
| AD-05 | Üye çıkarma ve açık görevler | Normal çıkarma öncesi yeniden atama veya havuza iade; güvenlik amaçlı erişim iptali geciktirilmez, açık işler yöneticiye bildirilir. IN_REVIEW teslimleri korunur. |
| AD-06 | Proje daveti | Gerekirse sınırlı Workspace MEMBER üyeliği, başka projelere erişim yok. |
| AD-07 | Davet süresi | Öneri: 7 gün; yeniden gönderim eski tokenı iptal eder. |
| AD-08 | Ayar değişiklikleri | Devam eden incelemeleri geriye dönük otomatik tamamlamama; kesin politika RBAC ve state tasarımında. |
| AD-09 | Hesap silme, arşivleme, saklama | Ayrı yaşam döngüsü ve veri saklama politikası gerekir; fiziksel silme MVP kapsamında tanımlanmadı. |

## 11. MVP dışında

Ödeme, özel roller ve görev durumları, sprint, Gantt, sohbet, otomatik GitLab/GitHub entegrasyonu, SSO, gelişmiş raporlama. Görev yorumları ve uygulama içi bildirimler önceki model önerilerinde bulunuyordu; bu taslakta zorunlu MVP işlevi olarak kesinleştirilmemiştir.

## 12. Sonraki aşama

`04-non-functional-requirements.md`: güvenlik, veri izolasyonu, performans, erişilebilirlik, güvenilirlik ve bakım kriterleri. Ardından Use Case diyagramları ve FR izlenebilirliği.
