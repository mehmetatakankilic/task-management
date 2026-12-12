# 02 — Actor Definitions | Aktör Tanımları

**Sürüm:** 0.1  
**Durum:** Tasarım taslağı — onay bekliyor  
**Referans:** [01-project-overview.md](01-project-overview.md)

## 1. Amaç

Sistemle etkileşime giren aktörleri, sorumluluklarını ve erişim sınırlarını tanımlamak. Bu belge fonksiyonel gereksinimler, Use Case diyagramı ve RBAC izin matrisi için temel oluşturur.

Aktör bir etkileşim rolüdür; ayrı bir kullanıcı hesabı veya veri tabanı tablosu olmak zorunda değildir. Bir hesap birden fazla aktör rolünü üstlenebilir.

## 2. Yetki kapsamları

| Kapsam | Kaynak | Yetkinin sınırı |
|---|---|---|
| Platform | Uygulama | Teknik ve operasyonel yönetim |
| Workspace | Çalışma alanı | İlgili kurum, ekip veya kişisel alan |
| Project | Proje | İlgili projenin üyeleri, görevleri ve ayarları |
| Personal | Kullanıcı hesabı | Kendi profil ve hesap işlemleri |

## 3. Aktör kataloğu

| ID | Aktör | Kapsam |
|---|---|---|
| ACT-01 | Visitor | Genel |
| ACT-02 | Authenticated User | Kişisel |
| ACT-03 | Invitee | Davet |
| ACT-04 | Platform Administrator | Platform |
| ACT-05 | Workspace Owner | Workspace |
| ACT-06 | Workspace Administrator | Workspace |
| ACT-07 | Workspace Member | Workspace |
| ACT-08 | Project Administrator | Project |
| ACT-09 | Project Manager | Project |
| ACT-10 | Technical Lead | Project |
| ACT-11 | Developer | Project |
| ACT-12 | Viewer | Project |
| ACT-13 | Email Service | Harici sistem |

## 4. Genel aktörler

### ACT-01 — Visitor (Ziyaretçi)

- Kayıt ve giriş işlemlerini başlatır; şifre sıfırlama talep edebilir.
- Özel çalışma alanlarına, projelere ve görevlere erişemez.

### ACT-02 — Authenticated User (Kimliği doğrulanmış kullanıcı)

- Kendi profilini ve hesabını yönetir.
- E-postası doğrulandıktan sonra çalışma alanı oluşturabilir ve davet kabul edebilir.
- Yetkili olduğu çalışma alanları ve projeler arasında geçiş yapabilir.
- Hesap sahibi olmak başka bir kurumun verilerine erişim sağlamaz.

### ACT-03 — Invitee (Davet edilen kişi)

- Mevcut hesabıyla giriş yapar veya davet edilen e-posta ile kayıt olur.
- E-posta doğrulaması ve geçerli davet kontrolü sonrasında daveti kabul edebilir.
- Kabul öncesinde hedef projenin özel içeriğine erişemez.
- Davet edilen kişi ayrı bir kalıcı sistem rolü değildir.

## 5. Platform aktörü

### ACT-04 — Platform Administrator (`PLATFORM_ADMIN`)

- Platformun çalışma durumunu, operasyonel kayıtlarını ve hesap durumlarını yönetir.
- Güvenlik veya kötüye kullanım durumunda hesap ya da çalışma alanını askıya alabilir (önerilen politika).
- Varsayılan olarak müşteri görevlerine, teslimlerine veya proje içeriklerine erişmez.
- Kurum adına görev dağıtmaz ve proje üyeliğini rutin olarak yönetmez.
- Olağanüstü destek erişimi ilk sürümde kapsam dışıdır.

## 6. Workspace aktörleri

### ACT-05 — Workspace Owner (`OWNER`)

- Çalışma alanını oluşturur ve yönetir; ilk sahip oluşturucu kullanıcıdır.
- Üye davet eder, üyelikleri yönetir, Workspace Admin atar.
- Proje oluşturur ve ilk proje yöneticisini belirler.
- Çalışma alanı ayarlarını yönetir; sahipliği devredebilir.
- Son Owner, sahiplik devri olmadan kaldırılamaz.
- Başka Workspace üzerinde bu yetkiler geçerli değildir.

### ACT-06 — Workspace Administrator (`ADMIN`)

- Kendi çalışma alanındaki üyeleri, davetleri ve projeleri yönetir.
- İzin verilen proje yönetim rollerini atar.
- Sahiplik devri yapamaz veya Owner yetkisini kendisine veremez.
- Platform yönetimine erişemez.

### ACT-07 — Workspace Member (`MEMBER`)

- Çalışma alanına üyedir; yalnızca yetkili olduğu projelere erişir.
- Workspace üyeliği tek başına proje üyeliği veya yönetim yetkisi sağlamaz.
- Doğrudan proje davetinde gerekli sınırlı Workspace üyeliği oluşturulabilir.

## 7. Project aktörleri

### ACT-08 — Project Administrator (`PROJECT_ADMIN`)

- Proje ayarlarını, üyelerini ve izin verilen rol atamalarını yönetir.
- Görev akışı kurallarını ve proje bazlı yetkileri yapılandırır.
- Proje görevlerini yönetebilir; inceleme yetkisi varsa teslimleri değerlendirir.
- Workspace veya Platform seviyesinde yetki veremez.

