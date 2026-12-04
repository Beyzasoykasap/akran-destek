/**
 * Hikâye illüstrasyonları — düz, soyut, yüzsüz figürler. Palet: theme.ts.
 * Web (<svg>) ve mobil (react-native-svg) aynı veriyi çizer. viewBox 390×176.
 */
export type Shape =
  | { t: "rect"; x: number; y: number; w: number; h: number; r?: number; fill: string; o?: number }
  | { t: "circle"; cx: number; cy: number; r: number; fill: string; o?: number }
  | { t: "path"; d: string; fill?: string; stroke?: string; sw?: number; o?: number };

export const SCENE_IDS = ["corridor", "classroom", "phone", "bus", "group", "support", "library", "yard"] as const;
export type SceneId = (typeof SCENE_IDS)[number];

const P = "#1F6F78"; // ana
const PD = "#175960";
const PS = "#E4F1F2";
const PT = "#14515A";
const A = "#F2A65A"; // vurgu
const AS = "#FDF0E1";
const INK = "#1B2B2F";
const LINE = "#D9E1E0";
const SURF = "#FFFFFF";

/** Soyut figür: baş + gövde. tone: ana/vurgu/nötr */
function figure(x: number, y: number, h: number, tone: "p" | "a" | "n" | "s", o = 1): Shape[] {
  const fill = tone === "p" ? P : tone === "a" ? A : tone === "s" ? PD : "#7C9296";
  const head = h * 0.22;
  return [
    { t: "circle", cx: x, cy: y - h + head, r: head, fill, o },
    { t: "rect", x: x - h * 0.2, y: y - h + head * 2.2, w: h * 0.4, h: h - head * 2.2, r: h * 0.12, fill, o },
  ];
}

