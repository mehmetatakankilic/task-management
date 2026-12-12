# 06 — Use Case Specifications | Detaylı Kullanım Senaryoları

**Sürüm:** 0.1 — Taslak / onay bekliyor

**Referanslar:** [Aktörler](02-actor-definitions.md), [FR](03-functional-requirements.md), [NFR](04-non-functional-requirements.md), [Use Case Diagrams](05-use-case-diagrams.md).

## Ortak kurallar

Her korumalı işlem FR-026 kapsamında sunucu tarafında hesap, üyelik, kaynak kapsamı, izin ve durum kontrolünden geçer. Başarılı kritik değişiklikler FR-044 uyarınca denetim kaydı üretir. Reddedilen işlemler yetkisiz veri açıklamaz ve kısmi değişiklik bırakmaz. Aktör listesi tek başına yetki vermez. Aşağıdaki akışlar tasarım taslağıdır; AD-01–09 kararları açık kalır.

## Kullanım senaryoları

### UC-001 — Kayıt

**İlgili gereksinim:** FR-001  
**Aktörler:** ACT-01, ACT-03  
**Ön koşul:** Geçerli e-posta ve hesap bilgileri  
**Tetikleyici:** Kayıt formunu açar.

**Başarılı akış:**

1. Kayıt formunu açar.
2. e-posta ve profil bilgilerini girer, şifre belirler.
3. Sistem girdileri doğrular, hesabı doğrulama bekliyor durumunda oluşturur.
4. Doğrulama bağlantısı gönderilir.

**Alternatif akış:** Davetli kullanıcı davet bağlamını koruyarak kayıt olur.  
**Hata akışı:** Geçersiz alan veya mevcut e-posta: ikinci hesap açılmaz; güvenli yanıt verilir.  
**Son koşul / iş kuralı:** Kullanıcı kendi hesabını oluşturur. Aynı e-posta için ikinci hesap oluşturulmaz.  
**Kabul kriteri:** Kayıt sonrası doğrulama beklenir; doğrulanmamış hesap özel kaynaklara erişemez.

### UC-002 — E-posta doğrulama

**İlgili gereksinim:** FR-002  
**Aktörler:** ACT-02, ACT-13  
**Ön koşul:** Geçerli doğrulama bağlantısı  
**Tetikleyici:** Kullanıcı doğrulama bağlantısını açar.

**Başarılı akış:**

1. Kullanıcı doğrulama bağlantısını açar.
2. Sistem tokenı ve süreyi kontrol eder.
3. E-posta doğrulanır ve token tüketilir.

**Alternatif akış:** Yeni bağlantı talebi önceki bağlantıyı geçersiz kılabilir (öneri).  
**Hata akışı:** Süresi dolmuş, kullanılmış veya hatalı token reddedilir.  
**Son koşul / iş kuralı:** E-posta doğrulanır; bağlantı tekrar kullanılamaz.  
**Kabul kriteri:** Geçersiz veya süresi dolmuş bağlantı reddedilir.

### UC-003 — Giriş

**İlgili gereksinim:** FR-003  
**Aktörler:** ACT-01, ACT-03  
**Ön koşul:** Geçerli hesap bilgileri  
**Tetikleyici:** Kullanıcı kimlik bilgilerini girer.

**Başarılı akış:**

1. Kullanıcı kimlik bilgilerini girer.
2. Sistem hesabı ve şifreyi doğrular.
3. Oturum oluşturulur.
4. Kullanıcı erişilebilir çalışma alanlarına yönlendirilir.

**Alternatif akış:** Davet bağlamı varsa kabul ekranına döner; doğrulanmamış hesap doğrulamaya yönlendirilir.  
**Hata akışı:** Yanlış bilgi veya pasif hesap: korumalı oturum verilmez.  
**Son koşul / iş kuralı:** Aktif hesap için oturum açılır.  
**Kabul kriteri:** Yanlış bilgiler veya pasif hesap erişim sağlamaz.

### UC-004 — Çıkış

**İlgili gereksinim:** FR-004  
**Aktörler:** ACT-02  
**Ön koşul:** Aktif oturum  
**Tetikleyici:** Kullanıcı çıkışı seçer.

**Başarılı akış:**

1. Kullanıcı çıkışı seçer.
2. Sistem ilgili oturumu geçersiz kılar.
3. Giriş ekranına dönülür.

**Alternatif akış:** Oturum zaten sonlanmışsa güvenli biçimde çıkış tamamlanır.  
**Hata akışı:** İptal edilen oturumla yeni korumalı işlem reddedilir.  
**Son koşul / iş kuralı:** Oturum sonlandırılır.  
**Kabul kriteri:** Sonlandırılan oturumla korumalı işlem yapılamaz.

### UC-005 — Şifre sıfırlama

**İlgili gereksinim:** FR-005  
**Aktörler:** ACT-01, ACT-13  
**Ön koşul:** Şifre sıfırlama talebi  
**Tetikleyici:** Kullanıcı e-posta ile sıfırlama ister.

**Başarılı akış:**

1. Kullanıcı e-posta ile sıfırlama ister.
2. Sistem genel yanıt verir ve uygun hesaba bağlantı gönderir.
3. Kullanıcı bağlantıyı açıp yeni şifre belirler.
4. Sistem tokenı tüketir ve şifreyi günceller.

