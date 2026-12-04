"use client";

import { useEffect, useState } from "react";
import { Check, Copy, LogOut } from "lucide-react";
import { LABELS, type ReportStatus, type ReportType } from "@akran/shared";
import { Card, Pill, Skeleton } from "@/components/ds";
import { StudentShell } from "@/components/student-shell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type MyReport = { id: string; type: ReportType; status: ReportStatus; createdAt: string };

export default function ProfilePage() {
  const { user, me, signOut } = useAuth();
  const [mine, setMine] = useState<MyReport[] | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api<MyReport[]>("/reports/mine").then(setMine).catch(() => setMine([]));
  }, []);

  async function copy() {
    if (!me?.student) return;
    try {
      await navigator.clipboard.writeText(me.student.parentLinkCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard yoksa sessiz */
    }
  }

  const code = me?.student?.parentLinkCode;
  const pretty = code ? `${code.slice(0, 3)}-${code.slice(3)}` : "";

  return (
    <StudentShell>
      <div className="mx-auto flex max-w-[640px] flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-display text-ink">Profil</h1>
          <button onClick={signOut} className="inline-flex h-12 items-center gap-2 rounded-sm px-2 text-body font-semibold text-primary hover:bg-primary-soft">
            <LogOut className="h-5 w-5" /> Çıkış yap
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-primary-soft text-title text-primary-text">{user?.displayName?.[0]}</span>
          <div>
            <p className="text-title text-ink">{user?.displayName}</p>
            {me?.student ? <p className="text-body text-ink-2">{me.student.className} Sınıfı</p> : <Skeleton className="mt-1 h-5 w-24" />}
          </div>
        </div>

        <Card className="flex flex-col gap-3">
          <p className="text-body font-semibold text-ink">Veli bağlantı kodu</p>
          <div className="flex items-center justify-between gap-3">
            {code ? <p className="font-mono text-[28px] font-bold tracking-widest text-primary-text">{pretty}</p> : <Skeleton className="h-9 w-40" />}
            <button
              onClick={copy}
              className="inline-flex h-10 items-center gap-1.5 rounded-sm border-2 border-primary px-3 text-body font-semibold text-primary hover:bg-primary-soft"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Kopyalandı" : "Kopyala"}
            </button>
          </div>
          <p className="text-body text-ink-2">Bu kodu velinle paylaş; uygulamaya bu kodla kayıt olur.</p>
        </Card>

        <section className="flex flex-col gap-3">
          <div>
            <p className="text-title text-ink">Kimliğinle gönderdiğin bildirimler</p>
            <p className="text-body text-ink-2">Anonim gönderdiklerin burada görünmez. Adın kaydedilmediği için onları listeleyemeyiz.</p>
          </div>
          {!mine ? (
            <Skeleton className="h-20 rounded-md" />
          ) : mine.length === 0 ? (
            <Card>
              <p className="text-body text-ink-2">Kimlikli bildirimin yok.</p>
            </Card>
          ) : (
            mine.map((r) => (
              <Card key={r.id} className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-body font-semibold text-ink">{LABELS.reportType[r.type]}</p>
                  <p className="text-body text-ink-2">{new Date(r.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}</p>
                </div>
                <Pill done={r.status === "closed"}>{LABELS.reportStatus[r.status]}</Pill>
              </Card>
            ))
          )}
        </section>
      </div>
    </StudentShell>
  );
}
