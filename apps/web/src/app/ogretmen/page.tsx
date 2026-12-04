"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { api } from "@/lib/api";

type Guide = { id: string; title: string; summary: string | null; durationMin: number; body: { duration?: string; materials?: string[]; steps?: string[] } };
type Plan = { id: string; title: string; summary: string | null; body: { week: number; objectives: string[]; activities: string[] } };

export default function TeacherHome() {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    api<Guide[]>("/content?kind=teacher_guide").then(setGuides).catch(() => {});
    api<Plan[]>("/content?kind=lesson_plan").then(setPlans).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Etkinlik rehberleri</h2>
        {guides.map((g) => (
          <Card key={g.id}>
            <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(open === g.id ? null : g.id)}>
              <div>
                <p className="font-medium">{g.title}</p>
                <p className="text-sm text-slate-500">
                  {g.summary} · {g.body.duration ?? `${g.durationMin} dk`}
                </p>
              </div>
              <span className="text-slate-400">{open === g.id ? "−" : "+"}</span>
            </button>
            {open === g.id && (
              <div className="mt-3 space-y-2 border-t pt-3 text-sm">
                {g.body.materials && (
                  <p>
                    <span className="text-slate-500">Malzeme:</span> {g.body.materials.join(", ")}
                  </p>
                )}
                <ol className="list-decimal space-y-1 pl-5">{g.body.steps?.map((s) => <li key={s}>{s}</li>)}</ol>
              </div>
            )}
          </Card>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Haftalık ders planları</h2>
        {plans.map((p) => (
          <Card key={p.id}>
            <p className="font-medium">{p.title}</p>
            <p className="text-sm text-slate-500">{p.summary}</p>
            <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
              <div>
                <p className="mb-1 font-medium">Kazanımlar</p>
                <ul className="list-disc space-y-1 pl-5">{p.body.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
              </div>
              <div>
                <p className="mb-1 font-medium">Akış</p>
                <ul className="list-disc space-y-1 pl-5">{p.body.activities.map((a) => <li key={a}>{a}</li>)}</ul>
              </div>
            </div>
          </Card>
        ))}
      </section>
    </div>
  );
}
