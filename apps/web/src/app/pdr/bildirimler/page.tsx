"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LABELS, REPORT_STATUSES, type ReportStatus } from "@akran/shared";
import { Badge, Card, fmtDate, tableCls } from "@/components/ui";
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
        <h2 className="text-title">Bildirimler</h2>
        <select className="rounded-sm border-2 border-field bg-surface px-2 py-1 text-body" value={status} onChange={(e) => setStatus(e.target.value as ReportStatus | "")}>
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
          <p className="text-body text-ink-2">Bildirim yok.</p>
        ) : (
          <table className={tableCls}>
            <thead>
              <tr>
                <th className="py-1">Tarih</th>
                <th>Sınıf</th>
                <th>Tür</th>
                <th>Bildiren</th>
                <th>Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-bg">
                  <td className="py-2">
                    <Link href={`/pdr/bildirimler/${r.id}`} className="underline">
                      {fmtDate(r.createdAt)}
                    </Link>
                  </td>
                  <td>{r.class.name}</td>
                  <td>{LABELS.reportType[r.type]}</td>
                  <td className={r.isAnonymous ? "text-ink-2" : ""}>{r.isAnonymous ? "Anonim" : r.reporter?.displayName}</td>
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
