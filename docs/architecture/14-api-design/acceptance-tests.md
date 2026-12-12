# API kabul testi planı

Tasarım taslağı — başarılı test sonucu değil. Backend uygulaması sonrası gerçek PostgreSQL üzerinde HTTP, CSRF ve eşzamanlı testleri çalıştır.

| Test | Endpoint / konu | Beklenen |
|---|---|---|
| API-T01 | CSRF bootstrap ve login | Anonim cookie/header yoksa mutasyon 403; geçerli bağlam ile login; eski CSRF login sonrası geçersiz |
| API-T02 | register, reset request | Var/yok e-posta eşdeğer genel 202; rate limit 429; sır loglanmaz |
| API-T03 | verify/reset token | Tek tüketim; ikinci kullanım 400; reset eski oturumları iptal eder |
| API-T04 | session ve logout | ACTIVE kullanıcı 200, çıkış/süre/askı sonrası 401 |
| API-T05 | cross-tenant GET/PATCH | Başka Workspace UUID veya Project UUID 404; sayı/listede sızıntı yok |
| API-T06 | workspace metadata | OWNER proje üyesi değilse summary contentAccessible=false; task detay 404 |
| API-T07 | workspace create / project create | Owner/settings veya project admin/settings hatasında tüm transaction rollback |
| API-T08 | workspace ownership | Son OWNER leave 409; başka üyeye yetkili devir atomik |
| API-T09 | project member add | B Workspace üyeliği veya tekrarlı aktif üyelik reddedilir |
| API-T10 | TL invite ve add | Ayar kapalı 403; ayar açık DEVELOPER/VIEWER başarı; PROJECT_ADMIN ret |
| API-T11 | eligible-workspace-members | Yalnız add izni, aynı Workspace, aktif ve projeye eklenmemiş adaylar, minimum DTO |
| API-T12 | external project invitation | Workspace dış davet kapalı ret; açıkken yalnız gerekli Workspace MEMBER ve hedef proje |
| API-T13 | invitation validate / accept | Geçersiz token valid=false; yanlış e-posta veya güncel issuer yetkisi yoksa kabul ret |
| API-T14 | invitation parallel accept | Çift üyelik yok; aynı token tüketimi tek işlem |
| API-T15 | invitation resend | Yeni id/token; eski PENDING iptal; ACCEPTED tekrar kullanılmaz |
| API-T16 | task create / assign | TODO, tek sorumlu; başka projeye atama ret; atama statüyü değiştirmez |
| API-T17 | task metadata whitelist | status, assignee, createdBy eklenirse 400/422; role veya state uygunsuzsa 403/409 |
| API-T18 | claim parallel | İki geçerli aktörden birisi 200, diğeri 409; tek audit |
| API-T19 | start / release | Başkası atanmışsa ret, IN_REVIEW release 409; release geçmişi korur |
| API-T20 | technical-info / note | Sahiplik ve SOFTWARE kontrolü; note task version artırır; stale version 409 |
| API-T21 | submit / resubmit | Eksik zorunlu alan 422; doğru reviewRequired; attempt artar, eski içerik sabit |
| API-T22 | approve vs revision | Tek güncel PENDING_REVIEW kararı; rakip 409; kendi teslimi 403 |
| API-T23 | review revision feedback | Boş gerekçe 422; sorumlu korunur; yeni teslim ayrı attempt |
| API-T24 | project workflow settings | Bekleyen inceleme otomatik DONE olmaz |
| API-T25 | viewer / role escalation | Viewer task POST 403; self role patch ret |
| API-T26 | remove member | İptalden sonra yeni request ve my-tasks kayıt yok; scope diğer proje etkilenmez |
| API-T27 | platform admin | Yalnız operasyon metadata; özel proje verisine rol ile erişim yok |
| API-T28 | audit | GET scope filtre, mutasyon endpoint yok; kritik audit hatası rollback |
| API-T29 | pagination / filters | page negatif veya size>100 ret; totals yalnız görünür kayıt |
| API-T30 | error response | Problem status HTTP ile eşit; requestId; secrets/stack trace yok |
| API-T31 | membership revoke race | İptal commit sonrası yeni mutasyon reddedilir; kilit protokolü yarışta tutarlı |
| API-T32 | mail failure | Davet kaydı kalır, FAILED/PENDING izlenir; yeniden gönderme kontrollü |