**Alternatif akış:** Hesap bulunmazsa aynı genel yanıt verilir.  
**Hata akışı:** Geçersiz token veya şifre politikası ihlali: şifre değişmez.  
**Son koşul / iş kuralı:** Süreli tek kullanımlık bağlantıyla yeni şifre belirlenir.  
**Kabul kriteri:** Talep yanıtı hesabın varlığını ifşa etmez; kullanılmış bağlantı reddedilir.

### UC-006 — Profil yönetimi

**İlgili gereksinim:** FR-006  
**Aktörler:** ACT-02  
**Ön koşul:** Aktif oturum  
**Tetikleyici:** Kullanıcı profilini açar.

**Başarılı akış:**

1. Kullanıcı profilini açar.
2. İzinli alanları düzenler.
3. Sistem doğrular ve kaydeder.

**Alternatif akış:** E-posta değişikliği ayrı doğrulama politikası gerektirir.  
**Hata akışı:** Başka kullanıcı kimliği veya yasak alan reddedilir.  
**Son koşul / iş kuralı:** Kullanıcı kendi profil bilgilerini görüntüler ve günceller.  
**Kabul kriteri:** Başka hesabın profili yetkisiz değiştirilemez.

### UC-007 — Workspace oluşturma

**İlgili gereksinim:** FR-007  
**Aktörler:** ACT-02  
**Ön koşul:** Doğrulanmış aktif hesap  
**Tetikleyici:** Kullanıcı çalışma alanı oluşturmayı seçer.

**Başarılı akış:**

1. Kullanıcı çalışma alanı oluşturmayı seçer.
2. Adı girer.
3. Sistem Workspace ve OWNER üyeliğini birlikte oluşturur.
4. Yeni alan açılır.

**Alternatif akış:** Tek kişilik kullanım için davet gerekmez.  
**Hata akışı:** Geçersiz ad veya kayıt hatası: yarım Workspace oluşmaz.  
**Son koşul / iş kuralı:** Kullanıcı isim belirleyerek çalışma alanı oluşturur ve OWNER olur.  
**Kabul kriteri:** Tek kişilik alan da oluşturulabilir; başka alanların üyelikleri değişmez.

### UC-008 — Workspace listeleme ve geçiş

**İlgili gereksinim:** FR-008  
**Aktörler:** ACT-02  
**Ön koşul:** Aktif oturum  
**Tetikleyici:** Kullanıcı alan seçiciyi açar.

**Başarılı akış:**

1. Kullanıcı alan seçiciyi açar.
2. Sistem aktif üyelikleri listeler.
3. Kullanıcı alanı seçer.
4. Sistem erişimi tekrar doğrular.

**Alternatif akış:** Üyelik yoksa oluşturma veya davet kabulü seçeneği sunulur.  
**Hata akışı:** Kaldırılmış üyelik veya yabancı alan kimliği reddedilir.  
**Son koşul / iş kuralı:** Kullanıcının aktif üye olduğu alanlar listelenir ve seçilebilir.  
**Kabul kriteri:** Üye olunmayan alan listelenmez; kimlik değiştirilerek erişilemez.

### UC-009 — Workspace ayarları

**İlgili gereksinim:** FR-009  
**Aktörler:** ACT-05, ACT-06  
**Ön koşul:** İlgili ayar izni  
**Tetikleyici:** Yönetici alan ayarlarını açar.

**Başarılı akış:**

1. Yönetici alan ayarlarını açar.
2. İzinli değerleri değiştirir.
3. Sistem kapsamı ve değerleri doğrular.
4. Ayarlar kaydedilir.

**Alternatif akış:** Değişiklik yoksa mevcut ayarlar korunur.  
**Hata akışı:** Yetkisiz alan veya geçersiz değer reddedilir.  
**Son koşul / iş kuralı:** Alan adı ve izin verilen genel ayarlar güncellenir.  
**Kabul kriteri:** Başka alanın ayarları etkilenmez.

### UC-010 — Workspace üyelerini yönetme

**İlgili gereksinim:** FR-010  
**Aktörler:** ACT-05, ACT-06  
**Ön koşul:** Üye yönetimi izni  
**Tetikleyici:** Yönetici üye listesini açar.

**Başarılı akış:**

1. Yönetici üye listesini açar.
2. Hedef üyeyi ve izinli rolü seçer.
3. Sistem rol devri sınırlarını kontrol eder.
4. Üyelik güncellenir.

**Alternatif akış:** Sadece listeleme yapılabilir.  
**Hata akışı:** Kendi yetkisini yükseltme veya son Owner kaybı reddedilir.  
**Son koşul / iş kuralı:** Yetkili kişi üyeleri listeler ve izin verilen rolleri değiştirir.  
**Kabul kriteri:** Kendi yetkisini yükseltemez; son Owner kaldırılamaz.

### UC-011 — Sahiplik devri

**İlgili gereksinim:** FR-011  
**Aktörler:** ACT-05  
**Ön koşul:** Aktif hedef Workspace üyesi  
**Tetikleyici:** Owner hedef aktif üyeyi seçer.

**Başarılı akış:**

1. Owner hedef aktif üyeyi seçer.
2. Devri onaylar.
3. Sistem sahiplik değişimini atomik uygular.
4. Sonuç kaydedilir.

