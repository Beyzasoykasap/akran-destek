/**
 * Tasarım token'ları — Claude Design "Akran Destek · Stil Rehberi" ile birebir.
 * Web (Tailwind) ve mobil (RN StyleSheet) bu dosyadan beslenir.
 */
export const colors = {
  primary: "#1F6F78", // Ana (güven): buton, aktif tab, ilerleme
  primaryDark: "#175960", // Basılı durum, yükleniyor
  primarySoft: "#E4F1F2", // Seçili kart, bilgi şeridi
  primaryText: "#14515A", // Yumuşak zemin üstünde metin
  accent: "#F2A65A", // Vurgu: yalnızca Yardım İste butonu
  accentSoft: "#FDF0E1", // Hata ve uyarı paneli
  ink: "#1B2B2F", // Başlık ve gövde
  ink2: "#44565B", // Açıklama, ikincil metin
  bg: "#F6F8F7", // Ekran arka planı
  surface: "#FFFFFF", // Kart, input
  line: "#D9E1E0", // Kart kenarı, ayraç
  fieldBorder: "#7C9296", // Input ve seçenek kenarı
  placeholder: "#5E7074",
} as const;

export const radius = {
  sm: 12, // input, ikon kutusu
  md: 16, // kart, buton
  lg: 24, // boş durum paneli
  pill: 999,
} as const;

export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20, // ekran kenar boşluğu
  6: 24, // bölüm arası
  8: 32, // alt güvenli alan
  12: 48,
} as const;

export const type = {
  display: { size: 28, line: 34, weight: 700 },
  title: { size: 20, line: 26, weight: 600 },
  bodyLg: { size: 18, line: 26, weight: 600 },
  body: { size: 16, line: 24, weight: 400 },
  bodyStrong: { size: 16, line: 24, weight: 600 },
} as const;

/** Dokunma alanı boyutları (px) */
export const hit = { button: 56, optionCard: 88, tab: 64, iconButton: 48, min: 44 } as const;

export const fontFamily = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
