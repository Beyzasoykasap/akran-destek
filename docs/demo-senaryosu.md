# Akran Destek — Demo Senaryosu

Sunumda izlenecek sıra. Süre: ~10 dakika. Tüm şifreler `123456`. Tüm veriler kurgusaldır.

## Hazırlık (sunumdan önce)

```bash
pnpm db:reset          # temiz seed
pnpm dev               # API + web (localhost:3000)
pnpm dev:mobile        # Expo Go (telefon aynı Wi‑Fi'da, .env'de LAN IP)
```

Tarayıcıda iki sekme aç: PDR (`pdr@demo.okul`) ve öğretmen (`ogretmen@demo.okul`). Telefonda Expo Go'da uygulama açık, çıkış yapılmış hâlde.

Anlatım omurgası: **Önleme → Bildirim → Müdahale → Takip → Veli şeffaflığı → Sınıf iklimi.**

---

## 1. Önleme — Öğrenci (telefon, 3 dk)

Giriş: `ogrenci2@demo.okul` (7-B, ortaokul)

1. Ana sayfa: üç kategori, ilerleme çubukları, sabit turuncu **Yardım İste / Bildir** butonu. Söyle: "Buton her ekranda; öğrenci hiçbir menüde kaybolmadan yardım ister."
2. **Senaryolar → Yeni Gelen**: "Seyirci kal" seç → sonuç ve "Ne öğrendik?". "Başa dön ve farklı seç" → "Yanına git" seç. Söyle: "Dallanan senaryo; aynı olayda farklı seçimlerin sonucunu görüyor."
3. **Oyunlar → Duyguyu eşleştir**: bir yanlış eşleştirme yap → yumuşak geri bildirim ("Tam olmadı"), kırmızı çarpı yok. Tamamla.
4. (Zaman varsa) Hikâyeler → Koridordaki Ses: iki sayfa ilerle, kapat, ana sayfada "Devam et" kartı.

## 2. Bildirim — Öğrenci (telefon, 1 dk)

5. **Yardım İste / Bildir** → "Zorbalığa tanık oldum" → kısa metin → **Anonim kalayım** (varsayılan) → Gönder → onay ekranı.
   Söyle: "Anonim seçildiğinde kimlik veritabanına hiç yazılmıyor; sonradan da bulunamaz. Bu teknik bir garanti, bir vaat değil."

## 3. Müdahale — PDR (web, 3 dk)

Sekme: `pdr@demo.okul`

6. **Panel**: yeni bildirim sayısı arttı; son 30 gün grafiği, tür ve sınıf dağılımı, açık vaka risk dağılımı, bugünkü takipler.
7. **Bildirimler** → az önce gelen bildirim: "Anonim — kimlik kaydedilmedi", kanal "Mobil". Söyle: "PDR sadece sınıfı görüyor."
8. **Vaka aç** (risk: Orta) → vaka sayfası açılır; otomatik **14 gün sonra takip** hatırlatıcısı. Görüşme notu ekle. İlgili öğrenci ekle (ör. Can — mağdur).
9. **Vakalar** listesinde seed'den gelen "10-A siber zorbalık" vakası (risk: Yüksek) — mevcut bir vakanın notları ve takibi.

## 4. Veli şeffaflığı — Veli (telefon, 2 dk)

Telefonda çıkış → `veli4@demo.okul` (Mert'in velisi)

10. Ana sayfa: **Okulun izlediği süreç** kartı — "Süreç devam ediyor. Aşama: Görüşme ve plan", adımlar 1-2 tamamlanmış, 3 "Şu an".
    Söyle: "Veli yalnızca aşamayı görür; notlar, risk seviyesi ve diğer öğrenciler asla görünmez."
11. **Mesajlar**: PDR ile mevcut yazışma; bir mesaj gönder.
12. PDR sekmesinde **Veli mesajları** → mesaj düştü, okunmamış sayacı; cevap yaz → telefonda "Okundu" işareti.
13. **Rehberler** → "Evde nasıl konuşmalıyım?" (Ne yapmalı / Ne yapmamalı).

## 5. Sınıf iklimi — Öğretmen (web, 1-2 dk)

Sekme: `ogretmen@demo.okul`

14. **Nabız anketleri** → "Bu hafta sınıfımız nasıldı?" (7-B, 3 cevap): soru bazında ortalama ve 1-5 dağılımı. Söyle: "Cevaplar hash'li; öğretmen kimin ne dediğini göremez."
15. **Yeni anket** → şablon 4 soru, 10-A için aç.
16. Telefonda `ogrenci4@demo.okul` (10-A) → ana sayfada **Sınıf anketi** kartı → cevapla → öğretmen sayfasını yenile: 1 cevap.
17. **Rehberler** sekmesi: etkinlik rehberi + haftalık ders planı.

## 6. Kapanış — Yönetim (web, 30 sn)

`admin@demo.okul` → okul/personel kodları, sınıf kodları, kullanıcı listesi. Söyle: "Okul kendi sınıflarını ve davet kodlarını yönetir; MEB entegrasyonu gerektirmez."

---

## Olası sorular ve kısa cevaplar

- **Gerçek okul verisi var mı?** Hayır; tüm hesaplar ve içerikler kurgusal. KVKK uyumu pilot aşamasında ayrıca ele alınacak.
- **Anonimlik nasıl garanti ediliyor?** `reports.reporter_id` anonimde NULL yazılır; sunucu tarafında kimlik hiçbir yerde loglanmaz. Test ile doğrulanıyor.
- **Neden mobil + web?** Öğrenci/veli telefondan; PDR ve öğretmen bilgisayardan çalışır. Tek API, tek veri.
- **Ölçeklenebilir mi?** Okul bazlı çok kiracılı şema (`school_id`); yeni okul = yeni kayıt.
- **İçerikler kim tarafından?** Prototipte örnek; pilotta rehberlik uzmanlarıyla birlikte üretilecek.

## Yedek plan

- Telefon bağlanmazsa: aynı akışı tarayıcıda `localhost:3000` üzerinde göster (öğrenci ve veli ekranları web'de de var; pencereyi daraltınca mobil düzen).
- API düşerse: `pnpm dev` terminalini kontrol et; `localhost:4000/health`.