**Alternatif akış:** Eski Owner rolünün ne olacağı kesin politika gerektirir.  
**Hata akışı:** Hedef pasifse veya Owner kalmayacaksa işlem reddedilir.  
**Son koşul / iş kuralı:** Sahiplik yetkili işlemle devredilir.  
**Kabul kriteri:** İşlem sonunda en az bir aktif Owner bulunur.

### UC-012 — Workspace üyeliğini sonlandırma

**İlgili gereksinim:** FR-012  
**Aktörler:** ACT-05, ACT-06, ACT-07  
**Ön koşul:** Çıkarma izni veya kendi üyeliğinden ayrılma  
**Tetikleyici:** Yetkili kişi üyeyi çıkarır veya üye ayrılmayı seçer.

**Başarılı akış:**

1. Yetkili kişi üyeyi çıkarır veya üye ayrılmayı seçer.
2. Sistem sahiplik ve açık görev koşullarını kontrol eder.
3. Workspace ve bağlı proje erişimleri kaldırılır.
4. Geçmiş korunur.

**Alternatif akış:** Güvenlik amaçlı iptal açık görev nedeniyle geciktirilmez (AD-05 önerisi).  
**Hata akışı:** Son Owner ayrılması veya yetkisiz çıkarma reddedilir.  
**Son koşul / iş kuralı:** İlgili üyelik ve bağlı proje erişimleri sonlandırılır.  
**Kabul kriteri:** Diğer alanlar etkilenmez; son Owner ayrılmadan sahipliği devreder.

### UC-013 — Workspace daveti

**İlgili gereksinim:** FR-013  
**Aktörler:** ACT-05, ACT-06, ACT-13  
**Ön koşul:** Davet ve hedef rol verme izni  
**Tetikleyici:** Yönetici e-posta ve Workspace rolünü girer.

**Başarılı akış:**

1. Yönetici e-posta ve Workspace rolünü girer.
2. Sistem davet yetkisini kontrol eder.
3. Bekleyen davet oluşturur.
4. E-posta hizmetine gönderim ister.

**Alternatif akış:** Mevcut üye için rol değişikliği ayrı işlem olmalıdır.  
**Hata akışı:** Yetkisiz rol veya geçersiz adres reddedilir; gönderim hatası üyelik açmaz.  
**Son koşul / iş kuralı:** E-posta ve Workspace rolüyle bekleyen davet oluşturulur, bağlantı gönderilir.  
**Kabul kriteri:** Kabul edilmeden üyelik verilmez; proje erişimi otomatik açılmaz.

### UC-014 — Proje daveti

**İlgili gereksinim:** FR-014  
**Aktörler:** ACT-08, ACT-09, ACT-10, ACT-05, ACT-06, ACT-13  
**Ön koşul:** Hedef projede davet ve rol verme izni  
**Tetikleyici:** Yetkili kişi proje, e-posta ve rol seçer.

**Başarılı akış:**

1. Yetkili kişi proje, e-posta ve rol seçer.
2. Sistem proje kapsamı ve devredilebilir rolü doğrular.
3. Bekleyen proje daveti oluşturur.
4. Bağlantı gönderilir.

**Alternatif akış:** Mevcut Workspace üyesi için UC-021 kullanılabilir.  
**Hata akışı:** Başka proje veya izin dışı rol reddedilir.  
**Son koşul / iş kuralı:** E-posta ve proje rolüyle hedef projeye davet gönderilir.  
**Kabul kriteri:** Yetkisiz rol veya başka projeye davet reddedilir.

### UC-015 — Davet kabulü

**İlgili gereksinim:** FR-015  
**Aktörler:** ACT-03  
**Ön koşul:** Doğrulanmış eşleşen e-posta, geçerli davet  
**Tetikleyici:** Davetli bağlantıyı açar.

**Başarılı akış:**

1. Davetli bağlantıyı açar.
2. UC-017 ile geçerlilik kontrol edilir.
3. Kullanıcı doğrulanmış eşleşen hesabıyla kabul eder.
4. Sistem yetkileri yeniden kontrol eder ve üyelikleri atomik oluşturur.
5. Davet kabul edildi olarak işaretlenir.

**Alternatif akış:** Hesap yoksa UC-001 ve UC-002, oturum yoksa UC-003; mevcut üyelik varsa çift kayıt açılmaz.  
**Hata akışı:** Süre dolmuş, iptal edilmiş, farklı e-posta veya davet yetkisi kaybedilmişse erişim verilmez.  
**Son koşul / iş kuralı:** Mevcut hesapla veya kayıt sonrası davet kabul edilir; gerekiyorsa sınırlı MEMBER üyeliği oluşturulur.  
**Kabul kriteri:** Üyelikler atomik oluşturulur; tekrar kabul çift üyelik yaratmaz; mevcut rol sessizce yükseltilmez.

### UC-016 — Davet iptali ve yeniden gönderme

**İlgili gereksinim:** FR-016  
**Aktörler:** Yetkili davet yöneticisi  
**Ön koşul:** Bekleyen veya süresi dolmuş davet  
**Tetikleyici:** Yönetici daveti seçer.

**Başarılı akış:**

