"use client";

import Link from "next/link";
import { BookOpen, ChevronRight, Clock, Smile, Split, type LucideIcon } from "lucide-react";
import { Card, IconBox, Pill, Progress } from "@/components/ds";
import { KIND_META, type ContentListItem, type StudentKind } from "@/lib/content";

export const KIND_ICON: Record<StudentKind, LucideIcon> = { story: BookOpen, scenario: Split, game: Smile };

/** Ana sayfadaki kategori kartı */
export function CategoryCard({ kind, done, total }: { kind: StudentKind; done: number; total: number }) {
  const m = KIND_META[kind];
  return (
    <Link href={m.href} className="block">
      <Card className="flex flex-col gap-3 hover:bg-bg">
        <div className="flex items-center gap-3">
          <IconBox icon={KIND_ICON[kind]} />
          <div className="flex-1">
            <p className="text-title text-ink">{m.label}</p>
            <p className="text-body text-ink-2">{m.tagline}</p>
          </div>
          <ChevronRight className="h-6 w-6 text-ink" />
        </div>
        <Progress value={done} total={total} label={`${done}/${total} tamamlandı`} />
      </Card>
    </Link>
  );
}

/** Liste satırı (Keşfet ve kategori listeleri) */
export function ContentRow({ item, showKind }: { item: ContentListItem; showKind?: boolean }) {
  const kind = item.kind as StudentKind;
  const Icon = KIND_ICON[kind];
  const inProgress = !item.completed && item.position > 0;
  return (
    <Link href={`/ogrenci/icerik/${item.id}`} className="block">
      <Card className="flex items-center gap-3 hover:bg-bg">
        <div className="flex flex-1 flex-col gap-1.5">
          <p className="text-body-lg text-ink">{item.title}</p>
          {item.summary && <p className="text-body text-ink-2">{item.summary}</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body text-ink-2">
            {showKind && (
              <span className="inline-flex items-center gap-1 font-semibold text-primary">
                <Icon className="h-4 w-4" /> {KIND_META[kind].single}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4" /> ~{item.durationMin} dk
            </span>
            {item.completed ? <Pill done>Tamamlandı</Pill> : inProgress ? <Pill>Devam ediyor</Pill> : null}
          </div>
        </div>
        <ChevronRight className="h-6 w-6 shrink-0 text-ink" />
      </Card>
    </Link>
  );
}
