"use client";

import { useEffect, useState } from "react";
import { BarChart3, Check } from "lucide-react";
import { Btn, Card } from "@/components/ds";
import { api, post } from "@/lib/api";

type Survey = { id: string; title: string; questions: { id: string; text: string; scale: number }[]; answered: boolean };
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Öğrenci ana sayfasında: sınıfın açık ve henüz cevaplanmamış anketi */
export function PulseCard() {
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api<Survey[]>("/pulse")
      .then((s) => setSurvey(s.find((x) => !x.answered) ?? null))
      .catch(() => {});
  }, []);

  if (!survey) return null;
  const complete = survey.questions.every((q) => answers[q.id]);

  async function submit() {
    setBusy(true);
    try {
      await post(`/pulse/${survey!.id}/answers`, { answers });
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <Card className="flex items-center gap-3 border-primary-soft bg-primary-soft">
        <Check className="h-6 w-6 text-primary" strokeWidth={2.5} />
        <p className="text-body font-semibold text-primary-text">Teşekkürler, cevabın sınıf toplamına eklendi.</p>
      </Card>
    );

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary">
          <BarChart3 className="h-6 w-6" />
        </span>
        <div className="flex-1">
          <p className="text-body font-semibold text-primary">Sınıf anketi</p>
          <p className="text-body-lg text-ink">{survey.title}</p>
          <p className="text-body text-ink-2">{survey.questions.length} soru · anonim · ~1 dk</p>
        </div>
      </div>
      {!open ? (
        <Btn variant="secondary" onClick={() => setOpen(true)}>
          Cevapla
        </Btn>
      ) : (
        <div className="flex flex-col gap-5">
          {survey.questions.map((q) => (
            <div key={q.id} className="flex flex-col gap-2">
              <p className="text-body font-semibold text-ink">{q.text}</p>
              <div className="flex gap-2" role="radiogroup" aria-label={q.text}>
                {Array.from({ length: q.scale }, (_, i) => i + 1).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={answers[q.id] === v}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: v }))}
                    className={cx(
                      "h-12 flex-1 rounded-sm border-2 text-body font-semibold",
                      answers[q.id] === v ? "border-primary bg-primary-soft text-primary-text" : "border-field bg-surface text-ink hover:bg-bg",
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <div className="flex justify-between text-[14px] text-ink-2">
                <span>Hiç katılmıyorum</span>
                <span>Tamamen katılıyorum</span>
              </div>
            </div>
          ))}
          <Btn onClick={submit} loading={busy} disabled={!complete}>
            Gönder
          </Btn>
        </div>
      )}
    </Card>
  );
}
