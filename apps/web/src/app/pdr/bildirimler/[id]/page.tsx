"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { LABELS, RISK_LEVELS, type RiskLevel } from "@akran/shared";
import { Badge, Button, Card, ErrorText, Field, inputCls, fmtDate } from "@/components/ui";
import { api, patch, post } from "@/lib/api";
import type { CaseDetail, ReportRow } from "@/lib/types";

export default function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [r, setR] = useState<ReportRow | null>(null);
  const [title, setTitle] = useState("");
  const [risk, setRisk] = useState<RiskLevel>("medium");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<ReportRow>(`/reports/${id}`)
      .then((row) => {
        setR(row);
        setTitle(`${row.class.name} ${LABELS.reportType[row.type].toLowerCase()}`);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  async function setStatus(status: ReportRow["status"]) {
    const updated = await patch<{ status: ReportRow["status"] }>(`/reports/${id}`, { status });
    setR((prev) => (prev ? { ...prev, status: updated.status } : prev));
  }

  async function openCase(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const students = r && !r.isAnonymous && r.reporter ? [{ studentId: r.reporter.id, role: "victim" as const }] : [];
      const c = await post<CaseDetail>("/cases", { reportId: id, title, riskLevel: risk, students });
      router.push(`/pdr/vakalar/${c.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (!r) return <ErrorText>{error}</ErrorText>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Bildirim</h2>
      <Card className="space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{r.class.name}</Badge>
          <Badge>{LABELS.reportType[r.type]}</Badge>
          <Badge>{LABELS.reportStatus[r.status]}</Badge>
          <Badge>{r.channel === "app" ? "Mobil" : "Web"}</Badge>
          <span className="ml-auto text-slate-400">{fmtDate(r.createdAt)}</span>
        </div>
        <p>
          <span className="text-slate-500">Bildiren: </span>
          {r.isAnonymous ? <span className="text-slate-400">Anonim — kimlik kaydedilmedi</span> : r.reporter?.displayName}
        </p>
        <p className="whitespace-pre-wrap rounded bg-slate-50 p-3">{r.description}</p>
        {r.status === "new" && (
          <Button variant="secondary" onClick={() => setStatus("in_review")}>
            İncelemeye al
          </Button>
        )}
      </Card>

      {r.status !== "case_opened" && r.status !== "closed" && (
        <Card>
          <p className="mb-3 font-medium">Vaka aç</p>
          <form onSubmit={openCase} className="space-y-3">
            <Field label="Vaka başlığı">
              <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} required />
            </Field>
            <Field label="Risk seviyesi">
              <select className={inputCls} value={risk} onChange={(e) => setRisk(e.target.value as RiskLevel)}>
                {RISK_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {LABELS.riskLevel[l]}
                  </option>
                ))}
              </select>
            </Field>
            {!r.isAnonymous && r.reporter && <p className="text-sm text-slate-500">{r.reporter.displayName} vakaya "mağdur" olarak eklenecek.</p>}
            <ErrorText>{error}</ErrorText>
            <div className="flex gap-2">
              <Button type="submit" disabled={busy}>
                Vaka aç
              </Button>
              <Button type="button" variant="secondary" onClick={() => setStatus("closed")}>
                Vaka açmadan kapat
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
