# 04 — Non-Functional Requirements | Fonksiyonel Olmayan Gereksinimler

**Sürüm:** 0.1  
**Durum:** Tasarım taslağı — onay bekliyor  
**Referanslar:** [Project Overview](01-project-overview.md), [Actor Definitions](02-actor-definitions.md), [Functional Requirements](03-functional-requirements.md)

## 1. Amaç

Bu belge merkezi olarak barındırılan, çok kiracılı proje yönetim platformunun kalite ve güvenlik gereksinimlerini tanımlar. NFR kimlikleri mimari kararlar, testler ve kabul kriterlerinde korunacaktır. Sayısal hedefler önerilen MVP hedefleridir; ölçülmüş sonuç veya hizmet garantisi değildir.

## 2. Güvenlik ve veri izolasyonu

| ID | Gereksinim | Kabul kriteri / doğrulama |
|---|---|---|
| NFR-001 | Tenant izolasyonu | Her özel kaynak sorgusu yetkili Workspace kapsamıyla sınırlandırılır. Başka Workspace kimliğiyle listeleme, okuma, yazma ve dışa aktarma denemeleri başarısız olur. |
| NFR-002 | Proje izolasyonu | Workspace üyeliği tek başına özel proje erişimi sağlamaz. URL veya API kaynak kimliği değiştirilerek başka projeye erişilemez. |
| NFR-003 | Sunucu tarafı yetkilendirme | Her korumalı işlem aktif hesap, üyelik, kapsam ve izin açısından doğrulanır. Angular guard veya gizli menü tek güvenlik kontrolü değildir. |
| NFR-004 | En az yetki | Varsayılan erişim reddedilir. Kullanıcı kendi rolünü yükseltemez veya devretmeye yetkili olmadığı izinleri veremez. |
| NFR-005 | Platform yönetimi sınırı | Platform Admin varsayılan olarak özel proje içeriklerini okuyamaz. Olası destek erişimi ayrı, süreli ve denetlenebilir politika gerektirir. |
| NFR-006 | Parola güvenliği | Parolalar düz metin saklanmaz; Argon2id veya uygun maliyet parametreli bcrypt kullanılır. Parola ve hash API yanıtlarına dahil edilmez. |
| NFR-007 | Güvenli iletişim | Üretim ortamında HTTPS zorunludur. Gizli bilgiler URL sorgularında veya istemci paketinde bulunmaz; davet bağlantıları özel olarak korunur. |
| NFR-008 | Oturum güvenliği | Çıkış, hesap pasifleştirme ve erişim iptali sonrası ilgili erişim engellenir. Oturum süresi ve yenileme stratejisi mimari tasarımda belirlenir. |
| NFR-009 | Davet ve doğrulama tokenları | Kriptografik rastgele, süreli ve tek kullanımlık tokenlar kullanılır; sunucuda özetleri saklanır. Davet doğrulanmış hedef e-posta ile eşleşir. Tekrar kullanım reddedilir. |
| NFR-010 | Kötüye kullanım koruması | Giriş, kayıt, parola sıfırlama ve davet uçlarında hız sınırlaması uygulanır. Hesap varlığını açığa çıkaran gereksiz hata ayrıntıları verilmez. |
| NFR-011 | Girdi ve web güvenliği | Sunucu tarafında doğrulama, parametreli sorgular, güvenli çıktı kodlama, uygun CORS ve oturum yöntemine göre CSRF koruması uygulanır. XSS, SQL injection ve yetkisiz kaynak erişimi test edilir. |
| NFR-012 | Gizli bilgi yönetimi | Şifreler, API anahtarları ve bağlantı bilgileri Git deposuna eklenmez. Ortam bazlı secret yönetimi ve erişim sınırları uygulanır. |

## 3. Veri bütünlüğü ve eş zamanlılık

| ID | Gereksinim | Kabul kriteri / doğrulama |
|---|---|---|
| NFR-013 | Atomik görev üstlenme | Aynı boş göreve eş zamanlı iki geçerli üstlenme isteğinden yalnızca biri başarılı olur; diğeri çakışma yanıtı alır. |
| NFR-014 | Tekil üyelik | Aynı kullanıcı ve Workspace veya Project için yinelenen üyelik oluşmaz; veri tabanı kısıtlarıyla korunur. |
| NFR-015 | Atomik davet kabulü | Davet kabulü ve gerekli üyeliklerin oluşturulması tek işlem bütünlüğünde gerçekleşir. Hata halinde kısmi üyelik kalmaz. |
| NFR-016 | Kontrollü durum geçişleri | FR dokümanındaki izinli geçişler sunucuda uygulanır. Eski sürüm üzerinden yapılan çakışan güncelleme sessizce diğer değişikliği ezmez. |
| NFR-017 | İlişkisel bütünlük | Görev, atanan üye ve proje aynı yetki kapsamına ait olmalıdır. Geçersiz çapraz proje veya Workspace ilişkileri reddedilir. |
| NFR-018 | İnceleme bütünlüğü | Aynı teslim için çelişkili nihai kararlar eş zamanlı kaydedilemez. Önceki teslimler ve revizyon geçmişi korunur. |

