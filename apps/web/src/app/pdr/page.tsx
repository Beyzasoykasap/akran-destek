"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LABELS, REPORT_TYPES } from "@akran/shared";
import { DailyBars, HBars } from "@/components/charts";
import { Badge, Button, Card, RiskBadge, fmtDate } from "@/components/ui";
import { api, patch } from "@/lib/api";
import type { CaseRow, FollowUpRow, ReportRow, Stats } from "@/lib/types";

export default function CounselorDashboard() {
  const [newReports, setNewReports] = useState<ReportRow[]>([]);
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [due, setDue] = useState<FollowUpRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);

  const load = () => {
    api<ReportRow[]>("/reports?status=new").then(setNewReports).catch(() => {});
    api<CaseRow[]>("/cases").then(setCases).catch(() => {});
    api<FollowUpRow[]>("/follow-ups?due=today").then(setDue).catch(() => {});
    api<Stats>("/stats/overview").then(setStats).catch(() => {});
  };
  useEffect(load, []);

  const open = cases.filter((c) => c.status !== "closed");
  const byRisk = open.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.riskLevel]: (acc[c.riskLevel] ?? 0) + 1 }), {});

  async function markDone(id: string) {
    await patch(`/follow-ups/${id}`, { done: true });
    load();
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Panel</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-slate-500">Yeni bildirim</p>
          <p className="text-3xl font-semibold">{newReports.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Açık vaka</p>
          <p className="text-3xl font-semibold">{open.length}</p>
          <p className="mt-1 flex flex-wrap gap-1 text-xs">
            {Object.entries(byRisk).map(([k, v]) => (
              <span key={k}>
                {LABELS.riskLevel[k as keyof typeof LABELS.riskLevel]}: {v}
              </span>
            ))}
          </p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Bugünkü / geciken takip</p>
          <p className="text-3xl font-semibold">{due.length}</p>
          {stats?.cases.avgCloseDays !== null && stats?.cases.avgCloseDays !== undefined && (
            <p className="mt-1 text-xs text-slate-500">Ort. vaka kapanış süresi: {stats.cases.avgCloseDays} gün</p>
          )}
        </Card>
      </div>

      {stats && (
        <div className="grid gap-3 md:grid-cols-3">
          <Card className="md:col-span-2">
            <div className="mb-2 flex items-baseline justify-between">
              <p className="font-medium">Son {stats.days} gün bildirimler</p>
              <p className="text-sm text-slate-500">
                {stats.reports.total} bildirim · {stats.reports.anonymous} anonim · {stats.reports.byChannel.app} mobil / {stats.reports.byChannel.web} web
              </p>
            </div>
            <DailyBars data={stats.reports.daily} />
          </Card>
          <div className="grid gap-3">
            <Card>
              <p className="mb-2 font-medium">Türe göre</p>
              <HBars rows={REPORT_TYPES.map((t) => ({ label: LABELS.reportType[t], value: stats.reports.byType[t] ?? 0 }))} />
            </Card>
            <Card>
              <p className="mb-2 font-medium">Sınıfa göre</p>
              <HBars rows={stats.reports.byClass.map((c) => ({ label: c.name, value: c.count }))} />
            </Card>
          </div>
        </div>
      )}

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <p className="font-medium">Takip hatırlatıcıları</p>
        </div>
        {due.length === 0 ? (
          <p className="text-sm text-slate-500">Bugün için bekleyen takip yok.</p>
        ) : (
          <ul className="divide-y text-sm">
            {due.map((f) => (
              <li key={f.id} className="flex items-center justify-between py-2">
                <div>
                  <Link href={`/pdr/vakalar/${f.caseId}`} className="font-medium underline">
                    {f.caseTitle}
                  </Link>{" "}
                  <RiskBadge level={f.riskLevel} />
                  <p className="text-slate-500">
                    {fmtDate(f.dueAt)} · {f.note}
                  </p>
                </div>
                <Button variant="secondary" onClick={() => markDone(f.id)}>
                  Yapıldı
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <p className="font-medium">Yeni bildirimler</p>
          <Link href="/pdr/bildirimler" className="text-sm underline">
            Tümü
          </Link>
        </div>
        {newReports.length === 0 ? (
          <p className="text-sm text-slate-500">Yeni bildirim yok.</p>
        ) : (
          <ul className="divide-y text-sm">
            {newReports.slice(0, 5).map((r) => (
              <li key={r.id} className="py-2">
                <Link href={`/pdr/bildirimler/${r.id}`} className="flex items-center gap-2">
                  <Badge>{r.class.name}</Badge>
                  <span className="font-medium">{LABELS.reportType[r.type]}</span>
                  <span className="text-slate-500">{r.isAnonymous ? "Anonim" : r.reporter?.displayName}</span>
                  <span className="ml-auto text-slate-400">{fmtDate(r.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
