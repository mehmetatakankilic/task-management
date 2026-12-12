# 07 — Activity Diagrams | Aktivite Diyagramları

**Sürüm:** 0.1 — Taslak

**Referanslar:** [FR](03-functional-requirements.md), [NFR](04-non-functional-requirements.md), [Use Case Specifications](06-use-case-specifications.md).

## Ortak kurallar

Her korumalı işlem FR-026 kapsamında sunucu tarafında kapsam, üyelik, izin ve güncel durum kontrolü yapar. Kritik değişiklikler FR-044 kapsamında denetlenir. Başarısız atomik işlemler kısmi veri bırakmaz. Diyagramlar Mermaid flowchart ile aktivite akışlarını temsil eder; biçimsel UML activity notation değildir. Ana iş akışları gösterilir, tüm 43 UC için ayrı diyagram değildir.

## AD-G01 — Kayıt ve kimlik doğrulama

**İlgili senaryolar:** UC-001–006 (ana akış: 001–003).

[Mermaid kaynağı](07-activity-diagrams/01-authentication.mmd)

```mermaid
flowchart TD
    A([Başla]) --> B{Hesap var mı?}
    B -->|Hayır| C[Kayıt bilgilerini gir]
    C --> D{Bilgiler geçerli mi?}
    D -->|Hayır| C
    D -->|Evet| E[Doğrulama bekleyen hesap oluştur ve e-posta gönder]
    E --> F{Doğrulama tokenı geçerli mi?}
    F -->|Hayır| G[Doğrulama reddedilir]
    F -->|Evet| H[E-postayı doğrula ve tokenı tüket]
    B -->|Evet| I[Giriş bilgilerini gir]
    H --> I
    I --> J{Kimlik bilgileri ve hesap aktif mi?}
    J -->|Hayır| K[Güvenli hata yanıtı]
    J -->|Evet| L{E-posta doğrulanmış mı?}
    L -->|Hayır| E2[Doğrulama ekranına yönlendir]
    L -->|Evet| M[Oturum oluştur]
    M --> N{Davet bağlamı var mı?}
    N -->|Evet| O[Davet kabul ekranı]
    N -->|Hayır| P[Erişilebilir Workspace listesi]
    O --> Z([Bitir])
    P --> Z
    G --> Z
    K --> Z
    E2 --> Z
```

**İş kuralları / not:** Çıkış oturumu geçersiz kılar; şifre sıfırlama ve profil güncelleme UC-004–006 kapsamında ayrı işlemlerdir.

## AD-G02 — Workspace oluşturma

**İlgili senaryolar:** UC-007–009.

[Mermaid kaynağı](07-activity-diagrams/02-workspace.mmd)

```mermaid
flowchart TD
    A([Başla]) --> B[Workspace bilgilerini gir]
    B --> C{Aktif doğrulanmış hesap ve geçerli veri?}
    C -->|Hayır| X[İşlemi reddet]
    C -->|Evet| D[Workspace ve OWNER üyeliğini tek işlemde oluştur]
    D --> E{İşlem başarılı mı?}
    E -->|Hayır| F[Geri al ve hata bildir]
    E -->|Evet| G[Denetim kaydı ile değişikliği tamamla]
    G --> H[Workspace dashboard aç]
    H --> Z([Bitir])
    X --> Z
    F --> Z
```

**İş kuralları / not:** Workspace geçişinde üyelik ve kapsam yeniden doğrulanır; ayarlar yalnızca izinli aktörlerce değiştirilir.

## AD-G03 — Davet ve üyelik

**İlgili senaryolar:** UC-013–018, UC-021.

[Mermaid kaynağı](07-activity-diagrams/03-invitation.mmd)

```mermaid
flowchart TD
    A([Başla]) --> B[E-posta, kapsam ve hedef rol seç]
    B --> C{Davet ve rol verme izni var mı?}
    C -->|Hayır| X[Reddet]
    C -->|Evet| D[Süreli tek kullanımlık davet oluştur]
    D --> E[E-posta gönder]
    E --> F{Gönderim başarılı mı?}
    F -->|Hayır| Y[Gönderim hatası ve yeniden deneme seçeneği]
    F -->|Evet| G[Davetli bağlantıyı açar]
    G --> H{Davet geçerli mi?}
    H -->|Hayır| X
    H -->|Evet| I{Hesap var mı?}
    I -->|Hayır| J[Kayıt ve e-posta doğrulama]
    I -->|Evet| K[Giriş yap]
    J --> K
    K --> L[Davet kabulü talebi]
    L --> M{E-posta, token, kapsam ve güncel yetki geçerli mi?}
    M -->|Hayır| X
    M -->|Evet| N[Atomik üyelik oluştur veya mevcut üyeliği koru]
    N --> O[Davet tüketimi ve denetim kaydı]
    O --> P[İzinli kaynaklara eriş]
    P --> Z([Bitir])
    X --> Z
    Y --> Z
```