1. Yönetici daveti seçer.
2. İptal veya yeniden gönderim seçer.
3. Sistem durum ve izin kontrolü yapar.
4. Eski token geçersiz kılınır.
5. Yeniden gönderimde yeni bağlantı üretilir.

**Alternatif akış:** Süresi dolmuş davet yeniden gönderilebilir.  
**Hata akışı:** Kabul edilmiş davet üzerinden üyelik kaldırılamaz.  
**Son koşul / iş kuralı:** Davet iptal edilir veya yeni bağlantı üretilir.  
**Kabul kriteri:** Eski bağlantı geçersiz olur; kabul edilmiş üyelik davet iptaliyle silinmez.

### UC-017 — Davet geçerlilik kontrolü

**İlgili gereksinim:** FR-017  
**Aktörler:** ACT-03  
**Ön koşul:** Davet bağlantısı  
**Tetikleyici:** Davetli bağlantıyı sunar.

**Başarılı akış:**

1. Davetli bağlantıyı sunar.
2. Sistem token, süre, durum ve güncel davet yetkisini denetler.
3. Kabul öncesinde doğrulanmış e-posta eşleşmesini kontrol eder.

**Alternatif akış:** Oturum yoksa yalnızca güvenli kayıt/giriş yönlendirmesi yapılır.  
**Hata akışı:** Geçersiz bağlantı özel içerik veya üyelik sağlamaz.  
**Son koşul / iş kuralı:** Sistem süre, kullanım, iptal, e-posta ve güncel davet yetkisini doğrular.  
**Kabul kriteri:** Geçersiz davet erişim sağlamaz; özel proje içeriği açılmaz.

### UC-018 — Davet takibi

**İlgili gereksinim:** FR-018  
**Aktörler:** Yetkili davet yöneticisi  
**Ön koşul:** İlgili kapsamda davet yönetimi izni  
**Tetikleyici:** Yetkili kişi davet listesini açar.

**Başarılı akış:**

1. Yetkili kişi davet listesini açar.
2. Sistem kapsamı filtreler.
3. Durumlar gösterilir.

**Alternatif akış:** Durum filtresi uygulanabilir.  
**Hata akışı:** Başka kapsama ait davet gösterilmez.  
**Son koşul / iş kuralı:** Bekleyen, kabul edilen, iptal edilen ve süresi dolan davetler görüntülenir.  
**Kabul kriteri:** Başka kapsamın davetleri görüntülenemez.

### UC-019 — Proje oluşturma

**İlgili gereksinim:** FR-019  
**Aktörler:** ACT-05, ACT-06  
**Ön koşul:** Aktif Workspace ve proje oluşturma izni  
**Tetikleyici:** Yönetici proje oluşturmayı seçer.

**Başarılı akış:**

1. Yönetici proje oluşturmayı seçer.
2. Proje bilgilerini ve uygun ilk yöneticiyi belirler.
3. Sistem Workspace ilişkisini doğrular.
4. Proje, ayarlar ve yönetici üyeliği birlikte oluşturulur.

**Alternatif akış:** Oluşturan kişi uygun yetkiyle ilk yönetici olabilir.  
**Hata akışı:** İlk yönetici yoksa veya başka alandaysa kayıt yapılmaz.  
**Son koşul / iş kuralı:** Proje ilgili alanda varsayılan ayarlar ve ilk proje yöneticisiyle oluşturulur.  
**Kabul kriteri:** Proje başka alana bağlanamaz; başlangıç yöneticisi olmadan oluşmaz.

### UC-020 — Proje listeleme ve görüntüleme

**İlgili gereksinim:** FR-020  
**Aktörler:** ACT-02  
**Ön koşul:** Aktif üyelik ve ilgili erişim izni  
**Tetikleyici:** Kullanıcı proje listesini açar.

**Başarılı akış:**

1. Kullanıcı proje listesini açar.
2. Sistem erişim kapsamını hesaplar.
3. Kullanıcı projeyi seçer.
4. İçerik izni tekrar kontrol edilir.

**Alternatif akış:** Yönetim metadatası içerik erişiminden ayrı gösterilebilir (AD-01).  
**Hata akışı:** Üye olunmayan özel proje içeriği reddedilir.  
**Son koşul / iş kuralı:** Kullanıcı yetkili olduğu projeleri ve izin verilen içeriği görür.  
**Kabul kriteri:** Workspace yönetim metadatası ile özel proje içeriği erişimi ayrı değerlendirilir.

### UC-021 — Mevcut üyeyi projeye ekleme

**İlgili gereksinim:** FR-021  
**Aktörler:** Yetkili proje veya Workspace yöneticisi  
**Ön koşul:** Aktif Workspace üyesi ve rol verme izni  
**Tetikleyici:** Yetkili kişi aktif Workspace üyesini ve rolü seçer.

**Başarılı akış:**

1. Yetkili kişi aktif Workspace üyesini ve rolü seçer.
2. Sistem hedef üyelik ve rol devrini doğrular.
3. Proje üyeliği oluşturulur.

**Alternatif akış:** Mevcut proje üyesi için UC-022 kullanılır.  
**Hata akışı:** Yabancı Workspace veya çift üyelik reddedilir.  
**Son koşul / iş kuralı:** Kullanıcı hedef projeye seçilen rolle eklenir.  
**Kabul kriteri:** Başka alandaki üye eklenemez; çift üyelik oluşmaz.

