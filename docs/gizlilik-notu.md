# Akran Destek — Kişisel Veri İşleme ve Gizlilik Notu (TASLAK)

> **Durum:** Teknik ekip tarafından hazırlanmış taslak. Pilot öncesinde KVKK uzmanı / hukuk danışmanı ve okul yönetimi tarafından incelenmeli; aydınlatma metni ve açık rıza formları bu notun üzerine kurulacaktır. Bu belge hukuki görüş değildir.

## 1. Amaç ve kapsam

Akran Destek, okullarda akran zorbalığını önleme ve müdahale süreçlerini desteklemek için öğrenci, veli, PDR uzmanı, öğretmen ve okul yöneticisi rolleriyle kullanılan bir web ve mobil uygulamadır. Bu not, uygulamanın hangi verileri, hangi amaçla, ne süreyle işlediğini ve hangi teknik tedbirleri uyguladığını özetler.

## 2. Veri sorumlusu ve işleyen

- **Veri sorumlusu (öneri):** Uygulamayı kullanan okul / bağlı olduğu kurum. Her okul kendi verisinden sorumludur; sistem okul bazlı ayrılmıştır (`school_id`), bir okulun verisi başka bir okul tarafından görülemez.
- **Veri işleyen:** Uygulamayı barındıran ve işleten taraf (pilot aşamasında proje ekibi). Barındırma yeri ve sözleşme pilot öncesinde belirlenmelidir.

## 3. İşlenen veri kategorileri

| Kategori | Veri | Kimden | Zorunlu mu |
|---|---|---|---|
| Kimlik / iletişim | ad, e-posta, rol, okul, sınıf | tüm kullanıcılar | evet (hesap için) |
| Kimlik doğrulama | şifre (bcrypt hash), oturum token'ları | tüm kullanıcılar | evet |
| Bildirim içeriği | bildirim türü, serbest metin açıklama, sınıf, kanal, tarih | öğrenci | evet (bildirim için) |
| Bildirimde kimlik | bildiren öğrenci kimliği | öğrenci | **hayır** — yalnızca öğrenci isterse |
| Vaka kayıtları | başlık, risk seviyesi, durum, görüşme notları, ilgili öğrenciler ve rolleri, takip tarihleri | PDR uzmanı | evet (müdahale için) |
| Öğrenme ilerlemesi | tamamlanan içerik, sayfa, açık uçlu soru cevapları, senaryo seçimleri | öğrenci | hayır (içerik kullanımıyla oluşur) |
| Sınıf iklimi anketi | 1–5 ölçekli cevaplar | öğrenci | hayır |
| Mesajlaşma | veli ↔ PDR mesaj metinleri, okundu zamanı | veli, PDR | hayır |
| Veli bağı | veli–öğrenci eşleşmesi | veli | evet (veli hesabı için) |

**Özel nitelikli veri:** Bildirim ve görüşme notları serbest metin olduğundan sağlık, aile durumu gibi özel nitelikli veriler girilebilir. Bu alanlar için (a) kullanıcıya yazarken uyarı, (b) erişimin yalnızca PDR uzmanıyla sınırlı tutulması, (c) saklama süresinin kısa tutulması önerilir. Açık rıza gereksinimi hukuk danışmanı ile netleştirilmelidir.

## 4. Veri minimizasyonu ve gizlilik tasarımı (uygulanmış teknik tedbirler)

1. **Anonim bildirim:** Öğrenci "Anonim kalayım" seçtiğinde bildiren kimliği (`reporter_id`) veritabanına **hiç yazılmaz**; yalnızca okul ve sınıf bilgisi tutulur. Sonradan tespit teknik olarak mümkün değildir. Otomatik testle doğrulanmaktadır.
2. **Veli görünürlüğü:** Veli, çocuğuyla ilgili süreci yalnızca aşama düzeyinde görür (Bildirim → İnceleme → Görüşme ve plan → Takip). Vaka başlığı, görüşme notları, risk seviyesi ve diğer öğrencilere ilişkin hiçbir bilgi veliye iletilmez. Otomatik testle doğrulanmaktadır.
3. **Anket anonimliği:** Sınıf iklimi anketinde öğrenci kimliği tek yönlü hash (SHA-256, sunucu sırrı + anket + öğrenci) ile saklanır; öğretmen yalnızca sınıf toplamını (ortalama, dağılım) görür. Tek cevap hakkı aynı hash ile sağlanır.
4. **Rol bazlı erişim:** Her uç nokta rol kontrolünden geçer; öğrenci vaka verisine, öğretmen bildirimlere, veli notlara erişemez.
5. **Okul izolasyonu:** Tüm sorgular `school_id` ile sınırlıdır; farklı okulların verileri birbirinden ayrıdır.
6. **İstatistikler:** PDR paneli ve yönetim özetleri yalnızca sayım içerir; bireysel öğrenci verisi dönmez.
7. **Şifreler:** bcrypt ile hash'lenir; düz metin saklanmaz. Oturum: kısa ömürlü erişim token'ı (15 dk) + yenileme token'ı (7 gün).
8. **Loglama:** Sunucu, bildirim metinlerini ve kimlikleri uygulama loglarına yazmaz (hata loglarında istek gövdesi tutulmaz).

