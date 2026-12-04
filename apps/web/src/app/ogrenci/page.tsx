"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, RefreshCw } from "lucide-react";
import { CategoryCard } from "@/components/content-cards";
import { Btn, Card, Chip, EmptyState, Progress, Skeleton, WarnPanel } from "@/components/ds";
import { PulseCard } from "@/components/pulse-card";
import { StudentShell } from "@/components/student-shell";
import { useAuth } from "@/lib/auth-context";
import { useContentList, type StudentKind } from "@/lib/content";

const KINDS: StudentKind[] = ["story", "scenario", "game"];

export default function StudentHome() {
  const { user, me } = useAuth();
  const { items, error, reload } = useContentList();

  const resume = items
    ?.filter((i) => !i.completed && i.position > 0)
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))[0];

  return (
    <StudentShell>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col items-start gap-2">
          {me?.student ? <Chip>{me.student.className} Sınıfı</Chip> : <Skeleton className="h-8 w-24 rounded-pill" />}
          <h1 className="text-display text-ink">Merhaba, {user?.displayName}</h1>
        </header>

        {error ? (
          <div className="flex flex-col gap-3">
            <WarnPanel title="İçerikler yüklenemedi">
              İnternet bağlantını kontrol et, sonra tekrar dene. Yardım istemek için aşağıdaki buton çalışmaya devam eder.
            </WarnPanel>
            <Btn onClick={reload} icon={RefreshCw} className="md:w-auto">
              Tekrar dene
            </Btn>
          </div>
        ) : !items ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-24 rounded-md" />
            <div className="grid gap-3 md:grid-cols-3">
              <Skeleton className="h-28 rounded-md" />
              <Skeleton className="h-28 rounded-md" />
              <Skeleton className="h-28 rounded-md" />
            </div>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Henüz içerik yok"
            description="Öğretmenin içerikleri açtığında hikâyeler, senaryolar ve oyunlar burada görünür."
            action={
              <Btn variant="secondary" onClick={reload} icon={RefreshCw} className="w-auto px-8">
                Yenile
              </Btn>
            }
          />
        ) : (
          <>
            <PulseCard />
            {resume && (
              <Card className="flex items-center gap-4 border-primary-soft">
                <div className="flex flex-1 flex-col gap-2">
                  <p className="text-body font-semibold text-primary">Devam et</p>
                  <p className="text-body-lg text-ink">{resume.title}</p>
                  <Progress value={resume.position} total={resume.total} />
                </div>
                <Link
                  href={`/ogrenci/icerik/${resume.id}`}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-pill bg-primary text-white hover:bg-primary-dark"
                  aria-label="Devam et"
                >
                  <ArrowRight className="h-6 w-6" />
                </Link>
              </Card>
            )}
            <div className="grid gap-3 md:grid-cols-3">
              {KINDS.map((k) => {
                const of = items.filter((i) => i.kind === k);
                return <CategoryCard key={k} kind={k} done={of.filter((i) => i.completed).length} total={of.length} />;
              })}
            </div>
          </>
        )}
      </div>
    </StudentShell>
  );
}
