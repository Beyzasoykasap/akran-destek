"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, MessageCircle, X } from "lucide-react";
import { Card, LinkBtn, Skeleton, WarnPanel } from "@/components/ds";
import { ParentShell } from "@/components/student-shell";
import { api } from "@/lib/api";
import type { Guide, GuideSection } from "@/lib/parent";

function Section({ s }: { s: GuideSection }) {
  if (s.kind === "bullets")
    return (
      <div>
        <p className="mb-2 text-title text-ink">{s.title}</p>
        <ul className="list-disc space-y-1 pl-6 text-body text-ink">
          {s.items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    );
  const isDo = s.kind === "do";
  return (
    <Card className={isDo ? "border-primary-soft bg-primary-soft" : ""}>
      <p className={`mb-2 text-title ${isDo ? "text-primary-text" : "text-ink"}`}>{s.title}</p>
      <ul className="space-y-2">
        {s.items.map((i) => (
          <li key={i} className={`flex items-start gap-2 text-body ${isDo ? "text-primary-text" : "text-ink"}`}>
            {isDo ? <Check className="mt-1 h-4 w-4 shrink-0 text-primary" strokeWidth={2.5} /> : <X className="mt-1 h-4 w-4 shrink-0 text-ink" strokeWidth={2.5} />}
            {i}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function GuideDetail() {
  const { id } = useParams<{ id: string }>();
  const [g, setG] = useState<Guide | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<Guide>(`/content/${id}`).then(setG).catch((e) => setError((e as Error).message));
  }, [id]);

  return (
    <ParentShell>
      <div className="mx-auto flex max-w-[640px] flex-col gap-5">
        <Link href="/veli/rehberler" className="inline-flex h-12 items-center gap-2 self-start text-body font-semibold text-ink hover:text-primary">
          <ArrowLeft className="h-6 w-6" /> Rehberler
        </Link>
        {error ? (
          <WarnPanel title="Rehber yüklenemedi">{error}</WarnPanel>
        ) : !g ? (
          <>
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-40 rounded-md" />
          </>
        ) : (
          <>
            <h1 className="text-display text-ink">{g.title}</h1>
            {g.body.intro && <p className="text-body text-ink-2">{g.body.intro}</p>}
            {g.body.sections.map((s) => (
              <Section key={s.title} s={s} />
            ))}
            <LinkBtn href="/veli/mesajlar" icon={MessageCircle}>
              PDR uzmanına yaz
            </LinkBtn>
          </>
        )}
      </div>
    </ParentShell>
  );
}