### UC-022 — Proje rolü değiştirme

**İlgili gereksinim:** FR-022  
**Aktörler:** ACT-08, ACT-05, ACT-06  
**Ön koşul:** Rol yönetimi ve hedef rol verme izni  
**Tetikleyici:** Yönetici hedef proje üyesini seçer.

**Başarılı akış:**

1. Yönetici hedef proje üyesini seçer.
2. Yeni rolü belirler.
3. Sistem rol verme sınırlarını kontrol eder.
4. Rol kaydedilir.

**Alternatif akış:** Aynı rol seçilirse değişiklik yapılmaz.  
**Hata akışı:** Yetki yükseltme veya kapsam dışı üye reddedilir.  
**Son koşul / iş kuralı:** Üyenin proje rolü değiştirilir.  
**Kabul kriteri:** Değişiklik diğer projeleri etkilemez; yetki yükseltme engellenir.

### UC-023 — Proje üyeliğini sonlandırma

**İlgili gereksinim:** FR-023  
**Aktörler:** Yetkili yönetici veya ilgili üye  
**Ön koşul:** Aktif üyelik ve işlem izni  
**Tetikleyici:** Yönetici üyeyi çıkarır veya üye ayrılır.

**Başarılı akış:**

1. Yönetici üyeyi çıkarır veya üye ayrılır.
2. Sistem açık görev politikasını kontrol eder.
3. Proje erişimini sonlandırır.
4. Geçmişi korur.

**Alternatif akış:** Güvenlik amaçlı iptal önceliklidir (AD-05 önerisi).  
**Hata akışı:** Yetkisiz çıkarma reddedilir; diğer projeler etkilenmez.  
**Son koşul / iş kuralı:** Proje erişimi kaldırılır, geçmiş korunur.  
**Kabul kriteri:** Diğer proje üyelikleri etkilenmez; açık görev politikası uygulanır.

### UC-024 — Proje yapılandırması

**İlgili gereksinim:** FR-024  
**Aktörler:** ACT-08  
**Ön koşul:** Ayar değiştirme izni  
**Tetikleyici:** Proje yöneticisi ayarları açar.

**Başarılı akış:**

1. Proje yöneticisi ayarları açar.
2. İzinli genel ve görev kurallarını düzenler.
3. Sistem değerleri doğrular.
4. Ayarlar kaydedilir.

**Alternatif akış:** Devam eden incelemeler otomatik tamamlanmaz (AD-08 önerisi).  
**Hata akışı:** Güvenlik sınırlarını kapatan ayar reddedilir.  
**Son koşul / iş kuralı:** Yetkili kişi proje adı, görev kuralları ve izin verilen ayarları düzenler.  
**Kabul kriteri:** Başka proje etkilenmez; güvenlik sınırları kapatılamaz.

### UC-025 — Proje izinlerini yapılandırma

**İlgili gereksinim:** FR-025  
**Aktörler:** ACT-08  
**Ön koşul:** İzin yönetimi yetkisi  
**Tetikleyici:** Proje yöneticisi sabit rolü seçer.

**Başarılı akış:**

1. Proje yöneticisi sabit rolü seçer.
2. İzinli seçenekleri düzenler.
3. Sistem devredilebilir izin sınırını kontrol eder.
4. Yeni politika kaydedilir.

**Alternatif akış:** Varsayılan izinler korunabilir.  
**Hata akışı:** Kendi yetkisini artıran veya kapsam dışı izin reddedilir.  
**Son koşul / iş kuralı:** Sabit roller için izin verilen seçenekler düzenlenir.  
**Kabul kriteri:** Kullanıcı kendisine veya başkasına devredemeyeceği yetkiyi veremez.

### UC-027 — Görev oluşturma

**İlgili gereksinim:** FR-027  
**Aktörler:** ACT-08, ACT-09, ACT-10; izinli ACT-11  
**Ön koşul:** Görev oluşturma izni  
**Tetikleyici:** Yetkili üye görev formunu açar.

**Başarılı akış:**

1. Yetkili üye görev formunu açar.
2. Başlık, açıklama, tür, öncelik ve varsa tarih girer.
3. Sistem doğrular.
4. TODO görevini oluşturur.

**Alternatif akış:** Görev havuzda bırakılabilir veya UC-028 ile atanabilir.  
**Hata akışı:** Zorunlu alan eksikse kayıt yapılmaz.  
**Son koşul / iş kuralı:** Başlık, açıklama, tür, öncelik ve isteğe bağlı tarih ile TODO görevi oluşturulur.  
**Kabul kriteri:** Zorunlu alanlar eksikse kayıt yapılmaz.

### UC-028 — Görev atama

**İlgili gereksinim:** FR-028  
**Aktörler:** Yetkili proje üyesi  
**Ön koşul:** Atama izni ve aktif uygun hedef üye  
**Tetikleyici:** Yetkili üye görevi ve hedef sorumluyu seçer.

**Başarılı akış:**

1. Yetkili üye görevi ve hedef sorumluyu seçer.
2. Sistem hedefin aktif ve uygun proje üyesi olduğunu doğrular.
3. Tek sorumlu kaydedilir.
4. Durum değişmez.

