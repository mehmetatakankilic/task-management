# Proje ve Görev Yönetim Platformu

**Doküman:** Project Overview & System Operation\
**Sürüm:** 0.1\
**Durum:** Tasarım taslağı --- değerlendirme ve onay bekliyor

## 1. Projenin amacı

Bireylerin, bağımsız ekiplerin ve kurumların kendi çalışma alanlarını oluşturabildiği, projelerini yönetebildiği ve görevlerin oluşturulmasından tamamlanmasına kadar geçen süreci takip edebildiği bir web platformu geliştirmek.

Platform; mesajlaşma uygulamalarında kaybolan görevlerin, belirsiz görev sahipliğinin, kontrol ve onay eksikliklerinin önüne geçmeyi amaçlar. Yazılım projelerinin yanı sıra yazılım dışı görevleri de destekler. Belirli bir kuruma bağımlı değildir.

## 2. Temel sistem hiyerarşisi

``` text
Platform
└── Workspace (Çalışma alanı)
    └── Project (Proje)
        └── Task (Görev)
            ├── Comments (Yorumlar)
            ├── Submissions (Teslimler)
            ├── Reviews (İncelemeler)
            └── Activity History (İşlem geçmişi)
```

Platform bütün uygulamayı; Workspace bağımsız bir kurumun, ekibin veya bireyin çalışma alanını; Project ise bu alan içindeki bir projeyi temsil eder. Her proje kendi üyelerine, görevlerine ve yapılandırmasına sahiptir.

## 3. Kullanım senaryoları

  ---------------------------------------------------------------------------------------------------------------------------------------------
  Senaryo                             İşleyiş
  ----------------------------------- ---------------------------------------------------------------------------------------------------------
  Bireysel                            Kullanıcı kendi çalışma alanını açar ve kişisel projelerini yönetir.

  Ekip                                Bir kullanıcı çalışma alanı oluşturur, arkadaşlarını davet eder ve birlikte proje yürütür.

  Kurumsal                            Kurum yetkilisi çalışma alanı oluşturur, projeler açar ve yönetim yetkilerini ilgili kişilere devreder.
  ---------------------------------------------------------------------------------------------------------------------------------------------

Üç senaryo aynı hesap ve üyelik altyapısını kullanır. Ayrı hesap türleri gerekmez. Bireysel çalışma alanı daha sonra ekip kullanımına açılabilir.

## 4. Hesap ve kimlik yönetimi

1.  Kullanıcı e-posta adresi, ad, soyad ve şifre ile kayıt olur.
2.  E-posta adresini doğrular.
3.  Mevcut bir daveti kabul eder veya yeni çalışma alanı oluşturur.
4.  Aynı hesapla birden fazla çalışma alanına ve projeye katılabilir.
5.  Giriş yaptığında yalnızca erişim yetkisi bulunan alanları görür.

Hesap ile üyelik farklı kavramlardır. Bir projeden çıkarılan kişinin hesabı ve diğer proje üyelikleri silinmez. Yönetici kullanıcı adına şifre belirlemez.

## 5. Çalışma alanı oluşturma

1.  Kullanıcı çalışma alanının adını belirler.
2.  Sistem çalışma alanını oluşturur ve kullanıcıya OWNER rolü verir.
3.  Owner çalışma alanının ayarlarını yönetebilir, proje oluşturabilir ve üyeleri davet edebilir.
4.  Gerektiğinde başka bir üyeye Workspace Admin yetkisi verebilir.
5.  Kullanıcı çalışma alanları arasında geçiş yapabilir.

Çalışma alanları varsayılan olarak özeldir. Başka bir çalışma alanının verileri yetkisiz kullanıcılara gösterilmez.

## 6. Proje oluşturma ve yapılandırma

1.  Yetkili Workspace üyesi proje adı, açıklaması ve proje kodunu girer.
2.  Proje ilgili çalışma alanı altında oluşturulur.
3.  İlk proje yöneticisi belirlenir. Oluşturan yetkili kişi başlangıçta bu görevi üstlenebilir.
4.  Proje varsayılan rol ve görev kurallarıyla açılır.
5.  Yetkili kişiler proje ayarlarından üyeleri, izinleri ve çalışma kurallarını yönetir.
6.  Projeye mevcut Workspace üyeleri eklenebilir veya izin kapsamında dışarıdan davet gönderilebilir.

A projesinin ayarları B projesini etkilemez. Proje yöneticisi kendi yetki kapsamını aşamaz.

## 7. Davet ve üyelik süreci

