"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Clock } from "lucide-react";
import { Card, Skeleton } from "@/components/ds";
import { ParentShell } from "@/components/student-shell";
import { api } from "@/lib/api";
import type { Guide } from "@/lib/parent";

export default function GuidesPage() {
  const [guides, setGuides] = useState<Guide[] | null>(null);
  useEffect(() => {
    api<Guide[]>("/content?kind=parent_guide").then(setGuides).catch(() => setGuides([]));
  }, []);

  return (
    <ParentShell>
      <div className="mx-auto flex max-w-[640px] flex-col gap-3">
        <h1 className="mb-1 text-display text-ink">Rehberler</h1>
        {!guides ? (
          <>
            <Skeleton className="h-20 rounded-md" />
            <Skeleton className="h-20 rounded-md" />
          </>
        ) : (
          guides.map((g) => (
            <Link key={g.id} href={`/veli/rehberler/${g.id}`} className="block">
              <Card className="flex items-center gap-3 hover:bg-bg">
                <div className="flex-1">
                  <p className="text-body-lg text-ink">{g.title}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-body text-ink-2">
                    <Clock className="h-4 w-4" /> ~{g.durationMin} dk
                  </p>
                </div>
                <ChevronRight className="h-6 w-6 text-ink" />
              </Card>
            </Link>
          ))
        )}
      </div>
    </ParentShell>
  );
}