**Alternatif akış:** İzinli durumda görev havuzda bırakılabilir.  
**Hata akışı:** Yabancı üye veya çakışan güncelleme reddedilir; aktif görev yeniden atama politikası açıktır.  
**Son koşul / iş kuralı:** Göreve tek ana sorumlu atanır veya görev havuzunda bırakılır.  
**Kabul kriteri:** Başka proje üyesine atama yapılamaz; atama tek başına durumu değiştirmez.

### UC-029 — Görev panosu

**İlgili gereksinim:** FR-029  
**Aktörler:** Yetkili proje üyeleri  
**Ön koşul:** Proje ve görev görüntüleme izni  
**Tetikleyici:** Üye panoyu açar.

**Başarılı akış:**

1. Üye panoyu açar.
2. Sistem proje ve görünürlük izinlerini kontrol eder.
3. Görevleri dört durum sütununa yerleştirir.

**Alternatif akış:** İzinli filtreler uygulanabilir.  
**Hata akışı:** Yetkisiz görev veya proje verisi dönmez.  
**Son koşul / iş kuralı:** Görevler TODO, IN_PROGRESS, IN_REVIEW, DONE sütunlarında görüntülenir.  
**Kabul kriteri:** Görünürlük politikası uygulanır; başka proje verisi gelmez.

### UC-030 — Görev üstlenme

**İlgili gereksinim:** FR-030  
**Aktörler:** ACT-11 ve izinli diğer üyeler  
**Ön koşul:** Atanmamış TODO görevi ve üstlenme izni  
**Tetikleyici:** Üye boş TODO görevini seçer.

**Başarılı akış:**

1. Üye boş TODO görevini seçer.
2. Üstlenme talebi gönderir.
3. Sistem izin, durum ve boş sorumlu koşulunu atomik kontrol eder.
4. Sorumlu kullanıcı olur ve durum IN_PROGRESS olur.

**Alternatif akış:** Başka kullanıcı önce üstlenmişse pano yenilenir.  
**Hata akışı:** Eş zamanlı taleplerden yalnızca biri başarılı olur.  
**Son koşul / iş kuralı:** Görev kullanıcıya atanır ve IN_PROGRESS olur.  
**Kabul kriteri:** Eş zamanlı iki talebin yalnızca biri başarılı olur.

### UC-031 — Atanmış göreve başlama

**İlgili gereksinim:** FR-031  
**Aktörler:** Görev sorumlusu  
**Ön koşul:** Kendisine atanmış TODO görevi  
**Tetikleyici:** Sorumlu atanmış TODO görevini açar.

**Başarılı akış:**

1. Sorumlu atanmış TODO görevini açar.
2. Başlatmayı seçer.
3. Sistem sorumluluğu ve durumu doğrular.
4. IN_PROGRESS kaydedilir.

**Alternatif akış:** Görev zaten başlamışsa yeni geçiş yapılmaz.  
**Hata akışı:** Başka kişinin görevi veya yanlış durum reddedilir.  
**Son koşul / iş kuralı:** Durum IN_PROGRESS olur.  
**Kabul kriteri:** Başka kişinin görevi yetkisiz başlatılamaz.

### UC-032 — Görev bilgilerini güncelleme

**İlgili gereksinim:** FR-032  
**Aktörler:** Yetkili yönetici veya görev sorumlusu  
**Ön koşul:** Alan bazlı güncelleme izni  
**Tetikleyici:** Üye görevi açar.

**Başarılı akış:**

1. Üye görevi açar.
2. İzinli alanları düzenler.
3. Sistem alan bazlı izinleri ve değerleri doğrular.
4. Değişiklik kaydedilir.

**Alternatif akış:** Yönetici ve sorumlu farklı alanları düzenleyebilir.  
**Hata akışı:** Durum veya atama genel güncelleme ile değiştirilemez.  
**Son koşul / iş kuralı:** İzin verilen görev bilgileri değiştirilir.  
**Kabul kriteri:** Sorumlu kişi durum veya atamayı genel güncelleme yoluyla atlatamaz.

### UC-033 — İlerleme notu ekleme

**İlgili gereksinim:** FR-033  
**Aktörler:** Görev sorumlusu  
**Ön koşul:** IN_PROGRESS ve güncelleme izni  
**Tetikleyici:** Sorumlu ilerleme notu girer.

**Başarılı akış:**

1. Sorumlu ilerleme notu girer.
2. Sistem aktif sorumluluk ve IN_PROGRESS kontrolü yapar.
3. Notu yazar ve zamanla kaydeder.

**Alternatif akış:** Birden fazla ilerleme notu eklenebilir.  
**Hata akışı:** Yanlış durum veya yetkisiz yazar reddedilir.  
**Son koşul / iş kuralı:** Yapılan işler ve ilerleme bilgileri kaydedilir.  
**Kabul kriteri:** Not görev ve yazarıyla ilişkilendirilir.

### UC-034 — Teknik bilgileri ekleme

**İlgili gereksinim:** FR-034  
**Aktörler:** Görev sorumlusu  
**Ön koşul:** Yazılım görevi ve güncelleme izni  
**Tetikleyici:** Sorumlu yazılım görevini açar.

**Başarılı akış:**

1. Sorumlu yazılım görevini açar.
2. Branch ve MR bilgilerini girer.
3. Sistem alanları doğrular.
4. Teknik bilgiler kaydedilir.