Davet iki kapsamda yapılabilir: Workspace veya Project. Workspace daveti tüm projelere otomatik erişim sağlamaz. Proje daveti, gerekiyorsa sınırlı Workspace üyeliğiyle birlikte yalnızca hedef projeye erişim sağlar.

1.  Yetkili kişi davet edilecek e-posta adresini ve izin verilen rolü seçer.
2.  Sistem bekleyen bir davet oluşturur ve süreli, tek kullanımlık bağlantı gönderir.
3.  Davet edilen kişinin hesabı varsa giriş yapar; yoksa davet edilen e-posta ile hesap oluşturur ve doğrular.
4.  Kullanıcı daveti kabul eder.
5.  Sistem davetin geçerliliğini, e-posta eşleşmesini ve davet yetkisini kontrol eder.
6.  İlgili üyelik oluşturulur ve erişim açılır.

Davet kabul edilmeden erişim verilmez. Davet iptal edilebilir veya süresi dolabilir. Aynı üyelik tekrar oluşturulmaz. Teknik lider yalnızca yetkili olduğu projeye, kendisine tanımlanan rol verme sınırları içinde davet gönderebilir.

``` mermaid
flowchart TD
    A[Yetkili kişi davet gönderir] --> B[Davet bağlantısı açılır]
    B --> C{Hesap var mı?}
    C -->|Evet| D[Giriş yap]
    C -->|Hayır| E[Kayıt ol ve e-postayı doğrula]
    D --> F[Daveti kabul et]
    E --> F
    F --> G{Davet ve yetki geçerli mi?}
    G -->|Evet| H[Üyelik oluştur ve erişim ver]
    G -->|Hayır| I[Erişimi reddet]
```

## 8. Roller ve yetkilendirme

Yetkiler üç farklı kapsamda değerlendirilir. Aşağıdaki roller başlangıç önerisidir; kesin izin matrisi ayrı dokümanda hazırlanacaktır.

  ------------------------------------------------------------------------------------------------
  Kapsam                  Rol                     Sorumluluk
  ----------------------- ----------------------- ------------------------------------------------
  Platform                PLATFORM_ADMIN          Platformun teknik ve operasyonel yönetimi

  Workspace               OWNER                   Çalışma alanı sahipliği ve yönetimi

  Workspace               ADMIN                   Yetkilendirildiği alanın üye ve proje yönetimi

  Workspace               MEMBER                  Çalışma alanı üyeliği

  Project                 PROJECT_ADMIN           Proje yapılandırması ve yetkileri

  Project                 PROJECT_MANAGER         Görev planlaması, dağıtımı ve takibi

  Project                 TECH_LEAD               Teknik inceleme ve izin verilen ekip işlemleri

  Project                 DEVELOPER               Görev üstlenme, geliştirme ve teslim

  Project                 VIEWER                  İzin verilen verileri salt okunur görüntüleme
  ------------------------------------------------------------------------------------------------

Bir kişi A projesinde TECH_LEAD, B projesinde DEVELOPER olabilir. Platform yöneticisi olmak, kurum yöneticisi olmakla aynı değildir. Platform yöneticisine müşteri proje içeriklerine varsayılan olarak sınırsız erişim verilmemelidir.

Yetkilendirme rol, izin, kaynak kapsamı ve işlem koşullarına göre yapılır. Örneğin görev güncelleme izni olan geliştirici yalnızca kendisine atanmış görevi değiştirebilir. Kullanıcı kendisine daha yüksek rol veremez. Üyelik kaldırıldığında ilgili erişim sonlandırılır. Son Workspace Owner'ın kaldırılması sahiplik devri yapılmadan engellenir.

## 9. Proje ayarları

Her proje için bağımsız olarak belirlenebilecek başlangıç ayarları:

-   Teknik liderin üye davet etme yetkisi.
-   Görev oluşturma ve atama izinleri.
-   Geliştiricinin boştaki görevi üstlenme ve bırakma izni.
-   Diğer proje görevlerinin görüntülenmesi.
-   Görev onayının zorunlu olup olmadığı.
-   Teslim notunun zorunluluğu.
-   Yazılım görevlerinde branch ve Merge Request bağlantısı gereksinimi.

Yetki ayarları yalnızca yetkili kişilerce değiştirilebilir. Güvenlik ve veri izolasyonu kuralları proje ayarlarından kapatılamaz. İlk sürümde görev durumları sabit tutulur; özel durum tasarımı sonraki sürümlere bırakılır.

