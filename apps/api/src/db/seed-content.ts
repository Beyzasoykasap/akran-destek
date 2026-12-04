import type { contentItems } from "./schema";

type ContentInsert = typeof contentItems.$inferInsert;

/**
 * Faz 0 için yer tutucu örnek içerik. Faz 2'de genişletilecek.
 * Tamamı kurgusaldır; gerçek bir rehberlik materyali değildir.
 */
export const seedContent: ContentInsert[] = [
  {
    kind: "story",
    ageGroup: "middle",
    title: "Yeni Çocuk",
    summary: "Sınıfa yeni gelen bir öğrencinin ilk haftası.",
    order: 1,
    body: {
      pages: [
        { text: "Deniz sınıfa yeni gelmişti. Kimseyi tanımıyordu ve teneffüslerde tek başına oturuyordu." },
        { text: "Üçüncü gün, birkaç öğrenci Deniz'in konuşma biçimiyle dalga geçmeye başladı." },
        { text: "Ece bunu gördü. Ne yapacağını bilemedi." },
      ],
      questions: [
        { id: "q1", text: "Ece'nin yerinde olsan ne yapardın?" },
        { id: "q2", text: "Deniz o an ne hissediyor olabilir?" },
      ],
    },
  },
  {
    kind: "scenario",
    ageGroup: "middle",
    title: "Teneffüste",
    summary: "Seyirci kalmak ile müdahale etmek arasındaki fark.",
    order: 1,
    body: {
      start: "s1",
      nodes: {
        s1: {
          text: "Koridorda bir arkadaşının çantası elinden alınıp ortada dolaştırılıyor. Herkes gülüyor.",
          choices: [
            { text: "Seyirci kal, karışma", next: "bystander" },
            { text: "Yanına git ve 'bırakın' de", next: "intervene" },
            { text: "Bir öğretmene haber ver", next: "report" },
          ],
        },
        bystander: {
          text: "Olay birkaç dakika sürdü. Arkadaşın çantasını alıp sessizce sınıfa gitti. Ertesi gün de aynı şey oldu.",
          outcome: "Sessiz kalmak zorbalığın devam etmesini kolaylaştırır.",
        },
        intervene: {
          text: "Senin konuşmanla birkaç kişi daha 'bırakın' dedi. Çanta geri verildi.",
          outcome: "Bir kişinin tepkisi diğerlerine cesaret verir.",
        },
        report: {
          text: "Öğretmen olaya müdahale etti ve PDR ile görüştü. Kimse senin haber verdiğini bilmedi.",
          outcome: "Yetişkine haber vermek ispiyonculuk değil, sorumluluktur.",
        },
      },
    },
  },
  {
    kind: "game",
    ageGroup: "middle",
    title: "Ne Hissediyor?",
    summary: "Durum kartlarını duygularla eşleştir.",
    order: 1,
    body: {
      pairs: [
        { situation: "Grup çalışmasına kimse almadı", feeling: "Dışlanmış" },
        { situation: "Herkesin içinde lakabıyla çağrıldı", feeling: "Utanmış" },
        { situation: "Bir arkadaşı yanına oturdu", feeling: "Rahatlamış" },
      ],
    },
  },
  {
    kind: "story",
    ageGroup: "high",
    title: "Grup Sohbeti",
    summary: "Sınıf grubunda paylaşılan bir ekran görüntüsü.",
    order: 1,
    body: {
      pages: [
        { text: "Gece yarısı sınıf grubuna, Selin'in özel bir mesajının ekran görüntüsü düştü." },
        { text: "Dakikalar içinde onlarca emoji ve yorum geldi. Selin sabaha kadar uyuyamadı." },
        { text: "Ertesi gün Kerem, grupta 'bunu silin' yazdı. Birkaç kişi onu da hedef aldı." },
      ],
      questions: [
        { id: "q1", text: "Kerem'in mesajı neyi değiştirdi?" },
        { id: "q2", text: "Sen grupta olsan ne yazardın ya da yazmazdın?" },
      ],
    },
  },
  {
    kind: "teacher_guide",
    ageGroup: null,
    title: "Sınıf Sözleşmesi Etkinliği",
    summary: "Dönem başı 40 dakikalık sınıf kuralları etkinliği.",
    order: 1,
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
    body: {
      week: 1,
      objectives: ["Zorbalığın üç özelliğini sayabilir", "Şaka ile zorbalığı ayırt edebilir"],
      activities: ["Tanım tartışması (10 dk)", "Örnek olay kartları (20 dk)", "Kapanış (10 dk)"],
    },
  },
  {
    kind: "parent_guide",
    ageGroup: null,
    title: "Çocuğum zorbalığa maruz kalıyor olabilir mi?",
    summary: "Evde fark edilebilecek belirtiler.",
    order: 1,
    body: {
      signs: [
        "Okula gitmek istememe, sabah karın ağrısı",
        "Eşyalarının kaybolması veya zarar görmesi",
        "Telefonunu aniden saklama, bildirimlerde gerginlik",
        "Uyku ve iştah değişiklikleri",
      ],
      whatToDo: [
        "Suçlamadan dinleyin, 'neden karşılık vermedin' demeyin",
        "Okulun PDR birimiyle iletişime geçin",
        "Çocuğun bilgisi olmadan diğer veliyle görüşmeyin",
      ],
    },
  },
];