## 4b. Araştırma / yerel pilot modu (senaryo çalışması)

Okulda öğrencilerin senaryoları çözdüğü ve sonuçların grafik/CSV olarak incelendiği çalışma için ek tedbirler:

1. **Takma kodlu hesaplar:** Yönetici, sınıf için `7b-001` biçiminde kullanıcı adı ve rastgele şifreli hesaplar üretir. Ad, soyad ve gerçek e-posta tutulmaz. Hangi kodun hangi öğrenciye verildiği listesi uygulamada ve taşınabilir bellekte tutulmaz; yalnızca çalışmayı yürüten öğretmende, kâğıtta durur. Bu nedenle veri **takma adlı (pseudonymous)** kabul edilmelidir: liste elinde olan kişi kodu öğrenciye bağlayabilir.
2. **Gösterim:** Senaryo sonuç sayfası yalnızca sayım gösterir. Bir sınıfta 5'ten az öğrenci başlamışsa o sınıfın dağılımı gizlenir ve toplama katılmaz (toplamdan gizli sınıf çıkarılamaz).
3. **Seçenek etiketleri** (pasif kalma / doğrudan destek / yardım isteme) yalnızca sonuç analizi içindir; öğrenciye gönderilen içerikten çıkarılır.
4. **CSV:** Özet CSV yalnızca sayımları içerir ve küçük grupları gizler (PDR ve yönetici). **Ham CSV** öğrenci başına satır içerir (takma kod, seçimler); yalnızca okul yöneticisi indirebilir. Takma kodla oluşturulmamış hesaplar (ad-soyadla kayıtlı) ham CSV'de kimlik yerine kısa bir kodla yazılır.
5. **Bilgisayarda çalışma:** Uygulama okul bilgisayarında yerel çalıştırıldığında veri o bilgisayarın diskinde kalır. Taşınabilir bellek yalnızca uygulamayı taşımak içindir; veri klasörü bellekte bırakılmamalı, çalışma sonrası CSV alınıp veri silinmelidir.
6. Bu modda bildirim ve mesajlaşma (serbest metin) modülleri kullanılmaz.

Bu çalışma için araştırma izni (MEB) ve veli bilgilendirme/onayı ayrıca alınmalıdır.

## 5. Saklama süreleri (öneri)

| Veri | Öneri |
|---|---|
| Bildirimler ve vakalar | Vaka kapanışından itibaren en fazla 1 eğitim yılı; sonra anonimleştirilerek yalnızca istatistik amaçlı tutulur |
| Görüşme notları | Vaka ile birlikte; mezuniyet/nakil durumunda silinir |
| Mesajlaşma | 1 eğitim yılı |
| Öğrenme ilerlemesi ve açık uçlu cevaplar | Öğrenci okulda olduğu sürece; mezuniyette silinir |
| Anket cevapları | Hash'li ve anonim; toplu sonuç süresiz tutulabilir |
| Hesap bilgileri | Hesap silinene kadar |

Silme ve anonimleştirme işleri prototipte **uygulanmamıştır**; pilot öncesinde zamanlanmış görev olarak eklenmelidir.

## 6. İlgili kişi hakları ve süreçler

- Veli ve öğrenci (yaşına uygun biçimde) kendisiyle ilgili verilere erişim, düzeltme ve silme talep edebilir. Talep kanalı: okul yönetimi → sistem yöneticisi.
- Anonim bildirimler bir kişiye bağlanamadığından erişim/silme talebi kapsamı dışındadır; bu durum aydınlatma metninde açıkça belirtilmelidir.
- 18 yaş altı kullanıcılar için veli bilgilendirmesi ve gerekli hallerde veli rızası alınmalıdır; okul kayıt süreciyle birleştirilmesi önerilir.

## 7. Açık konular (pilot öncesi karar gerektirir)

- [ ] Barındırma: yurt içi sunucu / okul sunucusu / bulut; yedekleme ve şifreleme politikası
- [ ] Aydınlatma metni ve açık rıza formları (öğrenci için yaşa uygun dil, veli için ayrı metin)
- [ ] Özel nitelikli veri girişi için ek rıza veya kısıtlama
- [ ] Saklama/silme zamanlayıcıları ve anonimleştirme rutinleri
- [ ] Veri ihlali bildirim prosedürü (72 saat)
- [ ] Okul–işleyen arasında veri işleme sözleşmesi
- [ ] Mobil uygulamada cihaz üzerinde saklanan token'ların (SecureStore) cihaz kaybı senaryosu: uzaktan oturum kapatma özelliği eklenmeli

---
*Son güncelleme: 2026-12-09 — teknik taslak, hukuki inceleme bekliyor.*