## 10. Görev oluşturma ve dağıtma

1.  Yetkili kişi ilgili projede görev oluşturur.
2.  Başlık, açıklama, görev türü, öncelik ve gerekiyorsa teslim tarihi belirlenir.
3.  Görev bir üyeye doğrudan atanır veya görev havuzuna bırakılır.
4.  Görev havuzundaki görevi yetkili proje üyesi üstlenebilir.
5.  Görevin tek bir ana sorumlusu olur. Eş zamanlı üstlenme girişimlerinde yalnızca biri başarılı olur.
6.  Atama ve durum değişiklikleri işlem geçmişine kaydedilir.

Görev türleri başlangıçta yazılım ve genel görev olarak ayrılabilir. Branch ve Merge Request alanları yalnızca ilgili yazılım görevlerinde kullanılır.

## 11. Görev yaşam döngüsü

  Durum         Anlamı
  ------------- --------------------------------------------------
  TODO          Bekleyen görev; atanmış veya atanmamış olabilir.
  IN_PROGRESS   Sorumlusu çalışmaya başlamıştır.
  IN_REVIEW     Görev teslim edilmiş ve inceleme beklemektedir.
  DONE          Görev tamamlanmıştır.

``` mermaid
stateDiagram-v2
    [*] --> TODO
    TODO --> IN_PROGRESS: Ustlen veya calismaya basla
    IN_PROGRESS --> TODO: Yetkili birakma
    IN_PROGRESS --> IN_REVIEW: Teslim et
    IN_REVIEW --> IN_PROGRESS: Revizyon iste
    IN_REVIEW --> DONE: Onayla
    IN_PROGRESS --> DONE: Onay zorunlu degilse teslim et
```

Doğrudan atama tek başına görevin başladığı anlamına gelmez. Görev sahibi çalışmaya başladığında IN_PROGRESS olur. Onay zorunlu projelerde geliştirici görevi doğrudan DONE yapamaz. Onay gerekmeyen projelerde teslim sırasında gerekli koşullar sağlanıyorsa DONE olabilir. Kendi teslimini onaylama varsayılan olarak yasaktır; tek kişilik kullanımda onaysız akış seçilebilir.

## 12. Görev teslimi ve inceleme

1.  Geliştirici görev üzerinde çalışır ve ilerleme notları ekler.
2.  Tamamladığında yapılan işlemleri, kontrol edilmesi gereken noktaları ve varsa kalan işleri teslim notunda belirtir.
3.  Yazılım görevlerinde gerekiyorsa branch ve Merge Request bağlantısını ekler.
4.  Görevi incelemeye gönderir.
5.  Yetkili inceleyici teslimi kontrol eder.
6.  Onaylarsa görev DONE olur; revizyon isterse açıklama girer ve görev IN_PROGRESS durumuna döner.
7.  Geliştirici düzenlemeleri tamamlayarak yeni teslim oluşturur.

Önceki teslimler ve inceleme sonuçları korunur. İlk sürümde GitLab/GitHub bilgileri manuel girilir. Platform kod birleştirme işlemini kendisi yapmaz ve merge conflict oluşmasını engellemez.

## 13. Üyelik ve erişim sonlandırma

Proje üyeliği kaldırıldığında kullanıcı o projeye erişemez. Workspace üyeliği kaldırıldığında o alandaki proje erişimleri de sona erer. Diğer çalışma alanları etkilenmez. Açık görevlerin yeniden atanması yetkili kişilere bırakılır; geçmiş teslimler ve işlem kayıtları korunur. Hesap silme ve veri saklama politikaları ayrıca tasarlanacaktır.

## 14. Yönetim alanları

  -------------------------------------------------------------------------------------------------------------------
  Alan                                İşlev
  ----------------------------------- -------------------------------------------------------------------------------
  Platform yönetimi                   Çalışma alanlarının operasyonel yönetimi, sistem durumu ve güvenlik kayıtları

  Workspace yönetimi                  Üyeler, davetler, projeler ve çalışma alanı ayarları

  Project yönetimi                    Proje üyeleri, görevler, incelemeler ve proje yapılandırması

  Kişisel alan                        Kullanıcının erişebildiği projeler, kendi görevleri ve profil bilgileri
  -------------------------------------------------------------------------------------------------------------------

Bunlar ayrı uygulamalar olmak zorunda değildir. Kullanıcının erişebildiği işlemler yetkilerine göre belirlenir.

## 15. Örnek uçtan uca senaryo: 3G Vakfı

