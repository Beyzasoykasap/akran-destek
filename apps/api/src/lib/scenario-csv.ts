import { LABELS, type ChoiceKind } from "@akran/shared";
import { parseCsv } from "./csv";

export const SCENARIO_HEADER = ["kademe", "baslik", "ozet", "durum", "secenek", "etiket", "sonuc", "ders"];

export type ParsedScenario = {
  ageGroup: "middle" | "high";
  title: string;
  summary: string;
  body: { start: string; nodes: Record<string, { text: string; choices?: { text: string; next: string; kind: ChoiceKind }[]; lesson?: string }> };
};

const LIMITS = { baslik: 160, ozet: 200, durum: 1000, secenek: 120, sonuc: 600, ders: 400 } as const;

const fold = (s: string) =>
  s.toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/\s+/g, " ").trim();

const KIND_ALIASES = new Map<string, ChoiceKind>();
for (const [k, label] of Object.entries(LABELS.choiceKind)) KIND_ALIASES.set(fold(label), k as ChoiceKind);
for (const [a, k] of [["passive", "passive"], ["pasif", "passive"], ["support", "support"], ["destek", "support"], ["seek_help", "seek_help"], ["yardim", "seek_help"]] as const) KIND_ALIASES.set(a, k);

const AGE_ALIASES = new Map<string, "middle" | "high">([["ortaokul", "middle"], ["lise", "high"], ["middle", "middle"], ["high", "high"]]);

/** Senaryo CSV'sini ayrıştırır ve doğrular. Tüm hatalar satır numarasıyla döner; hata varsa hiçbir şey kaydedilmez. */
export function parseScenarioCsv(text: string): { scenarios: ParsedScenario[]; errors: string[] } {
  const errors: string[] = [];
  const table = parseCsv(text);
  if (table.length === 0 || table[0].map((h) => h.trim()).join(";") !== SCENARIO_HEADER.join(";")) {
    return { scenarios: [], errors: [`Başlık satırı uyuşmuyor. Beklenen: ${SCENARIO_HEADER.join(";")}. Şablonu indirip kullanın.`] };
  }

  type Row = { line: number; kademe: string; baslik: string; ozet: string; durum: string; secenek: string; etiket: string; sonuc: string; ders: string };
  const groups = new Map<string, Row[]>();
  for (let i = 1; i < table.length; i++) {
    const [kademe, baslik, ozet, durum, secenek, etiket, sonuc, ders] = table[i].map((c) => c.trim());
    const row: Row = { line: i + 1, kademe: kademe ?? "", baslik: baslik ?? "", ozet: ozet ?? "", durum: durum ?? "", secenek: secenek ?? "", etiket: etiket ?? "", sonuc: sonuc ?? "", ders: ders ?? "" };
    if (!row.baslik) {
      errors.push(`Satır ${row.line}: başlık boş`);
      continue;
    }
    const key = `${fold(row.kademe)}|${fold(row.baslik)}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  const scenarios: ParsedScenario[] = [];
  for (const rows of groups.values()) {
    const first = rows[0];
    const where = `"${first.baslik}"`;
    const err = (line: number, m: string) => errors.push(`Satır ${line} (${where}): ${m}`);
    const ageGroup = AGE_ALIASES.get(fold(first.kademe));
    if (!ageGroup) err(first.line, `kademe "ortaokul" veya "lise" olmalı`);
    if (first.baslik.length > LIMITS.baslik) err(first.line, `başlık en fazla ${LIMITS.baslik} karakter`);
    if (!first.durum) err(first.line, "ilk satırda durum metni yok");
    if (first.durum.length > LIMITS.durum) err(first.line, `durum en fazla ${LIMITS.durum} karakter`);
    if (first.ozet.length > LIMITS.ozet) err(first.line, `özet en fazla ${LIMITS.ozet} karakter`);
    if (rows.length < 2 || rows.length > 5) err(first.line, `seçenek sayısı 2 ile 5 arasında olmalı (şu an ${rows.length})`);

    const nodes: ParsedScenario["body"]["nodes"] = {};
    const choices: { text: string; next: string; kind: ChoiceKind }[] = [];
    const seen = new Set<string>();
    rows.forEach((r, idx) => {
      if (idx > 0) {
        if (r.durum && r.durum !== first.durum) err(r.line, "durum metni aynı senaryonun satırlarında farklı (yalnızca ilk satıra yazın)");
        if (r.ozet && r.ozet !== first.ozet) err(r.line, "özet aynı senaryonun satırlarında farklı (yalnızca ilk satıra yazın)");
      }
      const kind = KIND_ALIASES.get(fold(r.etiket));
      if (!r.secenek) err(r.line, "seçenek metni boş");
      if (r.secenek.length > LIMITS.secenek) err(r.line, `seçenek en fazla ${LIMITS.secenek} karakter`);
      if (seen.has(fold(r.secenek))) err(r.line, "aynı seçenek metni iki kez yazılmış");
      seen.add(fold(r.secenek));
      if (!kind) err(r.line, `etiket "pasif", "destek" veya "yardim" olmalı (şu an "${r.etiket}")`);
      if (!r.sonuc) err(r.line, "sonuç metni boş");
      if (r.sonuc.length > LIMITS.sonuc) err(r.line, `sonuç en fazla ${LIMITS.sonuc} karakter`);
      if (r.ders.length > LIMITS.ders) err(r.line, `ders en fazla ${LIMITS.ders} karakter`);
      const id = `o${idx + 1}`;
      choices.push({ text: r.secenek, next: id, kind: kind ?? "passive" });
      nodes[id] = { text: r.sonuc, ...(r.ders ? { lesson: r.ders } : {}) };
    });
    nodes.s1 = { text: first.durum, choices };
    if (ageGroup) scenarios.push({ ageGroup, title: first.baslik, summary: first.ozet, body: { start: "s1", nodes } });
  }
  if (scenarios.length === 0 && errors.length === 0) errors.push("Dosyada senaryo satırı yok");
  return { scenarios, errors };
}

/** Şablon: örnek tek senaryo; hocanın silip kendi senaryosunu yazacağı biçim. */
export const SCENARIO_TEMPLATE_ROWS: string[][] = [
  ["ortaokul", "Örnek Senaryo", "Kısa özet (isteğe bağlı)", "Durumu burada anlatın. Öğrenci ne yapacağını seçer.", "Birinci seçenek", "pasif", "Bu seçenekten sonra ne olduğunu yazın.", "Bu seçenekten çıkarılacak ders (isteğe bağlı)."],
  ["ortaokul", "Örnek Senaryo", "", "", "İkinci seçenek", "destek", "İkinci seçeneğin sonucu.", ""],
  ["ortaokul", "Örnek Senaryo", "", "", "Üçüncü seçenek", "yardim", "Üçüncü seçeneğin sonucu.", ""],
];