## 4. Performans ve ölçeklenebilirlik

| ID | Gereksinim | Kabul kriteri / doğrulama |
|---|---|---|
| NFR-019 | API yanıt süresi | Öneri: normal okuma işlemleri p95 ≤ 500 ms, yazma işlemleri p95 ≤ 1000 ms; e-posta teslimi ve dış servisler hariç. |
| NFR-020 | Sayfalama | Büyük görev, üye ve işlem geçmişi listeleri sınırlı sayfa boyutuyla sunulur; sınırsız sonuç döndürülmez. Öneri: varsayılan 25, üst sınır 100. |
| NFR-021 | Başlangıç yük kapasitesi | Öneri: 50 eş zamanlı aktif kullanıcı, 10 Workspace, 50 proje ve toplam 10.000 görev içeren sentetik veriyle 15 dakikalık yük testi; beklenmeyen sunucu hatası oranı %1 altında. |
| NFR-022 | Sorgu verimliliği | Workspace, Project, üyelik, durum ve atanan kişi filtreleri için sorgu planları incelenir; gerekli indeksler ölçümle belirlenir. |
| NFR-023 | Ölçeklenebilirlik | Uygulama durumu tek bir sunucu belleğine bağımlı tasarlanmaz; ileride birden fazla uygulama örneği çalıştırılabilmesi için oturum ve eş zamanlılık stratejisi uyumlu olmalıdır. |

Yük testi ortamının CPU, RAM, veri tabanı, ağ koşulları ve istek dağılımı test raporunda belirtilir. Hedefler pilot kullanım sonrası yeniden değerlendirilir.

## 5. Güvenilirlik ve operasyon

| ID | Gereksinim | Kabul kriteri / doğrulama |
|---|---|---|
| NFR-024 | Kullanılabilirlik | Öneri: pilot üretim ortamında aylık %99 erişilebilirlik hedefi; ölçüm yöntemi ve planlı bakım politikası yayın öncesinde belirlenir. |
| NFR-025 | Yedekleme ve geri yükleme | Öneri: günlük şifreli veri tabanı yedeği, RPO ≤ 24 saat, RTO ≤ 4 saat. İzole ortamda geri yükleme testiyle doğrulanır. |
| NFR-026 | E-posta hata toleransı | E-posta servisi başarısız olduğunda davet kaydı kaybolmaz; gönderim hatası izlenebilir ve güvenli yeniden gönderim mümkündür. |
| NFR-027 | Hata yönetimi | Kullanıcıya anlaşılır hata mesajı ve uygun HTTP durum kodu döndürülür; stack trace, SQL ve gizli yapılandırma açığa çıkmaz. |
| NFR-028 | Gözlemlenebilirlik | Sağlık kontrolleri, yapılandırılmış loglar, istek korelasyon kimliği, hata oranı ve yanıt süresi ölçümleri bulunur. |
| NFR-029 | Denetim kayıtları | Kritik üyelik, izin, davet, ayar, atama ve durum değişiklikleri aktör, zaman, kapsam ve işlemle kaydedilir. Normal kullanıcı kayıtları değiştiremez; token ve parola loglanmaz. |

## 6. Kullanılabilirlik ve erişilebilirlik

| ID | Gereksinim | Kabul kriteri / doğrulama |
|---|---|---|
| NFR-030 | Tutarlı arayüz | Aktif Workspace ve Project açıkça gösterilir; kapsam değişiminde eski veriler yeni kapsamda gösterilmez. |
| NFR-031 | Erişilebilirlik | WCAG 2.2 AA hedeflenir; klavye erişimi, görünür odak, form etiketleri, kontrast ve ekran okuyucu kontrolleri yapılır. Kanban için sürükle-bırak dışında klavye ile işlem yolu bulunur. |
| NFR-032 | Responsive tasarım | 360 px mobil, 768 px tablet ve 1440 px masaüstü genişliklerinde temel kayıt, davet, görev ve inceleme işlemleri kullanılabilir. Kanban yatay kaydırma kullanabilir. |
| NFR-033 | Kullanıcı geri bildirimi | Yükleniyor, boş liste, başarı, hata ve yetkisiz erişim durumları ayrıştırılır. Kritik işlemler açık onay ister; tekrar tıklama çift işlem üretmez. |
| NFR-034 | Dil ve zaman | Türkçe karakterler UTF-8 ile korunur; zaman damgaları UTC saklanır ve kullanıcıya uygun saat diliminde gösterilir. Metinler ileride çeviriye uygun düzenlenir. |

