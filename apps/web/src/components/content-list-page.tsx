"use client";

import { BookOpen, RefreshCw } from "lucide-react";
import { ContentRow } from "@/components/content-cards";
import { Btn, EmptyState, Skeleton, WarnPanel } from "@/components/ds";
import { StudentShell } from "@/components/student-shell";
import { KIND_META, useContentList, type StudentKind } from "@/lib/content";

export function ContentListPage({ kind }: { kind?: StudentKind }) {
  const { items, error, reload } = useContentList(kind);
  const title = kind ? KIND_META[kind].label : "Keşfet";

  return (
    <StudentShell>
      <div className="mx-auto flex max-w-[640px] flex-col gap-4">
        <h1 className="text-display text-ink">{title}</h1>
        {error ? (
          <>
            <WarnPanel title="İçerikler yüklenemedi">Tekrar dene.</WarnPanel>
            <Btn onClick={reload} icon={RefreshCw}>
              Tekrar dene
            </Btn>
          </>
        ) : !items ? (
          <>
            <Skeleton className="h-28 rounded-md" />
            <Skeleton className="h-28 rounded-md" />
            <Skeleton className="h-28 rounded-md" />
          </>
        ) : items.length === 0 ? (
          <EmptyState icon={BookOpen} title="Henüz içerik yok" description="Öğretmenin içerikleri açtığında burada görünür." />
        ) : (
          items.map((i) => <ContentRow key={i.id} item={i} showKind={!kind} />)
        )}
      </div>
    </StudentShell>
  );
}