export const SCENES: Record<SceneId, Shape[]> = {
  // Koridor: duvar, dolaplar, bir figür yalnız duvara yaslı, iki figür uzakta
  corridor: [
    { t: "rect", x: 0, y: 0, w: 390, h: 176, fill: PS },
    { t: "rect", x: 0, y: 120, w: 390, h: 56, fill: LINE },
    ...[20, 60, 100, 140, 180].map<Shape>((x) => ({ t: "rect", x, y: 28, w: 32, h: 80, r: 4, fill: SURF })),
    ...[20, 60, 100, 140, 180].map<Shape>((x) => ({ t: "rect", x: x + 12, y: 60, w: 8, h: 4, r: 2, fill: LINE })),
    ...figure(236, 140, 72, "p"),
    ...figure(330, 140, 64, "n", 0.7),
    ...figure(362, 140, 64, "n", 0.7),
  ],
  // Sınıf: tahta, sıralar, figürler
  classroom: [
    { t: "rect", x: 0, y: 0, w: 390, h: 176, fill: AS },
    { t: "rect", x: 110, y: 18, w: 170, h: 60, r: 6, fill: PD },
    { t: "rect", x: 124, y: 34, w: 80, h: 4, r: 2, fill: PS, o: 0.8 },
    { t: "rect", x: 124, y: 46, w: 110, h: 4, r: 2, fill: PS, o: 0.6 },
    ...[40, 140, 240, 340].flatMap<Shape>((x) => [{ t: "rect", x: x - 28, y: 118, w: 56, h: 10, r: 3, fill: SURF }, ...figure(x, 118, 50, x === 240 ? "a" : "p")]),
    { t: "rect", x: 0, y: 150, w: 390, h: 26, fill: LINE },
  ],
  // Telefon: ekranda mesaj baloncukları, bir figür ekranı tutar
  phone: [
    { t: "rect", x: 0, y: 0, w: 390, h: 176, fill: PS },
    { t: "rect", x: 150, y: 14, w: 90, h: 150, r: 14, fill: INK },
    { t: "rect", x: 156, y: 22, w: 78, h: 134, r: 10, fill: SURF },
    { t: "rect", x: 162, y: 34, w: 46, h: 14, r: 7, fill: LINE },
    { t: "rect", x: 176, y: 54, w: 52, h: 14, r: 7, fill: P },
    { t: "rect", x: 162, y: 74, w: 40, h: 14, r: 7, fill: LINE },
    { t: "rect", x: 170, y: 94, w: 58, h: 14, r: 7, fill: A },
    { t: "rect", x: 162, y: 114, w: 30, h: 14, r: 7, fill: LINE },
    ...figure(70, 160, 90, "p"),
    ...figure(330, 160, 90, "s", 0.6),
  ],
  // Servis/durak: araç gövdesi, pencereler, iki figür yan yana
  bus: [
    { t: "rect", x: 0, y: 0, w: 390, h: 176, fill: AS },
    { t: "rect", x: 30, y: 40, w: 330, h: 96, r: 16, fill: A },
    ...[50, 100, 150, 200, 250, 300].map<Shape>((x) => ({ t: "rect", x, y: 56, w: 40, h: 36, r: 6, fill: PS })),
    { t: "circle", cx: 90, cy: 140, r: 16, fill: INK },
    { t: "circle", cx: 300, cy: 140, r: 16, fill: INK },
    { t: "circle", cx: 90, cy: 140, r: 6, fill: LINE },
    { t: "circle", cx: 300, cy: 140, r: 6, fill: LINE },
    ...figure(120, 92, 44, "p"),
    ...figure(165, 92, 44, "s"),
  ],
  // Grup: bir figür dışarıda, grup bir arada
  group: [
    { t: "rect", x: 0, y: 0, w: 390, h: 176, fill: PS },
    { t: "circle", cx: 250, cy: 100, r: 70, fill: SURF },
    ...figure(220, 136, 60, "n"),
    ...figure(256, 136, 60, "n"),
    ...figure(292, 136, 60, "n"),
    ...figure(80, 150, 72, "p"),
    { t: "path", d: "M118 110 L160 110", stroke: LINE, sw: 3 },
  ],
  // Destek: iki figür yan yana, aralarında bağ
  support: [
    { t: "rect", x: 0, y: 0, w: 390, h: 176, fill: AS },
    { t: "circle", cx: 195, cy: 96, r: 76, fill: SURF },
    ...figure(170, 150, 80, "p"),
    ...figure(222, 150, 80, "a"),
    { t: "path", d: "M152 112 Q195 86 238 112", stroke: P, sw: 4 },
  ],
  // Kütüphane: raflar, masa, iki figür karşılıklı
  library: [
    { t: "rect", x: 0, y: 0, w: 390, h: 176, fill: PS },
    ...[0, 1, 2].flatMap<Shape>((row) =>
      [20, 60, 100, 140, 250, 290, 330].map<Shape>((x, i) => ({ t: "rect", x, y: 16 + row * 30, w: 28, h: 22, r: 3, fill: i % 3 === 0 ? P : i % 3 === 1 ? A : PD, o: 0.8 })),
    ),
    { t: "rect", x: 140, y: 120, w: 110, h: 10, r: 4, fill: INK },
    { t: "rect", x: 150, y: 130, w: 8, h: 30, fill: INK },
    { t: "rect", x: 232, y: 130, w: 8, h: 30, fill: INK },
    ...figure(120, 160, 60, "p"),
    ...figure(270, 160, 60, "s"),
  ],
  // Bahçe: ağaç, bank, figürler
  yard: [
    { t: "rect", x: 0, y: 0, w: 390, h: 176, fill: AS },
    { t: "rect", x: 0, y: 130, w: 390, h: 46, fill: PS },
    { t: "rect", x: 60, y: 90, w: 14, h: 50, r: 4, fill: PD },
    { t: "circle", cx: 67, cy: 70, r: 40, fill: P },
    { t: "rect", x: 220, y: 110, w: 120, h: 10, r: 3, fill: PD },
    { t: "rect", x: 228, y: 120, w: 6, h: 20, fill: PD },
    { t: "rect", x: 326, y: 120, w: 6, h: 20, fill: PD },
    ...figure(250, 110, 48, "p"),
    ...figure(300, 110, 48, "a"),
    ...figure(150, 140, 56, "n", 0.7),
  ],
};

export const SCENE_ALT: Record<SceneId, string> = {
  corridor: "Okul koridoru, duvara yaslanmış bir öğrenci",
  classroom: "Sınıf, tahta ve sıralardaki öğrenciler",
  phone: "Telefon ekranında mesaj baloncukları",
  bus: "Okul servisi ve yan yana oturan iki öğrenci",
  group: "Bir grup ve dışarıda kalan bir öğrenci",
  support: "Yan yana duran iki öğrenci",
  library: "Kütüphane, karşılıklı oturan iki öğrenci",
  yard: "Okul bahçesi, ağaç ve bank",
};

export { PT as SCENE_TEXT_COLOR };