## 7. Bakım, test ve gizlilik

| ID | Gereksinim | Kabul kriteri / doğrulama |
|---|---|---|
| NFR-035 | Modülerlik | Kimlik, Workspace, Project, yetkilendirme, davet ve görev modüllerinin sorumlulukları ayrıdır. İş kuralları UI bileşenlerine bağımlı değildir. |
| NFR-036 | Tekrarlanabilir kurulum | Ortam değişkenleri örnek dosyayla belgelenir; temiz ortamda kurulum ve veri tabanı migration işlemleri dokümana göre çalıştırılabilir. |
| NFR-037 | Test edilebilirlik | Kritik izin, tenant izolasyonu, davet kabulü, görev üstlenme ve inceleme geçişleri için olumlu ve olumsuz otomatik testler bulunur. |
| NFR-038 | API sözleşmesi | REST API istek, yanıt ve hata biçimleri belgelenir; kırıcı değişiklikler kontrollü yapılır. |
| NFR-039 | Veri minimizasyonu | Yalnızca gerekli hesap ve proje verileri toplanır. Üye listeleri ve loglar gereksiz kişisel bilgi içermez. |
| NFR-040 | Veri yaşam döngüsü | Hesap silme, arşivleme, yedek ve log saklama politikaları üretim öncesinde belirlenir; KVKK kapsamındaki yükümlülükler kullanım bağlamına göre değerlendirilir. |

## 8. Kritik kabul testleri ve izlenebilirlik

| Test | Senaryo | NFR |
|---|---|---|
| QT-01 | A Workspace üyesi B Workspace kaynak kimliğini kullanır; erişim reddedilir. | 001–004 |
| QT-02 | Aynı Workspace içindeki yetkisiz kullanıcı özel projeye doğrudan API isteği gönderir. | 002–004 |
| QT-03 | Teknik lider izin verilmeyen rolü davet etmeye çalışır. | 003–004, 009 |
| QT-04 | İki geliştirici aynı görevi aynı anda üstlenir. | 013, 016 |
| QT-05 | Davet iki kez kabul edilir veya başka e-posta ile kullanılır. | 009, 014–015 |
| QT-06 | Üyeliği iptal edilen kullanıcı mevcut oturumla proje verisi ister. | 003, 008 |
| QT-07 | Aynı teslim eş zamanlı onay ve revizyon alır. | 016, 018 |
| QT-08 | Sentetik veriyle yük testi yapılır. | 019–023 |
| QT-09 | Yedekten izole ortama geri yükleme yapılır. | 025 |
| QT-10 | E-posta sağlayıcısı geçici olarak erişilemez. | 026 |
| QT-11 | Klavyeyle görev üstlenme, teslim ve inceleme tamamlanır. | 031–033 |
| QT-12 | Kritik işlemler ve başarısız istekler loglarda incelenir; gizli bilgi bulunmaz. | 012, 027–029 |

## 9. Açık kararlar

- Performans, yük kapasitesi, kullanılabilirlik, RPO ve RTO sayıları öneridir; altyapı ve pilot kullanıcı sayısı henüz belirlenmemiştir.
- Oturum mekanizması, token süreleri, hız sınırlama eşikleri ve e-posta yeniden deneme politikası mimari/API tasarımında kararlaştırılacaktır.
- Workspace yöneticisinin özel proje içeriklerine erişimi, rol devri sınırları ve davet süresi önceki FR belgesindeki AD kararlarına bağlıdır.
- Veri saklama, hesap silme, destek erişimi ve yedek saklama süreleri üretim öncesinde onaylanmalıdır.
- Bu belge bir güvenlik denetimi, WCAG uygunluk raporu veya performans testi sonucu değildir; doğrulama kriterlerini tanımlar.

## 10. Sonraki aşama

`05-use-case-diagram.md`: ACT ve FR kimlikleri kullanılarak kimlik, Workspace, davet, proje, görev ve inceleme süreçlerinin Use Case diyagramları oluşturulacaktır. Güvenlik kontrolleri ilgili senaryolara ön koşul ve alternatif akış olarak eklenecektir.
