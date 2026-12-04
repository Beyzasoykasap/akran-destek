"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LABELS, type ReportStatus, type ReportType } from "@akran/shared";
import { Badge, Card, fmtDate } from "@/components/ui";
import { api } from "@/lib/api";

type Me = { displayName: string; student: { className: string; parentLinkCode: string } | null };
type MyReport = { id: string; type: ReportType; status: ReportStatus; createdAt: string };

export default function StudentHome() {
  const [me, setMe] = useState<Me | null>(null);
  const [mine, setMine] = useState<MyReport[]>([]);

  useEffect(() => {
    api<Me>("/auth/me").then(setMe).catch(() => {});
    api<MyReport[]>("/reports/mine").then(setMine).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Merhaba{me ? `, ${me.displayName}` : ""}</h2>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { t: "Hikâyeler", d: "Faz 2'de" },
          { t: "Senaryolar", d: "Faz 2'de" },
          { t: "Oyunlar", d: "Faz 2'de" },
        ].map((c) => (
          <Card key={c.t} className="opacity-60">
            <p className="font-medium">{c.t}</p>
            <p className="text-sm text-slate-500">{c.d}</p>
          </Card>
        ))}
      </div>

      <Link href="/ogrenci/bildir" className="block rounded-lg bg-slate-900 p-4 text-white hover:bg-slate-700">
        <p className="font-medium">Yardım İste / Bildir</p>
        <p className="text-sm text-slate-300">İstersen adını vermeden. Sadece PDR uzmanı görür.</p>
      </Link>

      {mine.length > 0 && (
        <Card>
          <p className="mb-2 font-medium">Kimliğinle gönderdiğin bildirimler</p>
          <ul className="space-y-1 text-sm">
            {mine.map((r) => (
              <li key={r.id} className="flex justify-between">
                <span>{LABELS.reportType[r.type]}</span>
                <span className="flex items-center gap-2 text-slate-500">
                  <Badge>{LABELS.reportStatus[r.status]}</Badge> {fmtDate(r.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {me?.student && (
        <Card>
          <p className="text-sm text-slate-600">
            Sınıf: <b>{me.student.className}</b> · Veli bağlantı kodun: <code className="rounded bg-slate-100 px-1">{me.student.parentLinkCode}</code>
          </p>
        </Card>
      )}
    </div>
  );
}
