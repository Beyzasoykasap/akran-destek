"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Lightbulb, RotateCcw, X } from "lucide-react";
import { Btn, Card, ChoiceRow, Chip, LinkBtn, Progress } from "@/components/ds";
import { FlowBar, IconLinkBtn, StudentShell } from "@/components/student-shell";
import { saveProgress, type ContentDetail, type ScenarioBody } from "@/lib/content";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function ScenarioPlayer({ item }: { item: ContentDetail }) {
  const body = item.body as ScenarioBody;
  const start = body.nodes[body.start];
  const total = start.choices?.length ?? 0;
  const router = useRouter();

  const [tried, setTried] = useState<string[]>(() => ((item.progress?.choices?.tried as string[]) ?? []).filter((t) => body.nodes[t]));
  const [current, setCurrent] = useState<string | null>(null); // seçilen dal
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function choose(next: string) {
    setCurrent(next);
    const t = tried.includes(next) ? tried : [...tried, next];
    setTried(t);
    await saveProgress(item.id, t.length, false, { tried: t }).catch(() => {});
  }

  async function finish() {
    setBusy(true);
    try {
      await saveProgress(item.id, tried.length, true, { tried });
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  const close = () => router.push("/ogrenci/senaryolar");

  if (done) {
    return (
      <StudentShell bare>
        <div className="mx-auto flex min-h-[70vh] max-w-[600px] flex-col justify-between gap-8">
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-pill bg-primary-soft text-primary">
              <Check className="h-9 w-9" strokeWidth={2.5} />
            </span>
            <h1 className="text-display text-ink">Senaryoyu tamamladın</h1>
            <p className="text-body text-ink-2">
              {tried.length}/{total} yolu denedin. Her seçimin bir sonucu var; bunu fark etmek önemli.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <LinkBtn href="/ogrenci/senaryolar">Senaryolara dön</LinkBtn>
            {tried.length < total && (
              <Btn
                variant="secondary"
                icon={RotateCcw}
                onClick={() => {
                  setDone(false);
                  setCurrent(null);
                }}
              >
                Başa dön ve farklı seç
              </Btn>
            )}
          </div>
        </div>
      </StudentShell>
    );
  }

  if (current) {
    const node = body.nodes[current];
    const label = start.choices?.find((c) => c.next === current)?.text;
    return (
      <StudentShell bare>
        <FlowBar left={<IconLinkBtn icon={X} label="Kapat" onClick={close} />}>
          <Progress value={tried.length} total={total} />
        </FlowBar>
        <div className="mx-auto flex max-w-[600px] flex-col gap-6">
          <div>
            <p className="text-body text-ink-2">Seçimin</p>
            <h1 className="text-title text-ink">{label}</h1>
          </div>
          <p className="text-body-lg font-normal leading-7 text-ink">{node.text}</p>
          {node.lesson && (
            <Card className="border-primary-soft bg-primary-soft">
              <p className="flex items-center gap-2 text-body font-semibold text-primary-text">
                <Lightbulb className="h-5 w-5" /> Ne öğrendik?
              </p>
              <p className="mt-2 text-body text-primary-text">{node.lesson}</p>
            </Card>
          )}
          <div className="flex items-center gap-2 text-body text-ink-2">
            <span className="flex gap-1.5">
              {start.choices?.map((c) => (
                <span key={c.next} className={cx("h-2.5 w-2.5 rounded-pill", tried.includes(c.next) ? "bg-primary" : "border border-field")} />
              ))}
            </span>
            {tried.length}/{total} yol denendi
          </div>
          <div className="flex flex-col gap-3">
            <Btn onClick={finish} loading={busy}>
              Bitir
            </Btn>
            <Btn variant="ghost" icon={RotateCcw} onClick={() => setCurrent(null)}>
              Başa dön ve farklı seç
            </Btn>
          </div>
        </div>
      </StudentShell>
    );
  }

  return (
    <StudentShell bare>
      <FlowBar left={<IconLinkBtn icon={X} label="Kapat" onClick={close} />}>
        <Progress value={tried.length} total={total} />
      </FlowBar>
      <div className="mx-auto flex max-w-[600px] flex-col gap-6">
        <div><Chip>Senaryo · {item.title}</Chip></div>
        <Card className="bg-primary-soft">
          <p className="text-body-lg font-normal leading-7 text-primary-text">{start.text}</p>
        </Card>
        <div className="flex flex-col gap-3">
          {start.choices?.map((c) => (
            <ChoiceRow key={c.next} title={c.text} onClick={() => choose(c.next)} />
          ))}
        </div>
      </div>
    </StudentShell>
  );
}
