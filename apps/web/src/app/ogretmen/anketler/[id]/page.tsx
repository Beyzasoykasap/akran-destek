"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Badge, Card, ErrorText, fmtDate } from "@/components/ui";
import { api } from "@/lib/api";

type Result = { id: string; text: string; scale: number; count: number; avg: number | null; dist: number[] };
type Survey = { id: string; title: string; className: string; closesAt: string | null; createdAt: string; answerCount: number; results: Result[] };

const tone = (avg: number | null, scale: number) => (avg === null ? "bg-line" : avg / scale >= 0.7 ? "bg-primary" : avg / scale >= 0.5 ? "bg-bg0" : "bg-primary/45");

export default function SurveyResult() {
  const { id } = useParams<{ id: string }>();
  const [s, setS] = useState<Survey | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<Survey>(`/pulse/${id}`).then(setS).catch((e) => setError(e.message));
  }, [id]);

  if (!s) return <ErrorText>{error}</ErrorText>;
  const closed = !!s.closesAt && new Date(s.closesAt) < new Date();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-title">{s.title}</h2>
        <Badge>{s.className}</Badge>
        <Badge>{closed ? "Kapandı" : "Açık"}</Badge>
        <span className="ml-auto text-body text-ink-2">
          {s.answerCount} cevap · {fmtDate(s.createdAt)}
        </span>
      </div>
      {s.answerCount === 0 && (
        <Card>
          <p className="text-body text-ink-2">Henüz cevap yok. Öğrenciler ana sayfalarından cevaplayabilir.</p>
        </Card>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {s.results.map((r, i) => (
          <Card key={r.id} className="space-y-3">
            <p className="text-body">
              <span className="text-ink-2">{i + 1}. </span>
              {r.text}
            </p>
            <div className="flex items-end gap-3">
              <p className="text-display">{r.avg ?? "–"}</p>
              <p className="pb-1 text-body text-ink-2">/ {r.scale} ortalama</p>
            </div>
            <div className="flex h-16 items-end gap-1">
              {r.dist.map((n, k) => {
                const max = Math.max(1, ...r.dist);
                return (
                  <div key={k} className="flex flex-1 flex-col items-center gap-1">
                    <div className={`w-full rounded-t ${tone(r.avg, r.scale)}`} style={{ height: `${(n / max) * 48 + 2}px` }} title={`${n} cevap`} />
                    <span className="text-[14px] text-ink-2">{k + 1}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>
      <p className="text-body text-ink-2">Bireysel cevaplar görünmez; öğrenci kimliği hash'lenerek saklanır.</p>
    </div>
  );
}
