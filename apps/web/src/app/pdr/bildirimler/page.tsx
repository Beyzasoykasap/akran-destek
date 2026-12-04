"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LABELS, REPORT_STATUSES, type ReportStatus } from "@akran/shared";
import { Badge, Card, fmtDate } from "@/components/ui";
import { api } from "@/lib/api";
import type { ReportRow } from "@/lib/types";

export default function ReportsPage() {
  const [status, setStatus] = useState<ReportStatus | "">("");
  const [rows, setRows] = useState<ReportRow[]>([]);

  useEffect(() => {
    api<ReportRow[]>(`/reports${status ? `?status=${status}` : ""}`).then(setRows).catch(() => {});
  }, [status]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Bildirimler</h2>
        <select className="rounded-md border px-2 py-1 text-sm" value={status} onChange={(e) => setStatus(e.target.value as ReportStatus | "")}>
          <option value="">Tüm durumlar</option>
          {REPORT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {LABELS.reportStatus[s]}
            </option>
          ))}
        </select>
      </div>
      <Card>
        {rows.length === 0 ? (
          <p className="text-sm text-slate-500">Bildirim yok.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-1">Tarih</th>
                <th>Sınıf</th>
                <th>Tür</th>
                <th>Bildiren</th>
                <th>Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-2">
                    <Link href={`/pdr/bildirimler/${r.id}`} className="underline">
                      {fmtDate(r.createdAt)}
                    </Link>
                  </td>
                  <td>{r.class.name}</td>
                  <td>{LABELS.reportType[r.type]}</td>
                  <td className={r.isAnonymous ? "text-slate-400" : ""}>{r.isAnonymous ? "Anonim" : r.reporter?.displayName}</td>
                  <td>
                    <Badge>{LABELS.reportStatus[r.status]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
