"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LABELS } from "@akran/shared";
import { Badge, Card, RiskBadge, fmtDate } from "@/components/ui";
import { api } from "@/lib/api";
import type { CaseRow } from "@/lib/types";

export default function CasesPage() {
  const [rows, setRows] = useState<CaseRow[]>([]);
  useEffect(() => {
    api<CaseRow[]>("/cases").then(setRows).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Vakalar</h2>
      <Card>
        {rows.length === 0 ? (
          <p className="text-sm text-slate-500">Vaka yok.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-1">Başlık</th>
                <th>Risk</th>
                <th>Durum</th>
                <th>Öğrenci</th>
                <th>PDR</th>
                <th>Açılış</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-2">
                    <Link href={`/pdr/vakalar/${c.id}`} className="underline">
                      {c.title}
                    </Link>
                  </td>
                  <td>
                    <RiskBadge level={c.riskLevel} />
                  </td>
                  <td>
                    <Badge>{LABELS.caseStatus[c.status]}</Badge>
                  </td>
                  <td>{c.studentCount}</td>
                  <td>{c.counselor.displayName}</td>
                  <td className="text-slate-500">{fmtDate(c.openedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
