"use client";

import { useEffect, useState } from "react";
import { Chat } from "@/components/chat";
import { Card, fmtDate } from "@/components/ui";
import { api } from "@/lib/api";

type Thread = { parentId: string; displayName: string; lastBody: string; lastAt: string; unread: number };

export default function CounselorMessages() {
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    api<Thread[]>("/messages/threads").then((t) => {
      setThreads(t);
      setActive((a) => a ?? t[0]?.parentId ?? null);
    });
  }, [active]);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Veli mesajları</h2>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-0 md:col-span-1">
          {!threads ? (
            <p className="p-4 text-sm text-slate-500">Yükleniyor…</p>
          ) : threads.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">Henüz veli mesajı yok.</p>
          ) : (
            <ul className="divide-y">
              {threads.map((t) => (
                <li key={t.parentId}>
                  <button onClick={() => setActive(t.parentId)} className={`w-full px-4 py-3 text-left hover:bg-slate-50 ${active === t.parentId ? "bg-slate-100" : ""}`}>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{t.displayName}</p>
                      {t.unread > 0 && <span className="rounded-full bg-slate-900 px-2 py-0.5 text-xs text-white">{t.unread}</span>}
                    </div>
                    <p className="truncate text-sm text-slate-500">{t.lastBody}</p>
                    <p className="text-xs text-slate-400">{fmtDate(t.lastAt)}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="flex h-[70vh] flex-col md:col-span-2">
          {active ? <Chat key={active} withId={active} emptyTitle="Mesaj yok" emptyText="Bu veliyle henüz yazışma yok." /> : <p className="text-sm text-slate-500">Bir sohbet seçin.</p>}
        </Card>
      </div>
    </div>
  );
}