**Alternatif akış:** Genel görevlerde teknik alanlar zorunlu değildir.  
**Hata akışı:** Geçersiz bilgi reddedilir; otomatik merge yapılmaz.  
**Son koşul / iş kuralı:** Branch ve MR bağlantısı manuel kaydedilir.  
**Kabul kriteri:** Genel görevlerde teknik alanlar zorunlu tutulmaz; otomatik merge yapılmaz.

### UC-035 — Görevi bırakma

**İlgili gereksinim:** FR-035  
**Aktörler:** Görev sorumlusu veya yetkili yönetici  
**Ön koşul:** IN_PROGRESS ve bırakma izni  
**Tetikleyici:** Sorumlu veya yetkili yönetici bırakmayı seçer.

**Başarılı akış:**

1. Sorumlu veya yetkili yönetici bırakmayı seçer.
2. Sistem izin ve IN_PROGRESS kontrolü yapar.
3. Sorumluyu kaldırır ve TODO yapar.
4. Notları korur.

**Alternatif akış:** Görev tekrar havuzdan üstlenilebilir.  
**Hata akışı:** IN_REVIEW görev doğrudan bırakılamaz.  
**Son koşul / iş kuralı:** Sorumlu kaldırılır, görev TODO olur.  
**Kabul kriteri:** Geçmiş notlar korunur; incelemedeki görev doğrudan bırakılamaz.

### UC-036 — Görevlerim

**İlgili gereksinim:** FR-036  
**Aktörler:** ACT-02  
**Ön koşul:** Aktif üyelikler  
**Tetikleyici:** Kullanıcı Görevlerim ekranını açar.

**Başarılı akış:**

1. Kullanıcı Görevlerim ekranını açar.
2. Sistem aktif üyelikleri ve atamaları filtreler.
3. Erişilebilir görevleri listeler.

**Alternatif akış:** Birden fazla projeden görevler gösterilebilir.  
**Hata akışı:** Kaldırılan üyeliğe ait görevler dönmez.  
**Son koşul / iş kuralı:** Kullanıcı kendisine atanmış erişilebilir görevleri listeler.  
**Kabul kriteri:** Üyeliği kaldırılan projenin görevleri listelenmez.

### UC-037 — Görev teslimi

**İlgili gereksinim:** FR-037  
**Aktörler:** Görev sorumlusu  
**Ön koşul:** IN_PROGRESS ve teslim izni  
**Tetikleyici:** Sorumlu teslimi seçer.

**Başarılı akış:**

1. Sorumlu teslimi seçer.
2. Teslim notu ve gerekli teknik bilgileri girer.
3. Sistem izin, durum ve proje kurallarını doğrular.
4. Teslim kaydını oluşturur.
5. Onay gerekiyorsa IN_REVIEW, gerekmiyorsa DONE yapar.

**Alternatif akış:** Bireysel veya onaysız proje doğrudan DONE olabilir.  
**Hata akışı:** Eksik alan veya yanlış durum: teslim ve durum değişikliği yapılmaz.  
**Son koşul / iş kuralı:** Teslim kaydı oluşturulur; gerekli not ve teknik alanlar doğrulanır.  
**Kabul kriteri:** Onay zorunluysa IN_REVIEW, değilse DONE olur; eksik teslim reddedilir.

### UC-038 — İnceleme kuyruğu

**İlgili gereksinim:** FR-038  
**Aktörler:** Yetkili inceleyici  
**Ön koşul:** İnceleme izni  
**Tetikleyici:** İnceleyici kuyruğu açar.

**Başarılı akış:**

1. İnceleyici kuyruğu açar.
2. Sistem proje ve inceleme iznini kontrol eder.
3. Güncel IN_REVIEW teslimlerini listeler.

**Alternatif akış:** Kuyruk boş olabilir.  
**Hata akışı:** Başka proje teslimi gösterilmez.  
**Son koşul / iş kuralı:** Erişilebilir IN_REVIEW görevleri ve teslimleri listelenir.  
**Kabul kriteri:** Başka projenin teslimi görüntülenmez.

### UC-039 — Görev onaylama

**İlgili gereksinim:** FR-039  
**Aktörler:** Yetkili inceleyici  
**Ön koşul:** IN_REVIEW, güncel teslim, onay izni  
**Tetikleyici:** İnceleyici güncel teslimi açar.

**Başarılı akış:**

1. İnceleyici güncel teslimi açar.
2. Onay verir.
3. Sistem izin, durum ve kendi teslimi olmama koşulunu kontrol eder.
4. Kararı kaydeder ve DONE yapar.

**Alternatif akış:** Başka inceleyici önce karar verdiyse güncel durum gösterilir.  
**Hata akışı:** Kendi teslimi veya ikinci karar reddedilir.  
**Son koşul / iş kuralı:** İnceleme kaydı oluşturulur ve görev DONE olur.  
**Kabul kriteri:** Kendi teslimini onaylama ve aynı teslimi ikinci kez karara bağlama reddedilir.

### UC-040 — Revizyon isteme

**İlgili gereksinim:** FR-040  
**Aktörler:** Yetkili inceleyici  
**Ön koşul:** IN_REVIEW, güncel teslim, inceleme izni  
**Tetikleyici:** İnceleyici güncel teslimi açar.

**Başarılı akış:**

