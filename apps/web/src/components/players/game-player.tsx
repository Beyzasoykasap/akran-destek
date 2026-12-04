"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, RotateCcw, Smile, X } from "lucide-react";
import { Btn, LinkBtn, Progress } from "@/components/ds";
import { FlowBar, IconLinkBtn, StudentShell } from "@/components/student-shell";
import { saveProgress, type ContentDetail, type GameBody } from "@/lib/content";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

function shuffle<T>(arr: T[], seed: number) {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function GamePlayer({ item }: { item: ContentDetail }) {
  const body = item.body as GameBody;
  const total = body.pairs.length;
  const router = useRouter();

  const [seed, setSeed] = useState(7);
  const feelings = useMemo(() => shuffle(body.pairs.map((p) => p.feeling), seed), [body.pairs, seed]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [pickedSituation, setPickedSituation] = useState<number | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => router.push("/ogrenci/oyunlar");

  function pickFeeling(f: string) {
    if (pickedSituation === null) return;
    if (body.pairs[pickedSituation].feeling === f) {
      const m = new Set(matched).add(pickedSituation);
      setMatched(m);
      setPickedSituation(null);
      setWrong(null);
      void saveProgress(item.id, m.size).catch(() => {});
      if (m.size === total) {
        setBusy(true);
        saveProgress(item.id, total, true)
          .then(() => setDone(true))
          .finally(() => setBusy(false));
      }
    } else {
      setWrong(f);
      setTimeout(() => setWrong(null), 1200);
    }
  }

  function restart() {
    setMatched(new Set());
    setPickedSituation(null);
    setWrong(null);
    setDone(false);
    setSeed((s) => s + 1);
  }

  if (done) {
    return (
      <StudentShell bare>
        <div className="mx-auto flex min-h-[70vh] max-w-[600px] flex-col justify-between gap-8">
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-pill bg-primary-soft text-primary">
              <Smile className="h-9 w-9" strokeWidth={2} />
            </span>
            <h1 className="text-display text-ink">{total} eşleştirmeyi tamamladın</h1>
            <p className="text-body text-ink-2">Aynı durumda herkes aynı şeyi hissetmeyebilir. Hislerini fark etmek, başkasını anlamanın ilk adımıdır.</p>
          </div>
          <div className="flex flex-col gap-3">
            <LinkBtn href="/ogrenci">Ana sayfaya dön</LinkBtn>
            <Btn variant="secondary" icon={RotateCcw} onClick={restart}>
              Tekrar oyna
            </Btn>
          </div>
        </div>
      </StudentShell>
    );
  }

  return (
    <StudentShell bare>
      <FlowBar left={<IconLinkBtn icon={X} label="Kapat" onClick={close} />}>
        <Progress value={matched.size} total={total} />
      </FlowBar>
      <div className="mx-auto flex max-w-[600px] flex-col gap-6">
        <div>
          <h1 className="text-display text-ink">Duyguyu eşleştir</h1>
          <p className="mt-1 text-body text-ink-2">{body.intro ?? "Önce bir durum, sonra ona uyan duyguyu seç."}</p>
        </div>

        {wrong && (
          <div className="flex items-center gap-2 rounded-md border-2 border-accent bg-accent-soft p-3 text-body font-semibold text-ink">
            <RotateCcw className="h-5 w-5" /> Tam olmadı. Bir daha düşün.
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-3">
            {body.pairs.map((p, i) => {
              const isMatched = matched.has(i);
              const isPicked = pickedSituation === i;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={isMatched || busy}
                  onClick={() => setPickedSituation(i)}
                  className={cx(
                    "flex min-h-[72px] items-center justify-between gap-2 rounded-md border-2 p-3 text-left text-body text-ink",
                    isMatched ? "border-primary bg-primary-soft text-primary-text" : isPicked ? "border-accent bg-accent-soft" : "border-field bg-surface hover:bg-bg",
                  )}
                >
                  <span>{p.situation}</span>
                  {isMatched && <Check className="h-5 w-5 shrink-0 text-primary" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-3">
            {feelings.map((f) => {
              const idx = body.pairs.findIndex((p) => p.feeling === f);
              const isMatched = matched.has(idx);
              const isWrong = wrong === f;
              return (
                <button
                  key={f}
                  type="button"
                  disabled={isMatched || pickedSituation === null || busy}
                  onClick={() => pickFeeling(f)}
                  className={cx(
                    "flex min-h-[72px] items-center justify-between gap-2 rounded-md border-2 p-3 text-left text-body font-semibold text-ink",
                    isMatched
                      ? "border-primary bg-primary-soft text-primary-text"
                      : isWrong
                        ? "border-accent bg-accent-soft"
                        : "border-field bg-surface hover:bg-bg disabled:opacity-60",
                  )}
                >
                  <span>{f}</span>
                  {isMatched && <Check className="h-5 w-5 shrink-0 text-primary" strokeWidth={2.5} />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </StudentShell>
  );
}
