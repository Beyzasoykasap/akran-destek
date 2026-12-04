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
      <h2 className="text-title">Veli mesajları</h2>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-0 md:col-span-1">
          {!threads ? (
            <p className="p-4 text-body text-ink-2">Yükleniyor…</p>
          ) : threads.length === 0 ? (
            <p className="p-4 text-body text-ink-2">Henüz veli mesajı yok.</p>
          ) : (
            <ul className="divide-y divide-line divide-line">
              {threads.map((t) => (
                <li key={t.parentId}>
                  <button onClick={() => setActive(t.parentId)} className={`w-full px-4 py-3 text-left hover:bg-bg ${active === t.parentId ? "bg-primary-soft" : ""}`}>
                    <div className="flex items-center justify-between">
                      <p className="text-body font-medium">{t.displayName}</p>
                      {t.unread > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-[14px] text-white">{t.unread}</span>}
                    </div>
                    <p className="truncate text-body text-ink-2">{t.lastBody}</p>
                    <p className="text-[14px] text-ink-2">{fmtDate(t.lastAt)}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="flex h-[70vh] flex-col md:col-span-2">
          {active ? <Chat key={active} withId={active} emptyTitle="Mesaj yok" emptyText="Bu veliyle henüz yazışma yok." /> : <p className="text-body text-ink-2">Bir sohbet seçin.</p>}
        </Card>
      </div>
    </div>
  );
}