Bu senaryo örnektir; gerçek kullanım kurumun onayına bağlıdır.

1.  Vakıf yetkilisi hesap açar ve 3G Vakfı çalışma alanını oluşturur.
2.  ClimateTogether projesini açar.
3.  Atakan'ı e-posta üzerinden TECH_LEAD rolüyle davet eder.
4.  Atakan mevcut hesabıyla daveti kabul eder veya hesabını oluşturur.
5.  Yetkili yönetici teknik lidere proje üyesi davet etme izni verir.
6.  Atakan ekip arkadaşlarını DEVELOPER rolüyle davet eder.
7.  Arkadaşları daveti kabul ederek yalnızca yetkili oldukları projeye erişir.
8.  Teknik lider çoklu dil desteği geliştirme görevini oluşturur.
9.  Bir geliştirici görevi üstlenir, çalışır ve teslim eder.
10. Yetkili inceleyici onay verir veya revizyon ister.
11. Görev tamamlanır ve geçmişi korunur.
12. Atakan aynı hesabıyla kişisel çalışma alanındaki projelerine de geçebilir.

## 16. Güvenlik ve temel kalite gereksinimleri

-   Kimlik doğrulama ve yetkilendirme birbirinden ayrılmalıdır.
-   Her veri erişiminde Workspace ve Project kapsamı sunucu tarafında doğrulanmalıdır.
-   Arayüzde bir butonun gizlenmesi güvenlik kontrolü sayılmaz.
-   Şifreler güvenli şekilde özetlenmeli, davet tokenları güvenli saklanmalıdır.
-   Yetki değişiklikleri, davetler, atamalar ve incelemeler denetlenebilir olmalıdır.
-   Eş zamanlı görev üstlenme ve üyelik işlemleri tutarlı olmalıdır.
-   Yedekleme, geri yükleme ve veri saklama politikaları teknik tasarımda belirlenmelidir.

## 17. İlk sürüm kapsamı (MVP)

İlk sürümde kayıt, giriş, e-posta doğrulama, çalışma alanları, davetler, proje üyelikleri, sabit roller ve yapılandırılabilir temel izinler, proje ayarları, görev panosu, görev atama ve üstlenme, teslim, inceleme ve işlem geçmişi yer alacaktır.

Abonelik ve ödeme, özel rol oluşturma, özel görev durumları, sprint, Gantt, anlık sohbet, otomatik GitLab/GitHub entegrasyonu, SSO ve gelişmiş raporlama sonraki sürümlere bırakılacaktır.

## 18. Tasarım ve geliştirme sırası

  Sıra   Çıktı
  ------ -----------------------------------------------------------
  01     Project Overview --- bu doküman
  02     Actor Definitions ve Project Scope
  03     Functional / Non-Functional Requirements
  04     Use Case Diagram ve Use Case Specifications
  05     Activity Diagrams: kayıt, davet, proje, görev ve inceleme
  06     State Machine Diagrams: davet ve görev
  07     RBAC Permission Matrix ve erişim politikaları
  08     ER Diagram: kavramsal, mantıksal ve fiziksel veri modeli
  09     Domain / Class Diagram
  10     Sequence Diagrams
  11     System Architecture ve API Design
  12     Uygulama geliştirme, test ve deployment

Diyagramlar Mermaid, PlantUML veya DBML kaynaklarıyla hazırlanabilir; Draw.io ile düzenlenebilir. Kaynaklar Git üzerinde versiyonlanacaktır.

## 19. Kesinleştirilecek kararlar

Bu doküman geliştirme tamamlandı anlamına gelmez. Aşağıdaki konular sonraki analiz aşamasında onaylanmalıdır:

-   Workspace Admin'in özel projelere içerik erişimi ve yönetim sınırları.
-   Proje rollerinin tekli veya çoklu atanması ve kesin izin matrisi.
-   Proje davetlerinin Workspace üyeliğine etkisinin ayrıntıları.
-   Görev bırakma, yeniden açma, iptal ve üye çıkarma sırasında açık görevlerin politikası.
-   Davet geçerlilik süresi, hesap silme ve kayıt saklama süreleri.
-   Proje ayarlarının kimler tarafından hangi sınırlar içinde değiştirilebileceği.

Merkezi olarak barındırılan çok kiracılı platform, açık hesap kaydı ve davet temelli özel proje erişimi başlangıç tasarım tercihidir. Kuruma özel sunucu kurulumu ilk sürümde öngörülmemektedir. Bu tercihler gereksinim analizi sırasında doğrulanacaktır.
