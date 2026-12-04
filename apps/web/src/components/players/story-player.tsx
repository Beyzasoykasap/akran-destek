"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Image as ImageIcon, X } from "lucide-react";
import { Btn, LinkBtn, Progress, textareaCls } from "@/components/ds";
import { Scene } from "@/components/scene";
import { FlowBar, IconLinkBtn, StudentShell } from "@/components/student-shell";
import { saveProgress, type ContentDetail, type StoryBody } from "@/lib/content";

type Phase = "read" | "questions" | "done";

export function StoryPlayer({ item, nextId }: { item: ContentDetail; nextId?: string }) {
  const body = item.body as StoryBody;
  const total = body.pages.length;
  const router = useRouter();

  const startPage = item.progress?.completed ? 0 : Math.min(item.progress?.position ?? 0, total - 1);
  const [page, setPage] = useState(startPage);
  const [phase, setPhase] = useState<Phase>("read");
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const c = (item.progress?.choices ?? {}) as Record<string, string>;
    return Object.fromEntries(body.questions.map((q) => [q.id, c[q.id] ?? ""]));
  });
  const [busy, setBusy] = useState(false);

  // sayfa değişince ilerleme kaydet (tamamlanmamışsa)
  useEffect(() => {
    if (phase === "read" && page > 0 && !item.progress?.completed) void saveProgress(item.id, page).catch(() => {});
  }, [page, phase, item.id, item.progress?.completed]);

  async function finish() {
    setBusy(true);
    try {
      await saveProgress(item.id, total, true, answers);
      setPhase("done");
    } finally {
      setBusy(false);
    }
  }

  if (phase === "done") {
    return (
      <StudentShell bare>
        <div className="mx-auto flex min-h-[70vh] max-w-[600px] flex-col justify-between gap-8">
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-pill bg-primary-soft text-primary">
              <Check className="h-9 w-9" strokeWidth={2.5} />
            </span>
            <h1 className="text-display text-ink">Hikâyeyi bitirdin</h1>
            <p className="text-body text-ink-2">Düşündüğün için teşekkürler. Başkasının yerine geçmek, anlamanın ilk adımı.</p>
          </div>
          <div className="flex flex-col gap-3">
            {nextId && (
              <LinkBtn href={`/ogrenci/icerik/${nextId}`} icon={ArrowRight}>
                Sıradaki hikâye
              </LinkBtn>
            )}
            <LinkBtn href="/ogrenci/hikayeler" variant="secondary">
              Hikâyelere dön
            </LinkBtn>
          </div>
        </div>
      </StudentShell>
    );
  }

  if (phase === "questions") {
    return (
      <StudentShell bare>
        <FlowBar left={<IconLinkBtn icon={X} label="Kapat" onClick={() => router.push("/ogrenci/hikayeler")} />}>
          <Progress value={total} total={total} />
        </FlowBar>
        <div className="mx-auto flex max-w-[600px] flex-col gap-6">
          <div>
            <h1 className="text-display text-ink">Biraz düşünelim</h1>
            <p className="mt-1 text-body text-ink-2">İstediğin kadar yazabilirsin. Doğru ya da yanlış yok.</p>
          </div>
          {body.questions.map((q) => (
            <label key={q.id} className="flex flex-col gap-2">
              <span className="text-body font-semibold text-ink">{q.text}</span>
              <textarea
                className={textareaCls}
                rows={3}
                placeholder="Aklına gelenleri yaz."
                value={answers[q.id]}
                onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
              />
            </label>
          ))}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setPhase("read")}
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border-2 border-primary text-primary hover:bg-primary-soft"
              aria-label="Geri"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <Btn onClick={finish} loading={busy} icon={CheckCircle2}>
              Bitir
            </Btn>
          </div>
        </div>
      </StudentShell>
    );
  }

  const p = body.pages[page];
  return (
    <StudentShell bare>
      <FlowBar left={<IconLinkBtn icon={X} label="Kapat" onClick={() => router.push("/ogrenci/hikayeler")} />}>
        <Progress value={page + 1} total={total} />
      </FlowBar>
      <div className="mx-auto flex max-w-[600px] flex-col gap-6">
        {p.scene ? (
          <Scene id={p.scene} className="h-44 w-full rounded-md" />
        ) : (
          <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-md bg-primary-soft text-primary-text">
            <ImageIcon className="h-8 w-8" strokeWidth={1.5} />
            <span className="text-body">{p.imageHint ?? "Görsel alanı"}</span>
          </div>
        )}
        <p className="text-body-lg font-normal leading-7 text-ink">{p.text}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setPage((x) => Math.max(0, x - 1))}
            disabled={page === 0}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border-2 border-primary text-primary hover:bg-primary-soft disabled:border-line disabled:text-line"
            aria-label="Önceki sayfa"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          {page < total - 1 ? (
            <Btn onClick={() => setPage((x) => x + 1)} icon={ArrowRight}>
              İleri
            </Btn>
          ) : (
            <Btn onClick={() => setPhase("questions")} icon={ArrowRight}>
              Sorulara geç
            </Btn>
          )}
        </div>
      </div>
    </StudentShell>
  );
}
