import type { SceneId } from "@akran/shared";
import type { contentItems } from "./schema";

type ContentInsert = typeof contentItems.$inferInsert;

/**
 * Örnek içerik. Tamamı kurgusaldır; gerçek bir rehberlik materyali değildir.
 * Yapılar:
 *   story    { pages: [{ text, scene? }], questions: [{ id, text }] }  — scene: packages/shared/scenes.ts
 *   scenario { start, nodes: { [id]: { text, choices?: [{ text, next, kind? }], outcome?, lesson? } } }
 *            kind: araştırma etiketi (ChoiceKind: passive | support | seek_help); öğrenciye gönderilmez
 *   game     { intro, pairs: [{ situation, feeling }] }
 */

const story = (
  ageGroup: "middle" | "high",
  order: number,
  title: string,
  summary: string,
  pages: { text: string; scene?: SceneId }[],
  questions: { id: string; text: string }[],
): ContentInsert => ({
  kind: "story",
  ageGroup,
  title,
  summary,
  order,
  durationMin: Math.max(3, Math.round(pages.length * 1.2)),
  body: { pages, questions },
});

export const seedContent: ContentInsert[] = [
  // ---------------- ORTAOKUL — hikâyeler ----------------
  story(
    "middle",
    1,
    "Koridordaki Ses",
    "Teneffüste duyduğun bir ses seni düşündürür.",
    [
      { scene: "corridor", text: "Cansu sabah okula erken geldi. Sınıfın kapısında Mert'i gördü. Mert çantasına sarılmış, kimseye bakmadan duruyordu." },
      { scene: "corridor", text: "Teneffüste koridordan bir ses geldi: \"Yine mi sen? Çekil oradan.\" Birkaç kişi güldü. Cansu sesin geldiği yöne baktı." },
      { scene: "group", text: "Mert duvara yaslanmış, yere bakıyordu. Yanındakiler çantasını çekiştiriyordu. Kimse bir şey demiyordu." },
      { scene: "corridor", text: "Cansu bir an durdu. İçinden \"bana ne\" diyen bir ses vardı. Bir de \"bu doğru değil\" diyen." },
      { scene: "support", text: "Mert'in yanına yürüdü. \"Gel, sınıfa gidelim,\" dedi. Mert şaşırdı; sonra çantasını aldı ve birlikte yürüdüler." },
    ],
    [
      { id: "q1", text: "Mert o anda ne hissetmiş olabilir?" },
      { id: "q2", text: "Sen orada olsaydın ne yapardın?" },
    ],
  ),
  story(
    "middle",
    2,
    "Grup Sohbeti",
    "Bir mesaj herkesin telefonunda dolaşıyor.",
    [
      { scene: "phone", text: "Akşam sınıf grubuna bir fotoğraf düştü. Elif'in beden dersinde düştüğü an. Altına yüzlerce gülen yüz geldi." },
      { scene: "phone", text: "Elif telefonuna baktı, sonra kapattı. Ertesi sabah okula gitmek istemedi." },
      { scene: "classroom", text: "Can fotoğrafı gördü. O da gülmüştü ilk başta. Sonra Elif'in sabah sessizliğini fark etti." },
      { scene: "phone", text: "Gruba yazdı: \"Bunu silelim. Hoş değil.\" İki kişi daha aynı şeyi yazdı. Fotoğraf silindi." },
    ],
    [
      { id: "q1", text: "Can'ın mesajı neyi değiştirdi?" },
      { id: "q2", text: "Grupta ilk sen görseydin ne yazardın ya da yazmazdın?" },
    ],
  ),
  story(
    "middle",
    3,
    "Servis Durağı",
    "Sabah servisinde bir arkadaşın susuyor.",
    [
      { scene: "bus", text: "Serviste her sabah aynı koltuğa oturan Deniz, bu hafta hiç konuşmuyordu." },
      { scene: "bus", text: "Arka sırada oturan iki kişi her gün ona bir lakap takıyor, Deniz duymazdan geliyordu." },
      { scene: "bus", text: "Zeynep bir sabah Deniz'in yanına oturdu. Hiçbir şey sormadı, sadece kulaklığının bir tekini uzattı." },
      { scene: "support", text: "Deniz gülümsedi. O gün serviste ilk kez biriyle konuştu." },
    ],
    [
      { id: "q1", text: "Zeynep'in yaptığı neden önemliydi?" },
      { id: "q2", text: "Birinin yalnız kaldığını nasıl fark edersin?" },
    ],
  ),

  // ---------------- ORTAOKUL — senaryolar ----------------
  {
    kind: "scenario",
    ageGroup: "middle",
    title: "Yeni Gelen",
    summary: "Sınıfta herkes izliyor. Sen ne yaparsın?",
    order: 1,
    durationMin: 4,
    body: {
      start: "s1",
      nodes: {
        s1: {
          text: "Sınıfa yeni gelen öğrenciyle bir grup alay ediyor. Herkes izliyor ve kimse bir şey söylemiyor. Sen ne yaparsın?",
          choices: [
            { text: "Seyirci kal", next: "bystander", kind: "passive" },
            { text: "Yanına git ve \"bırakın\" de", next: "intervene", kind: "support" },
            { text: "Bir öğretmene haber ver", next: "report", kind: "seek_help" },
          ],
        },
        bystander: {
          text: "Olay birkaç dakika sürdü. Yeni gelen öğrenci sessizce yerine oturdu. Ertesi gün aynı şey tekrar oldu.",
          lesson: "Sessiz kalmak, zorbalık yapanlara \"sorun yok\" mesajı verir. Seyirci kalmak da bir seçimdir.",
        },
        intervene: {
          text: "Grup bir an durdu. Yeni gelen öğrenci sana bakıp hafifçe gülümsedi. Biri \"Haklısın\" dedi, diğerleri dağıldı.",
          lesson: "Tek bir kişinin sesi grubun havasını değiştirebilir. Güvende hissetmiyorsan bir yetişkine haber vermek de güçlü bir seçimdir.",
        },
        report: {
          text: "Öğretmen olaya sakin bir şekilde müdahale etti ve PDR ile görüştü. Kimse senin haber verdiğini öğrenmedi.",
          lesson: "Yetişkine haber vermek ispiyonculuk değil, sorumluluktur. Bazı durumlar tek başına çözülmez.",
        },
      },
    },
  },
  {
    kind: "scenario",
    ageGroup: "middle",
    title: "Doğum Günü Listesi",
    summary: "Bir davetiye listesinden biri eksik.",
    order: 2,
    durationMin: 4,
    body: {
      start: "s1",
      nodes: {
        s1: {
          text: "Arkadaşın doğum günü için sınıftan herkesi çağırıyor, bir kişi hariç. \"Onu istemiyoruz\" diyor. Sen ne yaparsın?",
          choices: [
            { text: "Bir şey demem, bana ne", next: "a", kind: "passive" },
            { text: "\"Neden?\" diye sorarım", next: "b", kind: "support" },
            { text: "Dışlanan kişiye kendim sahip çıkarım", next: "c", kind: "support" },
          ],
        },
        a: { text: "Parti güzel geçti. Dışlanan arkadaşın pazartesi kimseyle konuşmadı.", lesson: "Dışlama da zorbalıktır; vurmak kadar incitir." },
        b: { text: "Arkadaşın duraksadı. \"Bilmem, öyle işte\" dedi. Sonra listeye ekledi.", lesson: "Bazen tek bir soru, düşünmeden verilen kararı değiştirir." },
        c: { text: "O gün dışlanan arkadaşınla vakit geçirdin. Partiye gitmedin ama iyi hissettin.", lesson: "Yanında durmak, konuşmaktan daha güçlü olabilir." },
      },
    },
  },

  // ---------------- ORTAOKUL — oyunlar ----------------
  {
    kind: "game",
    ageGroup: "middle",
    title: "Duyguyu eşleştir",
    summary: "Durumları duygularla eşleştir.",
    order: 1,
    durationMin: 3,
    body: {
      intro: "Önce bir durum, sonra ona uyan duyguyu seç.",
      pairs: [
        { situation: "Grup çalışmasına kimse almadı", feeling: "Dışlanmış" },
        { situation: "Herkesin önünde dalga geçildi", feeling: "Utanmış" },
        { situation: "Arkadaşı onu savundu", feeling: "Rahatlamış" },
      ],
    },
  },
  {
    kind: "game",
    ageGroup: "middle",
    title: "Şaka mı, zorbalık mı?",
    summary: "Durumları doğru kutuya koy.",
    order: 2,
    durationMin: 3,
    body: {
      intro: "Her durumu \"Şaka\" ya da \"Zorbalık\" ile eşleştir. İpucu: Tekrar ediyor mu, karşı taraf gülüyor mu?",
      pairs: [
        { situation: "Her gün aynı kişiye aynı lakap", feeling: "Zorbalık" },
        { situation: "Birlikte gülünen tek seferlik espri", feeling: "Şaka" },
        { situation: "Fotoğrafını izinsiz gruba atmak", feeling: "Zorbalık" },
      ],
    },
  },

  // ---------------- LİSE — hikâyeler ----------------
  story(
    "high",
    1,
    "Grup Sohbeti",
    "Gece yarısı düşen bir ekran görüntüsü.",
    [
      { scene: "phone", text: "Gece yarısı sınıf grubuna Selin'in özel bir mesajının ekran görüntüsü düştü. Kim attığı belli değildi." },
      { scene: "phone", text: "Dakikalar içinde onlarca emoji ve yorum geldi. Selin telefonuna baktı, sonra sabaha kadar uyuyamadı." },
      { scene: "classroom", text: "Ertesi gün Kerem gruba yazdı: \"Bunu silin. Komik değil.\" Birkaç kişi bu kez onu hedef aldı." },
      { scene: "phone", text: "Ama iki kişi daha Kerem'e katıldı. Yorumlar durdu. Ekran görüntüsü silindi." },
      { scene: "support", text: "Selin o gün okula geldi. Kerem'e bir şey demedi; sadece yanına oturdu." },
    ],
    [
      { id: "q1", text: "Kerem'in mesajı grubu nasıl değiştirdi?" },
      { id: "q2", text: "Sen grupta olsan ne yazardın ya da yazmazdın?" },
    ],
  ),
  story(
    "high",
    2,
    "Sessiz Koridor",
    "Herkes biliyor, kimse konuşmuyor.",
    [
      { scene: "corridor", text: "Okulda herkes Ege'nin durumunu biliyordu. Dolabına yazılan yazıları, sosyal medyada açılan sahte hesabı." },
      { scene: "library", text: "Ege her gün geliyordu. Kimseyle konuşmuyor, teneffüsleri kütüphanede geçiriyordu." },
      { scene: "library", text: "Derya bir gün kütüphanede Ege'nin karşısına oturdu. \"PDR'a gittin mi?\" diye sordu. Ege başını salladı: hayır." },
      { scene: "support", text: "\"İstersen birlikte gideriz,\" dedi Derya. Ertesi gün gittiler." },
    ],
    [
      { id: "q1", text: "Ege neden tek başına yardım istemiyor olabilir?" },
      { id: "q2", text: "Derya'nın teklifini bu kadar etkili yapan neydi?" },
    ],
  ),

  // ---------------- LİSE — senaryolar ----------------
  {
    kind: "scenario",
    ageGroup: "high",
    title: "Sahte Hesap",
    summary: "Bir arkadaşın adına açılmış hesap.",
    order: 1,
    durationMin: 4,
    body: {
      start: "s1",
      nodes: {
        s1: {
          text: "Bir arkadaşın adına sahte bir hesap açılmış, utandırıcı paylaşımlar yapılıyor. Arkadaşın kimseye söylememeni istiyor. Ne yaparsın?",
          choices: [
            { text: "Sözünü tutar, kimseye söylemem", next: "a", kind: "passive" },
            { text: "Arkadaşımı PDR'a gitmeye ikna etmeye çalışırım", next: "b", kind: "seek_help" },
            { text: "Hesabı platforma şikâyet eder, arkadaşıma söylerim", next: "c", kind: "support" },
          ],
        },
        a: { text: "Paylaşımlar devam etti. Arkadaşın birkaç hafta sonra okula gelmemeye başladı.", lesson: "Sır tutmak her zaman sadakat değildir. Zarar devam ediyorsa yardım istemek arkadaşlıktır." },
        b: { text: "İlk başta kızdı. Sonra \"benimle gelir misin?\" dedi. Birlikte gittiniz; hesap iki gün içinde kapatıldı.", lesson: "\"Yalnız değilsin\" demek, \"git yardım al\" demekten daha etkilidir." },
        c: { text: "Hesap şikâyet edildi ve kaldırıldı. Arkadaşın önce şaşırdı, sonra teşekkür etti.", lesson: "Somut bir adım atmak, konuşmaktan bazen daha güçlüdür. Ama arkadaşını sürece dahil et." },
      },
    },
  },

  // ---------------- LİSE — oyunlar ----------------
  {
    kind: "game",
    ageGroup: "high",
    title: "Duyguyu eşleştir",
    summary: "Durumları duygularla eşleştir.",
    order: 1,
    durationMin: 3,
    body: {
      intro: "Önce bir durum, sonra ona uyan duyguyu seç.",
      pairs: [
        { situation: "Özel mesajı gruba sızdırıldı", feeling: "İhanete uğramış" },
        { situation: "Sosyal medyada hesabı taklit edildi", feeling: "Çaresiz" },
        { situation: "Biri açıkça yanında durdu", feeling: "Güvende" },
      ],
    },
  },

  // ---------------- Öğretmen / veli (yaş grubu yok) ----------------
  {
    kind: "teacher_guide",
    ageGroup: null,
    title: "Sınıf Sözleşmesi Etkinliği",
    summary: "Dönem başı 40 dakikalık sınıf kuralları etkinliği.",
    order: 1,
    durationMin: 40,
    body: {
      duration: "40 dk",
      materials: ["Büyük kağıt", "Kalem"],
      steps: [
        "Öğrencilere 'sınıfta kendimi güvende hissetmem için' cümlesini tamamlatın.",
        "Cevapları gruplayın ve 5-6 ortak kural çıkarın.",
        "Kuralları herkesin imzaladığı bir sözleşmeye dönüştürün.",
      ],
    },
  },
  {
    kind: "lesson_plan",
    ageGroup: null,
    title: "1. Hafta: Zorbalık nedir?",
    summary: "Tanım, türler ve şaka ile zorbalık arasındaki fark.",
    order: 1,
    durationMin: 40,
    body: {
      week: 1,
      objectives: ["Zorbalığın üç özelliğini sayabilir", "Şaka ile zorbalığı ayırt edebilir"],
      activities: ["Tanım tartışması (10 dk)", "Örnek olay kartları (20 dk)", "Kapanış (10 dk)"],
    },
  },
  // ---------------- Veli rehberleri ----------------
  // body: { intro?, sections: [{ title, kind: "bullets" | "do" | "dont", items }] }
  {
    kind: "parent_guide",
    ageGroup: null,
    title: "Çocuğum zorbalığa maruz kalıyor olabilir mi?",
    summary: "Evde fark edilebilecek belirtiler ve ilk adımlar.",
    order: 1,
    durationMin: 4,
    body: {
      sections: [
        { title: "Belirtiler", kind: "bullets", items: ["Okula gitmek istememe", "Eşyalarının sık kaybolması", "Uyku ve iştah değişikliği", "Arkadaşlarından söz etmemeye başlama"] },
        { title: "Ne yapmalı", kind: "do", items: ["Sakin kalın ve dinleyin", "Yaşadıklarına inanın", "Okulun PDR uzmanıyla görüşün"] },
        { title: "Ne yapmamalı", kind: "dont", items: ["Suçlayıcı sorular sormayın", "Karşı veliyle yalnız görüşmeyin", "\"Sen de karşılık ver\" demeyin"] },
      ],
    },
  },
  {
    kind: "parent_guide",
    ageGroup: null,
    title: "Evde nasıl konuşmalıyım?",
    summary: "Çocuğunuzun anlatmasını kolaylaştıran yaklaşımlar.",
    order: 2,
    durationMin: 3,
    body: {
      intro: "Amaç sorgulamak değil, güvenli bir alan açmak.",
      sections: [
        { title: "İşe yarayan sorular", kind: "bullets", items: ["\"Bugün okulda seni ne yordu?\"", "\"Teneffüslerde kiminle vakit geçiriyorsun?\"", "\"Anlatmak istediğin bir şey olursa buradayım.\""] },
        { title: "Ne yapmalı", kind: "do", items: ["Göz teması kurmadan, yan yana konuşun (araba, yürüyüş)", "Sessizliğe izin verin", "Duygusunu adlandırın: \"Bu seni üzmüş olmalı\""] },
        { title: "Ne yapmamalı", kind: "dont", items: ["Hemen çözüm önermeyin", "Başka çocuklarla kıyaslamayın", "Telefonunu gizlice kontrol etmeyin"] },
      ],
    },
  },
  {
    kind: "parent_guide",
    ageGroup: null,
    title: "Okulla nasıl iletişim kurmalıyım?",
    summary: "Kiminle, ne zaman ve nasıl görüşmeli.",
    order: 3,
    durationMin: 3,
    body: {
      sections: [
        { title: "Adımlar", kind: "bullets", items: ["İlk görüşme PDR uzmanıyla", "Somut örnekler ve tarihler not edin", "Görüşme sonunda bir sonraki adımı ve tarihi netleştirin"] },
        { title: "Ne yapmalı", kind: "do", items: ["Uygulamadaki mesaj kanalını kullanın", "Çocuğunuza okulla görüştüğünüzü söyleyin"] },
        { title: "Ne yapmamalı", kind: "dont", items: ["Sınıf grubunda konuyu açmayın", "Diğer öğrencileri hedef göstermeyin"] },
      ],
    },
  },
  {
    kind: "parent_guide",
    ageGroup: null,
    title: "Çocuğum zorbalık yapıyor olabilir mi?",
    summary: "Zor ama önemli bir ihtimal; nasıl yaklaşmalı.",
    order: 4,
    durationMin: 4,
    body: {
      intro: "Zorbalık yapan çocuklar da desteğe ihtiyaç duyar. Cezadan çok anlamak işe yarar.",
      sections: [
        { title: "Belirtiler", kind: "bullets", items: ["Okuldan gelen şikâyetler", "Başkalarını küçümseyen konuşma", "Açıklayamadığı yeni eşyalar", "Sorumluluk almada zorlanma"] },
        { title: "Ne yapmalı", kind: "do", items: ["Davranışı net ve sakin biçimde adlandırın", "Karşı tarafın ne hissettiğini konuşun", "Okulla iş birliği yapın"] },
        { title: "Ne yapmamalı", kind: "dont", items: ["\"Benim çocuğum yapmaz\" diye kapatmayın", "Fiziksel ceza vermeyin", "Çocuğu etiketlemeyin"] },
      ],
    },
  },
];