1. İnceleyici güncel teslimi açar.
2. Revizyon açıklaması girer.
3. Sistem izin ve durum kontrolü yapar.
4. Kararı kaydeder ve IN_PROGRESS yapar.
5. Sorumluyu korur.

**Alternatif akış:** Sorumlu açıklamayı okuyup çalışmaya devam eder.  
**Hata akışı:** Boş açıklama veya karara bağlanmış teslim reddedilir.  
**Son koşul / iş kuralı:** Zorunlu açıklama ile revizyon kaydı oluşturulur; görev IN_PROGRESS olur.  
**Kabul kriteri:** Sorumlu korunur; eski teslim değişmez.

### UC-041 — Yeniden teslim

**İlgili gereksinim:** FR-041  
**Aktörler:** Görev sorumlusu  
**Ön koşul:** Revizyon sonrası IN_PROGRESS  
**Tetikleyici:** Sorumlu revizyonu inceler.

**Başarılı akış:**

1. Sorumlu revizyonu inceler.
2. Gerekli düzeltmeleri yapar.
3. Yeni teslim bilgilerini girer.
4. Sistem UC-037 kurallarını uygular ve yeni teslim oluşturur.

**Alternatif akış:** Onay politikası geçerli kurala göre uygulanır; AD-08 açık.  
**Hata akışı:** Eski teslim üzerine yazılmaz; yanlış durum reddedilir.  
**Son koşul / iş kuralı:** Yeni teslim kaydı oluşturulur ve geçerli teslim akışı uygulanır.  
**Kabul kriteri:** Önceki teslim ve incelemeler korunur.

### UC-042 — Teslim geçmişi

**İlgili gereksinim:** FR-042  
**Aktörler:** Yetkili proje üyesi  
**Ön koşul:** Görev ve geçmiş görüntüleme izni  
**Tetikleyici:** Yetkili üye görev geçmişini açar.

**Başarılı akış:**

1. Yetkili üye görev geçmişini açar.
2. Sistem kapsam ve geçmiş iznini kontrol eder.
3. Teslimleri ve kararları kronolojik gösterir.

**Alternatif akış:** Henüz teslim yoksa boş geçmiş gösterilir.  
**Hata akışı:** Yetkisiz içerik veya geçmiş değişikliği reddedilir.  
**Son koşul / iş kuralı:** Teslimler ve inceleme kararları kronolojik görüntülenir.  
**Kabul kriteri:** Geçmiş kararlar normal görev güncellemesiyle değiştirilemez.

### UC-043 — Platform operasyonel yönetimi

**İlgili gereksinim:** FR-043  
**Aktörler:** ACT-04  
**Ön koşul:** Platform yönetim izni  
**Tetikleyici:** Platform yöneticisi operasyon panelini açar.

**Başarılı akış:**

1. Platform yöneticisi operasyon panelini açar.
2. Sistem platform iznini doğrular.
3. Hesap ve Workspace metadatasını listeler.
4. İzinli durum işlemini uygular.

**Alternatif akış:** Sadece görüntüleme yapılabilir.  
**Hata akışı:** Özel proje içeriğine varsayılan erişim verilmez.  
**Son koşul / iş kuralı:** Hesap ve Workspace operasyonel metadatası görüntülenir; izinli durum işlemleri yapılır.  
**Kabul kriteri:** Özel proje içeriğine varsayılan erişim verilmez.

### UC-045 — İşlem geçmişi görüntüleme

**İlgili gereksinim:** FR-045  
**Aktörler:** Yetkili yönetici veya proje üyesi  
**Ön koşul:** İlgili geçmiş görüntüleme izni  
**Tetikleyici:** Yetkili kişi işlem geçmişini açar.

**Başarılı akış:**

1. Yetkili kişi işlem geçmişini açar.
2. Sistem kapsam ve görünürlük izinlerini kontrol eder.
3. İzinli kayıtları listeler.

**Alternatif akış:** Tarih ve işlem türü filtreleri uygulanabilir.  
**Hata akışı:** Başka kapsam veya hassas bilgiler gösterilmez.  
**Son koşul / iş kuralı:** Kapsama uygun kayıtlar listelenir.  
**Kabul kriteri:** Başka alanın kayıtları veya yetkisiz hassas bilgiler gösterilmez.

## Çapraz kesen gereksinimler

- FR-026: Her korumalı istekte kapsam ve izin doğrulaması; başarısız kontrol işlemi durdurur.
- FR-044: Kritik başarılı değişikliklerde aktör, zaman, kaynak ve işlem kaydedilir; sırlar kaydedilmez.

## Açık kararlar

AD-01–AD-09 için [FR dokümanının 10. bölümü](03-functional-requirements.md#10-açık-kararlar-ve-önerilen-başlangıç-politikaları) geçerlidir. Özellikle aktif görev yeniden atama, sahiplik devri sonrası eski rol, son proje yöneticisinin ayrılması, davet süresi, devam eden teslimlerde ayar değişikliği ve e-posta değişikliği politikaları kesinleştirilmelidir. Alternatif akışlarda belirtilen yeni davranışlar öneridir.

## Sonraki aşama

07-activity-diagrams: kayıt/davet, proje oluşturma, üyelik yönetimi, görev üstlenme, teslim ve revizyon süreçleri.
