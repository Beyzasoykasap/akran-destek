"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CASE_STATUSES, CASE_STUDENT_ROLES, LABELS, RISK_LEVELS, type CaseStatus, type CaseStudentRole, type RiskLevel } from "@akran/shared";
import { Badge, Button, Card, ErrorText, Field, inputCls, RiskBadge, fmtDate } from "@/components/ui";
import { api, patch, post } from "@/lib/api";
import type { CaseDetail, StudentOption } from "@/lib/types";

export default function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [c, setC] = useState<CaseDetail | null>(null);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [note, setNote] = useState("");
  const [noteStudent, setNoteStudent] = useState("");
  const [addStudent, setAddStudent] = useState("");
  const [addRole, setAddRole] = useState<CaseStudentRole>("victim");

  useEffect(() => {
    api<CaseDetail>(`/cases/${id}`).then(setC).catch((e) => setError(e.message));
    api<StudentOption[]>("/school/students").then(setStudents).catch(() => {});
  }, [id]);

  async function run(fn: () => Promise<CaseDetail>) {
    setError(null);
    try {
      setC(await fn());
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (!c) return <ErrorText>{error}</ErrorText>;

  const inCase = new Set(c.students.map((s) => s.studentId));
  const candidates = students.filter((s) => !inCase.has(s.id));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-semibold">{c.title}</h2>
        <RiskBadge level={c.riskLevel} />
        <Badge>{LABELS.caseStatus[c.status]}</Badge>
        <span className="ml-auto text-sm text-slate-500">
          {c.counselor.displayName} · {fmtDate(c.openedAt)}
        </span>
      </div>
      <ErrorText>{error}</ErrorText>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-4 md:col-span-2">
          {c.report && (
            <Card className="text-sm">
              <p className="mb-1 font-medium">Kaynak bildirim</p>
              <p className="text-slate-500">
                {LABELS.reportType[c.report.type]} · {c.report.isAnonymous ? "Anonim" : "Kimlikli"} · {fmtDate(c.report.createdAt)}
              </p>
              <p className="mt-2 whitespace-pre-wrap rounded bg-slate-50 p-3">{c.report.description}</p>
            </Card>
          )}

          <Card>
            <p className="mb-2 font-medium">Görüşme notları</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(() => post<CaseDetail>(`/cases/${id}/notes`, { note, studentId: noteStudent || undefined })).then(() => setNote(""));
              }}
              className="mb-3 space-y-2"
            >
              <textarea className={inputCls} rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Not ekle…" required />
              <div className="flex gap-2">
                <select className={inputCls} value={noteStudent} onChange={(e) => setNoteStudent(e.target.value)}>
                  <option value="">Genel not</option>
                  {c.students.map((s) => (
                    <option key={s.studentId} value={s.studentId}>
                      {s.displayName} ile görüşme
                    </option>
                  ))}
                </select>
                <Button type="submit">Kaydet</Button>
              </div>
            </form>
            {c.notes.length === 0 ? (
              <p className="text-sm text-slate-500">Henüz not yok.</p>
            ) : (
              <ul className="divide-y text-sm">
                {c.notes.map((n) => {
                  const st = c.students.find((s) => s.studentId === n.studentId);
                  return (
                    <li key={n.id} className="py-2">
                      <p className="text-xs text-slate-500">
                        {n.author.displayName} · {fmtDate(n.createdAt)}
                        {st && <> · {st.displayName} ile görüşme</>}
                      </p>
                      <p className="whitespace-pre-wrap">{n.note}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            <p className="font-medium">Durum</p>
            <Field label="Risk seviyesi">
              <select
                className={inputCls}
                value={c.riskLevel}
                onChange={(e) => run(() => patch<CaseDetail>(`/cases/${id}`, { riskLevel: e.target.value as RiskLevel }))}
              >
                {RISK_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {LABELS.riskLevel[l]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Vaka durumu">
              <select
                className={inputCls}
                value={c.status}
                onChange={(e) => run(() => patch<CaseDetail>(`/cases/${id}`, { status: e.target.value as CaseStatus }))}
              >
                {CASE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {LABELS.caseStatus[s]}
                  </option>
                ))}
              </select>
            </Field>
          </Card>

          <Card className="text-sm">
            <p className="mb-2 font-medium">İlgili öğrenciler</p>
            <ul className="mb-3 space-y-1">
              {c.students.map((s) => (
                <li key={s.studentId} className="flex justify-between">
                  <span>
                    {s.displayName} <span className="text-slate-400">({s.className})</span>
                  </span>
                  <Badge>{LABELS.caseStudentRole[s.role]}</Badge>
                </li>
              ))}
              {c.students.length === 0 && <li className="text-slate-500">Henüz öğrenci eklenmedi.</li>}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!addStudent) return;
                run(() => post<CaseDetail>(`/cases/${id}/students`, { studentId: addStudent, role: addRole })).then(() => setAddStudent(""));
              }}
              className="space-y-2"
            >
              <select className={inputCls} value={addStudent} onChange={(e) => setAddStudent(e.target.value)}>
                <option value="">Öğrenci seç…</option>
                {candidates.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.className} · {s.displayName}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <select className={inputCls} value={addRole} onChange={(e) => setAddRole(e.target.value as CaseStudentRole)}>
                  {CASE_STUDENT_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {LABELS.caseStudentRole[r]}
                    </option>
                  ))}
                </select>
                <Button type="submit" variant="secondary" disabled={!addStudent}>
                  Ekle
                </Button>
              </div>
            </form>
          </Card>

          <Card className="text-sm">
            <p className="mb-2 font-medium">Takip hatırlatıcıları</p>
            <ul className="space-y-1">
              {c.followUps.map((f) => (
                <li key={f.id} className={`flex items-center justify-between ${f.done ? "text-slate-400 line-through" : ""}`}>
                  <span>
                    {fmtDate(f.dueAt)}
                    {f.note && <span className="text-slate-500"> · {f.note}</span>}
                  </span>
                  {!f.done && (
                    <button
                      className="text-xs underline"
                      onClick={async () => {
                        await patch(`/follow-ups/${f.id}`, { done: true });
                        setC(await api<CaseDetail>(`/cases/${id}`));
                      }}
                    >
                      Yapıldı
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