**İş kuralları / not:** Proje davetinde gerekirse sınırlı Workspace üyeliği AD-06 önerisine göre oluşturulur. İptal ve yeniden gönderim UC-016; tekrar kabul çift üyelik yaratmaz.

## AD-G04 — Proje oluşturma ve yapılandırma

**İlgili senaryolar:** UC-019–025.

[Mermaid kaynağı](07-activity-diagrams/04-project.mmd)

```mermaid
flowchart TD
    A([Başla]) --> B[Workspace seç ve proje bilgilerini gir]
    B --> C{Workspace kapsamında oluşturma izni var mı?}
    C -->|Hayır| X[Reddet]
    C -->|Evet| D{Bilgiler geçerli mi?}
    D -->|Hayır| B
    D -->|Evet| E[Proje, varsayılan ayarlar ve ilk yönetici üyeliğini oluştur]
    E --> F[Proje yapılandırmasını aç]
    F --> G{Ayar değiştirme izni var mı?}
    G -->|Hayır| Z([Bitir])
    G -->|Evet| H[Ayar veya izin değişikliği gir]
    H --> I{Kapsam ve yetki sınırları geçerli mi?}
    I -->|Hayır| X
    I -->|Evet| J[Değişikliği kaydet ve denetim kaydı oluştur]
    J --> Z
    X --> Z
```

**İş kuralları / not:** İlk yönetici üyeliği ve ayarların atomik oluşturulması tasarım önerisidir. Mevcut görevleri etkileyen ayarlar AD-08 kapsamında açık kalır.

## AD-G05 — Görev oluşturma ve atama

**İlgili senaryolar:** UC-027–029.

[Mermaid kaynağı](07-activity-diagrams/05-task-assignment.mmd)

```mermaid
flowchart TD
    A([Başla]) --> B[Proje ve görev bilgilerini seç]
    B --> C{Oluşturma izni ve geçerli veri?}
    C -->|Hayır| X[Reddet]
    C -->|Evet| D{Doğrudan atama mı?}
    D -->|Hayır| E[TODO ve boş sorumlu ile oluştur]
    D -->|Evet| F[Hedef üyeyi seç]
    F --> G{Atama izni ve aktif uygun proje üyesi?}
    G -->|Hayır| X
    G -->|Evet| H[TODO ve tek sorumlu ile oluştur]
    E --> I[Denetim kaydı ve görev panosu]
    H --> I
    I --> Z([Bitir])
    X --> Z
```

**İş kuralları / not:** Mevcut göreve atama durumunu tek başına değiştirmez. Aktif görev yeniden atama politikası açık kalır.

## AD-G06 — Görev üstlenme ve geliştirme

**İlgili senaryolar:** UC-030–036.

[Mermaid kaynağı](07-activity-diagrams/06-task-development.mmd)

```mermaid
flowchart TD
    A([Başla]) --> B[Yetkili görev panosunu aç]
    B --> C{Görev TODO mu?}
    C -->|Hayır| X[Reddet veya güncel durumu göster]
    C -->|Evet| D{Sorumlu kim?}
    D -->|Boş| E[Üstlenme talebi]
    D -->|Kendisi| F[Başlama talebi]
    D -->|Başka üye| X
    E --> G{İzin ve güncel durum atomik kontrolde geçerli mi?}
    F --> G
    G -->|Hayır| X
    G -->|Evet| H[Sorumluyu kaydet ve IN_PROGRESS yap]
    H --> I[İlerleme notu ve gerekiyorsa teknik bilgi ekle]
    I --> J{Sonraki işlem?}
    J -->|Devam| I
    J -->|Teslim| K[Teslim akışına geç]
    J -->|Bırak| L{Bırakma izni ve IN_PROGRESS geçerli mi?}
    L -->|Hayır| X
    L -->|Evet| M[Sorumluyu kaldır, TODO yap, geçmişi koru]
    M --> Z([Bitir])
    K --> Z
    X --> Z
```

