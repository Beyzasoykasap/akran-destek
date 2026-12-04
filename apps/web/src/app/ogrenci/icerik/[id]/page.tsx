"use client";

import { useParams } from "next/navigation";
import { Skeleton, WarnPanel } from "@/components/ds";
import { GamePlayer } from "@/components/players/game-player";
import { ScenarioPlayer } from "@/components/players/scenario-player";
import { StoryPlayer } from "@/components/players/story-player";
import { StudentShell } from "@/components/student-shell";
import { useContent, useContentList } from "@/lib/content";

export default function ContentPage() {
  const { id } = useParams<{ id: string }>();
  const { item, error } = useContent(id);
  const { items } = useContentList("story");

  if (error)
    return (
      <StudentShell bare>
        <WarnPanel title="İçerik yüklenemedi">{error}</WarnPanel>
      </StudentShell>
    );
  if (!item)
    return (
      <StudentShell bare>
        <div className="mx-auto flex max-w-[600px] flex-col gap-4">
          <Skeleton className="h-3 w-full rounded-pill" />
          <Skeleton className="h-44 rounded-md" />
          <Skeleton className="h-24 rounded-md" />
        </div>
      </StudentShell>
    );

  // Hikâyelerde "Sıradaki hikâye": listede tamamlanmamış bir sonraki
  const nextId = item.kind === "story" ? items?.find((s) => s.id !== item.id && !s.completed)?.id : undefined;

  // key: aynı route'ta farklı içeriğe geçince state sıfırlansın
  if (item.kind === "story") return <StoryPlayer key={item.id} item={item} nextId={nextId} />;
  if (item.kind === "scenario") return <ScenarioPlayer key={item.id} item={item} />;
  if (item.kind === "game") return <GamePlayer key={item.id} item={item} />;
  return (
    <StudentShell bare>
      <WarnPanel title="Bu içerik türü desteklenmiyor" />
    </StudentShell>
  );
}
