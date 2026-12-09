"use client";

import { useEffect, useState } from "react";
import { CHOICE_KINDS, LABELS, type ChoiceKind } from "@akran/shared";
import { Badge, Button, Card, ErrorText, tableCls } from "@/components/ui";
import { api, apiText } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type Counts = Record<string, number>;
type Option = { next: string; text: string; kind: ChoiceKind | null };
type Shown = { suppressed: false; completed: number; retried: number; first: Counts; tried: Counts; firstKinds: Counts };
type ClassRow = { classId: string; className: string; enrolled: number; started: number } & ({ suppressed: true } | Shown);
type Total = { started: number; completed: number; retried: number; first: Counts; tried: Counts; firstKinds: Counts };
type Scenario = { id: string; title: string; ageGroup: "middle" | "high"; options: Option[]; classes: ClassRow[]; total: Total | null };
type Result = { minGroupSize: number; scenarios: Scenario[] };

/** Sınıf renkleri: sabit sıra (sınıfın listedeki sırası); filtre değişse de renk değişmez. Kaynak: dataviz kategorik palet, ilk 6 slot. */
const CLASS_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17"];
/** Etiket renkleri: kategorik slot 1-3 */
const KIND_COLORS: Record<ChoiceKind, string> = { passive: "#257de0", support: "#f47230", seek_help: "#00b894" };

const pct = (v: number, n: number) => (n > 0 ? Math.round((100 * v) / n) : 0);
const sum = (c: Counts) => Object.values(c).reduce((a, b) => a + b, 0);

/** Tek yüzdelik yığılmış çubuk (etiket dağılımı). Yazı renkli dolgunun üstüne konmaz; değerler altta metin renginde. */
function KindBar({ kinds }: { kinds: Counts }) {
  const n = sum(kinds);
  if (n === 0) return <span className="text-ink-2">Etiketli seçim yok</span>;
  return (
    <div>
      <div className="flex h-3 gap-[2px]" role="img" aria-label={CHOICE_KINDS.map((k) => `${LABELS.choiceKind[k]} %${pct(kinds[k] ?? 0, n)}`).join(", ")}>
        {CHOICE_KINDS.filter((k) => (kinds[k] ?? 0) > 0).map((k) => (
          <div key={k} className="first:rounded-l-[4px] last:rounded-r-[4px]" style={{ width: `${pct(kinds[k], n)}%`, backgroundColor: KIND_COLORS[k] }} title={`${LABELS.choiceKind[k]}: ${kinds[k]} öğrenci (%${pct(kinds[k], n)})`} />
        ))}
      </div>
      <p className="mt-1 flex flex-wrap gap-x-3 text-[13px] text-ink-2">
        {CHOICE_KINDS.map((k) => (
          <span key={k} className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-[2px]" style={{ backgroundColor: KIND_COLORS[k] }} />
            {LABELS.choiceKind[k]} %{pct(kinds[k] ?? 0, n)}
          </span>
        ))}
      </p>
    </div>
  );
}