**İş kuralları / not:** Eş zamanlı üstlenmede yalnızca bir işlem kazanır. Not güncellemeleri de sunucu tarafında yetki ve durum kontrolünden geçer.

## AD-G07 — Görev teslimi ve inceleme

**İlgili senaryolar:** UC-037–042.

[Mermaid kaynağı](07-activity-diagrams/07-task-review.mmd)

```mermaid
flowchart TD
    A([Başla]) --> B[Sorumlu teslim notu ve gerekli teknik bilgileri girer]
    B --> C{İzin, IN_PROGRESS ve zorunlu alanlar geçerli mi?}
    C -->|Hayır| X[Reddet, durum değişmez]
    C -->|Evet| D[Yeni teslim kaydı oluştur]
    D --> E{Onay zorunlu mu?}
    E -->|Hayır| F[DONE yap]
    E -->|Evet| G[IN_REVIEW yap]
    G --> H[Yetkili inceleyen teslimi açar]
    H --> I{İzin, güncel teslim ve farklı aktör geçerli mi?}
    I -->|Hayır| Y[İncelemeyi reddet]
    I -->|Evet| J{Karar}
    J -->|Onay| K[Onay kaydı oluştur ve DONE yap]
    J -->|Revizyon| L{Geri bildirim mevcut mu?}
    L -->|Hayır| H
    L -->|Evet| M[Revizyon kaydı oluştur ve IN_PROGRESS yap]
    M --> N[Sorumlu düzeltmeleri yapar]
    N --> B
    F --> Z([Bitir])
    K --> Z
    X --> Z
    Y --> Z
```

**İş kuralları / not:** Teslim ve durum geçişi atomiktir; her yeniden teslim yeni kayıt oluşturur. Kendi teslimini onaylama yasaktır; devam eden incelemelerde ayar değişikliği AD-08 açık kararıdır.

## AD-G08 — Üyelik sonlandırma

**İlgili senaryolar:** UC-010–012, UC-022–023.

[Mermaid kaynağı](07-activity-diagrams/08-membership-termination.mmd)

```mermaid
flowchart TD
    A([Başla]) --> B[Üyelikten ayrılma veya çıkarma talebi]
    B --> C{Kapsam ve işlem izni geçerli mi?}
    C -->|Hayır| X[Reddet]
    C -->|Evet| D{Son sahip veya yönetici mi?}
    D -->|Evet| E[Sahiplik veya yönetici devamlılığı politikasını değerlendir]
    E --> F{İşleme izin var mı?}
    F -->|Hayır| X
    F -->|Evet| G{Açık görev var mı?}
    D -->|Hayır| G
    G -->|Hayır| H[Erişimi sonlandır]
    G -->|Evet| I{Güvenlik amaçlı acil iptal mi?}
    I -->|Evet| J[Erişimi gecikmeden iptal et ve yöneticiyi bilgilendir]
    I -->|Hayır| K[Açık görev politikasını uygula]
    K --> L{Politika koşulları sağlandı mı?}
    L -->|Hayır| X
    L -->|Evet| H
    H --> M[İlgili kapsam üyeliklerini sonlandır ve geçmişi koru]
    J --> M
    M --> N[Denetim kaydı ve sonraki isteklerde erişim reddi]
    N --> Z([Bitir])
    X --> Z
```

**İş kuralları / not:** AD-05 önerisi: normal çıkarma öncesi açık görevleri çöz; güvenlik iptalini geciktirme. Son sahip/yönetici ve incelemedeki görev politikaları kesinleşmemiştir. Workspace çıkışı bağlı proje erişimlerini de kaldırır; proje çıkışı diğer projeleri etkilemez.

## Açık kararlar ve doğrulama

AD-01–09 önceki FR dokümanındaki açık kararları ifade eder; AD-G01–08 ise bu dokümanın diyagram kimlikleridir. Davet süresi, rol sınırları, aktif görevlerin yeniden atanması ve ayar değişiklikleri kesinleştirilmemiştir. Mermaid kaynakları render edilerek doğrulanmamıştır.

## Sonraki aşama

08-state-machine-diagrams: görev, davet ve üyelik yaşam döngüleri.
