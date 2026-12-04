"use client";

import Link from "next/link";
import { Check, MessageCircle } from "lucide-react";
import { Card, Chip } from "@/components/ds";
import type { Child } from "@/lib/parent";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function ProcessCard({ steps, child }: { steps: string[]; child: Child | null }) {
  const p = child?.process;
  return (
    <Card className="flex flex-col gap-4">
      <div>
        <p className="text-title text-ink">Okulun izlediği süreç</p>
        <p className="mt-1 text-body text-ink-2">
          {p?.active ? (
            <>
              <span className="font-semibold text-ink">Süreç devam ediyor.</span> Aşama: {p.label}.
            </>
          ) : (
            "Şu an çocuğunuzla ilgili açık bir süreç yok."
          )}
        </p>
      </div>
      <ol className="flex flex-col gap-3">
        {steps.map((s, i) => {
          const n = i + 1;
          const done = !!p?.active && n < p.step;
          const now = !!p?.active && n === p.step;
          return (
            <li key={s} className="flex items-center gap-3">
              <span
                className={cx(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-pill border-2 text-body font-semibold",
                  done ? "border-primary bg-primary-soft text-primary" : now ? "border-primary bg-primary text-white" : "border-field text-ink-2",
                )}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={3} /> : n}
              </span>
              <span className={cx("text-body", now ? "font-semibold text-ink" : "text-ink-2")}>{s}</span>
              {now && <Chip>Şu an</Chip>}
            </li>
          );
        })}
      </ol>
      <p className="text-body text-ink-2">{p?.active ? "Ayrıntılar gizlidir. Sorularınız için PDR uzmanına yazabilirsiniz." : "Bir bildirim olursa okul bu adımları izler."}</p>
      {p?.active && (
        <Link href="/veli/mesajlar" className="inline-flex h-12 items-center justify-center gap-2 rounded-md text-body font-semibold text-primary hover:bg-primary-soft">
          <MessageCircle className="h-5 w-5" /> PDR uzmanına yaz
        </Link>
      )}
    </Card>
  );
}

