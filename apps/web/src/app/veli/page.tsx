"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, RefreshCw, Users } from "lucide-react";
import { Btn, Card, EmptyState, Skeleton, WarnPanel } from "@/components/ds";
import { ParentShell } from "@/components/student-shell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ProcessCard } from "@/components/process-card";
import { useChildren, type Guide } from "@/lib/parent";

export default function ParentHome() {
  const { user } = useAuth();
  const { data, error, reload } = useChildren();
  const [guide, setGuide] = useState<Guide | null>(null);

  useEffect(() => {
    api<Guide[]>("/content?kind=parent_guide").then((g) => setGuide(g[1] ?? g[0] ?? null)).catch(() => {});
  }, []);

  return (
    <ParentShell>
      <div className="mx-auto flex max-w-[640px] flex-col gap-4">
        <h1 className="text-display text-ink">Merhaba, {user?.displayName}</h1>

        {error ? (
          <>
            <WarnPanel title="Bilgiler yüklenemedi">İnternet bağlantınızı kontrol edip tekrar deneyin.</WarnPanel>
            <Btn onClick={reload} icon={RefreshCw}>
              Tekrar dene
            </Btn>
          </>
        ) : !data ? (
          <>
            <Skeleton className="h-20 rounded-md" />
            <Skeleton className="h-64 rounded-md" />
          </>
        ) : data.children.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Bağlı öğrenci yok"
            description="Çocuğunuzun profilindeki bağlantı koduyla ekleyin."
            action={
              <Link href="/veli/profil/ogrenci-ekle" className="inline-flex h-12 items-center rounded-md border-2 border-primary px-6 text-body font-semibold text-primary hover:bg-primary-soft">
                Öğrenci ekle
              </Link>
            }
          />
        ) : (
          <>
            {data.children.map((c) => (
              <Card key={c.id} className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-primary-soft text-title text-primary-text">{c.displayName[0]}</span>
                <div>
                  <p className="text-body-lg text-ink">{c.displayName}</p>
                  <p className="text-body text-ink-2">{c.className} Sınıfı</p>
                </div>
              </Card>
            ))}
            {data.children.map((c) => (
              <div key={c.id} className="flex flex-col gap-2">
                {data.children.length > 1 && <p className="text-body font-semibold text-ink-2">{c.displayName}</p>}
                <ProcessCard steps={data.steps} child={c} />
              </div>
            ))}
          </>
        )}

        {guide && (
          <Link href={`/veli/rehberler/${guide.id}`} className="flex items-center gap-3 rounded-md bg-primary-soft p-4 hover:brightness-95">
            <BookOpen className="h-6 w-6 shrink-0 text-primary" />
            <div className="flex-1">
              <p className="text-body font-semibold text-primary-text">Rehber önerisi</p>
              <p className="text-body text-primary-text">{guide.title}</p>
            </div>
            <ChevronRight className="h-6 w-6 text-primary" />
          </Link>
        )}
      </div>
    </ParentShell>
  );
}