function ScenarioCard({ s, min }: { s: Scenario; min: number }) {
  const colorOf = (i: number) => CLASS_COLORS[i] ?? "#9aa5a8";
  const shown = s.classes.map((c, i) => ({ c, color: colorOf(i) })).filter((x): x is { c: ClassRow & Shown; color: string } => !x.c.suppressed);

  return (
    <Card>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <p className="text-title">{s.title}</p>
        <Badge>{LABELS.ageGroup[s.ageGroup]}</Badge>
      </div>
      <p className="text-[14px] text-ink-2">İlk seçimin sınıflara göre dağılımı (her sınıfta ilk seçim yapan öğrencilerin yüzdesi).</p>

      {shown.length === 0 ? (
        <p className="mt-4 text-body text-ink-2">Henüz hiçbir sınıfta en az {min} öğrenci başlamadı; dağılım gösterilmiyor.</p>
      ) : (
        <>
          {shown.length >= 2 && (
            <p className="mt-3 flex flex-wrap gap-x-4 text-[14px] text-ink-2">
              {shown.map(({ c, color }) => (
                <span key={c.classId} className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: color }} />
                  {c.className}
                </span>
              ))}
            </p>
          )}
          <div className="mt-4 space-y-5">
            {s.options.map((o) => (
              <div key={o.next}>
                <p className="mb-1.5 text-body font-medium">
                  {o.text}
                  {o.kind && <span className="ml-2 text-[13px] font-normal text-ink-2">({LABELS.choiceKind[o.kind]})</span>}
                </p>
                <ul className="space-y-1.5">
                  {shown.map(({ c, color }) => {
                    const n = sum(c.first);
                    const v = c.first[o.next] ?? 0;
                    return (
                      <li key={c.classId} className="flex items-center gap-2 text-[14px]" title={`${c.className}: ${v} öğrenci (%${pct(v, n)}, n=${n})`}>
                        <span className="w-14 shrink-0 text-ink-2">{c.className}</span>
                        <div className="h-2.5 flex-1 rounded-r-[4px] bg-line/60">
                          <div className="h-full rounded-r-[4px]" style={{ width: `${pct(v, n)}%`, backgroundColor: color }} />
                        </div>
                        <span className="w-24 shrink-0 text-right tabular-nums">
                          %{pct(v, n)} <span className="text-ink-2">({v}/{n})</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="mt-5 overflow-x-auto border-t border-line pt-4">
        <p className="mb-2 text-[14px] font-medium">Tablo görünümü</p>
        <table className={tableCls}>
          <thead>
            <tr>
              <th className="py-1">Sınıf</th>
              <th>Kayıtlı</th>
              <th>Başlayan</th>
              <th>Tamamlayan</th>
              <th>Başa dönüp farklı yol deneyen</th>
              <th>İlk seçim etiketleri</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {s.classes.map((c) => (
              <tr key={c.classId}>
                <td className="py-2 font-medium">{c.className}</td>
                <td>{c.enrolled}</td>
                <td>{c.started}</td>
                {c.suppressed ? (
                  <td colSpan={3} className="text-ink-2">
                    {min} öğrenciden az başladığı için dağılım gösterilmiyor
                  </td>
                ) : (
                  <>
                    <td>{c.completed}</td>
                    <td>
                      {c.retried} (%{pct(c.retried, c.started)})
                    </td>
                    <td className="min-w-48">
                      <KindBar kinds={c.firstKinds} />
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

async function downloadCsv(path: string, filename: string, onError: (m: string) => void) {
  try {
    const text = await apiText(path);
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    onError((e as Error).message);
  }
}

export function ScenarioResults() {
  const { user } = useAuth();
  const [data, setData] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<Result>("/stats/scenarios").then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return <p className="text-body text-ink-2">Yükleniyor…</p>;
  const min = data.minGroupSize;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-title">Senaryo sonuçları</h2>
          <p className="mt-1 text-body text-ink-2">Yalnızca sayımlar gösterilir. En az {min} öğrencinin başlamadığı sınıfın dağılımı gizlenir ve toplama katılmaz.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => downloadCsv("/stats/scenarios/export.csv", "senaryo-sonuclari.csv", setError)}>
            Özet CSV indir
          </Button>
          {user?.role === "admin" && (
            <Button type="button" variant="secondary" title="Öğrenci başına satır; yalnızca okul yöneticisi" onClick={() => downloadCsv("/stats/scenarios/raw.csv", "senaryo-ham-veri.csv", setError)}>
              Ham veri CSV
            </Button>
          )}
        </div>
      </div>

      <Card>
        <p className="font-medium">Senaryolar arası özet</p>
        <p className="mt-1 text-[14px] text-ink-2">Farklı senaryoların seçenekleri birebir denk olmadığından kıyas, ilk seçimin etiketi (pasif kalma, doğrudan destek, yardım isteme) üzerinden yapılır. Ortaokul ve lise farklı senaryo çözer.</p>
        <div className="mt-3 overflow-x-auto">
          <table className={tableCls}>
            <thead>
              <tr>
                <th className="py-1">Senaryo</th>
                <th>Kademe</th>
                <th>Başlayan</th>
                <th>Tamamlama</th>
                <th>İlk seçim etiketleri</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.scenarios.map((s) => (
                <tr key={s.id}>
                  <td className="py-2 font-medium">{s.title}</td>
                  <td>{LABELS.ageGroup[s.ageGroup]}</td>
                  {s.total ? (
                    <>
                      <td>{s.total.started}</td>
                      <td>%{pct(s.total.completed, s.total.started)}</td>
                      <td className="min-w-56">
                        <KindBar kinds={s.total.firstKinds} />
                      </td>
                    </>
                  ) : (
                    <td colSpan={3} className="text-ink-2">
                      Yeterli veri yok (en az {min} öğrenci başlamış bir sınıf gerekir)
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {data.scenarios.map((s) => (
        <ScenarioCard key={s.id} s={s} min={min} />
      ))}
    </div>
  );
}
