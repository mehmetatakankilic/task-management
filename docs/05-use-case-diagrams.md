# 05 — Use Case Diagrams

**Sürüm:** 0.1 — Taslak

Referans: [Aktörler](02-actor-definitions.md), [FR](03-functional-requirements.md), [NFR](04-non-functional-requirements.md).

Her UC kimliği karşılık gelen FR numarasını kullanır. Diyagram grupları UC-G01–07 olarak adlandırılır. Bağlantılar potansiyel etkileşimi gösterir, izin vermez. Koşullu aktörler yeni sistem rolleri değil, bağlama bağlı sorumluluklardır. FR-026 ve FR-044 sistem içi çapraz kesen kurallardır; bağımsız kullanıcı hedefi değildir.

## Diyagramlar ve izlenebilirlik
### UC-G01 — authentication
[PlantUML kaynağı](05-use-case-diagrams/01-authentication.puml)
| FR | UC | İşlem | Aktör |
|---|---|---|---|
| FR-001 | UC-001 | Kayıt | ACT-01, ACT-03 |
| FR-002 | UC-002 | E-posta doğrulama | ACT-02, ACT-13 |
| FR-003 | UC-003 | Giriş | ACT-01, ACT-03 |
| FR-004 | UC-004 | Çıkış | ACT-02 |
| FR-005 | UC-005 | Şifre sıfırlama | ACT-01, ACT-13 |
| FR-006 | UC-006 | Profil yönetimi | ACT-02 |

### UC-G02 — workspace
[PlantUML kaynağı](05-use-case-diagrams/02-workspace.puml)
| FR | UC | İşlem | Aktör |
|---|---|---|---|
| FR-007 | UC-007 | Workspace oluşturma | ACT-02 |
| FR-008 | UC-008 | Workspace listeleme ve geçiş | ACT-02 |
| FR-009 | UC-009 | Workspace ayarları | ACT-05, ACT-06 |
| FR-010 | UC-010 | Workspace üyelerini yönetme | ACT-05, ACT-06 |
| FR-011 | UC-011 | Sahiplik devri | ACT-05 |
| FR-012 | UC-012 | Workspace üyeliğini sonlandırma | ACT-05, ACT-06, ACT-07 |

### UC-G03 — invitation
[PlantUML kaynağı](05-use-case-diagrams/03-invitation.puml)
| FR | UC | İşlem | Aktör |
|---|---|---|---|
| FR-013 | UC-013 | Workspace daveti | ACT-05, ACT-06, ACT-13 |
| FR-014 | UC-014 | Proje daveti | ACT-08, ACT-09, ACT-10, ACT-05, ACT-06, ACT-13 |
| FR-015 | UC-015 | Davet kabulü | ACT-03 |
| FR-016 | UC-016 | Davet iptali ve yeniden gönderme | Yetkili davet yöneticisi |
| FR-017 | UC-017 | Davet geçerlilik kontrolü | ACT-03 |
| FR-018 | UC-018 | Davet takibi | Yetkili davet yöneticisi |

### UC-G04 — project
[PlantUML kaynağı](05-use-case-diagrams/04-project.puml)
| FR | UC | İşlem | Aktör |
|---|---|---|---|
| FR-019 | UC-019 | Proje oluşturma | ACT-05, ACT-06 |
| FR-020 | UC-020 | Proje listeleme ve görüntüleme | ACT-02 |
| FR-021 | UC-021 | Mevcut üyeyi projeye ekleme | Yetkili proje veya Workspace yöneticisi |
| FR-022 | UC-022 | Proje rolü değiştirme | ACT-08, ACT-05, ACT-06 |
| FR-023 | UC-023 | Proje üyeliğini sonlandırma | Yetkili yönetici veya ilgili üye |
| FR-024 | UC-024 | Proje yapılandırması | ACT-08 |
| FR-025 | UC-025 | Proje izinlerini yapılandırma | ACT-08 |
| FR-026 | Ortak kural | Kapsam ve izin doğrulama | Tüm aktörler |

### UC-G05 — task
[PlantUML kaynağı](05-use-case-diagrams/05-task.puml)
| FR | UC | İşlem | Aktör |
|---|---|---|---|
| FR-027 | UC-027 | Görev oluşturma | ACT-08, ACT-09, ACT-10; izinli ACT-11 |
| FR-028 | UC-028 | Görev atama | Yetkili proje üyesi |
| FR-029 | UC-029 | Görev panosu | Yetkili proje üyeleri |
| FR-030 | UC-030 | Görev üstlenme | ACT-11 ve izinli diğer üyeler |
| FR-031 | UC-031 | Atanmış göreve başlama | Görev sorumlusu |
| FR-032 | UC-032 | Görev bilgilerini güncelleme | Yetkili yönetici veya görev sorumlusu |
| FR-033 | UC-033 | İlerleme notu ekleme | Görev sorumlusu |
| FR-034 | UC-034 | Teknik bilgileri ekleme | Görev sorumlusu |
| FR-035 | UC-035 | Görevi bırakma | Görev sorumlusu veya yetkili yönetici |
| FR-036 | UC-036 | Görevlerim | ACT-02 |

### UC-G06 — review
[PlantUML kaynağı](05-use-case-diagrams/06-review.puml)
| FR | UC | İşlem | Aktör |
|---|---|---|---|
| FR-037 | UC-037 | Görev teslimi | Görev sorumlusu |
| FR-038 | UC-038 | İnceleme kuyruğu | Yetkili inceleyici |
| FR-039 | UC-039 | Görev onaylama | Yetkili inceleyici |
| FR-040 | UC-040 | Revizyon isteme | Yetkili inceleyici |
| FR-041 | UC-041 | Yeniden teslim | Görev sorumlusu |
| FR-042 | UC-042 | Teslim geçmişi | Yetkili proje üyesi |

### UC-G07 — platform-audit
[PlantUML kaynağı](05-use-case-diagrams/07-platform-audit.puml)
| FR | UC | İşlem | Aktör |
|---|---|---|---|
| FR-043 | UC-043 | Platform operasyonel yönetimi | ACT-04 |
| FR-044 | Ortak kural | İşlem geçmişi kaydetme | Sistem |
| FR-045 | UC-045 | İşlem geçmişi görüntüleme | Yetkili yönetici veya proje üyesi |

## Açık kararlar
AD-01–AD-09 önceki FR dokümanındaki gibi açık kalır. Teknik lider daveti, yönetici görev üstlenmesi, üyelik sonlandırma ve ayar değişiklikleri kesin izin matrisiyle netleştirilecektir. Davet kabulü geçerlilik kontrolünü içerir; kayıt ve giriş ayrı hedeflerdir. Onay zorunlu olmayan teslim doğrudan DONE olabilir. Revizyon ve onay birbirinin zorunlu alt adımı değildir.
## Kullanım
PlantUML destekleyen yerel editörde .puml dosyalarını açın. GitHub kaynak metni saklar; görsel önizleme için SVG/PNG çıktısı ayrıca eklenebilir. Bu sürüm kaynak kodudur; render doğrulaması yapılmamıştır. Sonraki aşama: Use Case Specifications.