### ACT-09 — Project Manager (`PROJECT_MANAGER`)

- Görev oluşturur, önceliklendirir, atar ve ilerlemeyi takip eder.
- Görev havuzunu yönetir; izin kapsamında görevleri yeniden atar.
- Proje politikası izin veriyorsa üye davet eder ve teslimleri inceler.
- Proje güvenlik ayarlarını varsayılan olarak değiştiremez.

### ACT-10 — Technical Lead (`TECH_LEAD`)

- Teknik görevleri oluşturur, dağıtır ve teknik inceleme yapar.
- Teslim notlarını, branch ve Merge Request bilgilerini kontrol eder.
- Proje politikası izin veriyorsa onay verir, revizyon ister ve geliştirici davet eder.
- Davet yetkisi yalnızca kendi projesi ve izin verilen rollerle sınırlıdır.
- Workspace genelinde kullanıcı hesabı oluşturamaz; kendisine daha yüksek yetki veremez.

### ACT-11 — Developer (`DEVELOPER`)

- Yetkili olduğu proje görevlerini görüntüler.
- Atanmış görevine başlar veya izin varsa boş görevi üstlenir.
- Kendi görevine ilerleme notu, teslim ve ilgili teknik bağlantıları ekler.
- Revizyon talebine göre yeni teslim oluşturur.
- Başka kişinin görevini yetkisiz değiştiremez; kendi teslimini onaylayamaz.
- Onay gerekmeyen projelerde geçerli teslim ile görevini tamamlayabilir.
- Yazılım dışı görevleri de üstlenebilir; rol adı meslek zorunluluğu değildir.

### ACT-12 — Viewer (`VIEWER`)

- İzin verilen proje ve görev bilgilerini salt okunur görüntüler.
- Görev oluşturamaz, üstlenemez, teslim edemez veya onaylayamaz.
- Üyelik ve proje ayarlarını değiştiremez.

## 8. Harici aktör

### ACT-13 — Email Service (E-posta servisi)

- Davet, e-posta doğrulama ve şifre sıfırlama iletilerini gönderir.
- Üyelik veya yetki kararı vermez; bu kararlar uygulamaya aittir.
- GitLab ve GitHub otomatik entegrasyonları MVP dışında olduğundan aktif harici aktör olarak modellenmemiştir.

## 9. Örnek rol ilişkileri

| Kullanıcı | Workspace | Workspace rolü | Proje | Proje rolü |
|---|---|---|---|---|
| Kullanıcı A | Kurum X | MEMBER | Proje A | TECH_LEAD |
| Kullanıcı A | Kurum X | MEMBER | Proje B | DEVELOPER |
| Kullanıcı A | Kişisel alan | OWNER | Portfolyo | PROJECT_ADMIN |
| Kullanıcı B | Kurum X | OWNER | Proje A | PROJECT_ADMIN |
| Kullanıcı C | Kurum X | MEMBER | Proje A | DEVELOPER |

Kullanıcı C, Proje B üyeliği yoksa Proje B içeriğine erişemez. Örnekler temsili verilerdir.

## 10. Ortak erişim kuralları

- Varsayılan erişim reddedilir; yalnızca açıkça izin verilen işlemler yapılır.
- Kimlik, aktif üyelik, kaynak kapsamı, izin ve işlem koşulları sunucuda doğrulanır.
- Workspace ve Project kimlikleri birbiriyle uyumlu olmalıdır.
- Davet eden kişi yalnızca devretmeye yetkili olduğu rolleri verebilir.
- Üyelik iptali ilgili erişimi sonlandırır; geçmiş işlem kayıtları korunur.
- Workspace üyeliği iptali ilgili proje erişimlerini de sonlandırır.
- Proje ayarları tenant izolasyonu ve yetki yükseltme engellerini kaldıramaz.
- Kendi teslimini onaylamak yasaktır; bireysel kullanım için onaysız akış kullanılabilir.

## 11. Açık tasarım kararları

| ID | Konu | Başlangıç önerisi |
|---|---|---|
| AD-01 | Workspace Owner/Admin proje içeriğine otomatik erişimi | Yönetim ve içerik erişimini ayır; içerik için açık proje üyeliği kullan. |
| AD-02 | Aynı kapsamda birden fazla rol | MVP'de üyelik başına tek rol; yetkiler proje politikasıyla düzenlenir. |
| AD-03 | Teknik liderin davet sınırı | İzin verilmişse yalnızca DEVELOPER ve VIEWER daveti. |
| AD-04 | Yönetici rollerinin görev üstlenmesi | Açık görev üstlenme izniyle mümkün; kendi teslimini onaylayamaz. |
| AD-05 | Proje üyesinin çıkarılması | Açık görevlerin yeniden atanması gerekir; kesin işlem kuralı sonraki belgede belirlenir. |
| AD-06 | Proje davetiyle Workspace üyeliği | Sınırlı MEMBER üyeliği; diğer projelere erişim yok. |

Bu kararlar öneridir; kesin izin matrisi henüz oluşturulmamıştır. Roller ilk sürümde sabit tutulacaktır.

## 12. Sonraki aşama

`03-functional-requirements.md`: Aktörlerin gerçekleştireceği işlemleri FR kimlikleri, ön koşullar, sonuçlar ve kabul kriterleri ile tanımlamak. Ardından fonksiyonel olmayan gereksinimler, Use Case ve izin matrisi hazırlanacaktır.
