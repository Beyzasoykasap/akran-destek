"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, fmtDate } from "@/components/ui";
import { api } from "@/lib/api";

type Survey = { id: string; title: string; class: { name: string }; questionCount: number; answerCount: number; closesAt: string | null; createdAt: string };

export default function SurveysPage() {
  const [rows, setRows] = useState<Survey[] | null>(null);
  useEffect(() => {
    api<Survey[]>("/pulse").then(setRows).catch(() => setRows([]));
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Nabız anketleri</h2>
        <Link href="/ogretmen/anketler/yeni">
          <Button>Yeni anket</Button>
        </Link>
      </div>
      <Card>
        {!rows ? (
          <p className="text-sm text-slate-500">Yükleniyor…</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-slate-500">Henüz anket yok. Sınıf iklimini ölçmek için 3-5 soruluk hızlı bir anket aç.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-1">Başlık</th>
                <th>Sınıf</th>
                <th>Soru</th>
                <th>Cevap</th>
                <th>Durum</th>
                <th>Açılış</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((s) => {
                const closed = !!s.closesAt && new Date(s.closesAt) < new Date();
                return (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-2">
                      <Link href={`/ogretmen/anketler/${s.id}`} className="underline">
                        {s.title}
                      </Link>
                    </td>
                    <td>{s.class.name}</td>
                    <td>{s.questionCount}</td>
                    <td>{s.answerCount}</td>
                    <td>
                      <Badge>{closed ? "Kapandı" : "Açık"}</Badge>
                    </td>
                    <td className="text-slate-500">{fmtDate(s.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
