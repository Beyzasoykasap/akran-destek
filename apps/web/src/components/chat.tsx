"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCheck, MessageCircle, Send } from "lucide-react";
import { API_URL, api, loadAuth, post } from "@/lib/api";
import type { Message, Thread } from "@/lib/parent";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

function dayLabel(d: Date) {
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Bugün";
  if (d.toDateString() === y.toDateString()) return "Dün";
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
}
const timeLabel = (d: string) => new Date(d).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });

/**
 * Tek sohbet. `withId` verilirse PDR tarafı (?with=parentId), verilmezse veli tarafı.
 * 10 sn'de bir yeniler (prototip için yeterli; websocket yok).
 */
export function Chat({ withId, emptyTitle = "Henüz mesaj yok", emptyText = "Sorularınız için okulun PDR uzmanına yazabilirsiniz.", subtitle }: { withId?: string; emptyTitle?: string; emptyText?: string; subtitle?: string }) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const load = useCallback(() => api<Thread>(`/messages${withId ? `?with=${withId}` : ""}`).then(setThread).catch(() => {}), [withId]);

  useEffect(() => {
    void load();
    // SSE: karşı taraftan mesaj gelince anında ekle; bağlantı yoksa 30 sn'de bir yenile
    const token = loadAuth()?.accessToken;
    let es: EventSource | null = null;
    if (token && typeof EventSource !== "undefined") {
      es = new EventSource(`${API_URL}/messages/stream?token=${encodeURIComponent(token)}`);
      es.addEventListener("message", (e) => {
        const m = JSON.parse((e as MessageEvent).data) as Message & { fromUserId: string };
        setThread((t) => {
          if (!t || !t.with || m.fromUserId !== t.with.id || t.messages.some((x) => x.id === m.id)) return t;
          return { ...t, messages: [...t.messages, m] };
        });
        void load(); // okundu işaretle ve senkronla
      });
    }
    const t = setInterval(load, 30_000);
    return () => {
      clearInterval(t);
      es?.close();
    };
  }, [load]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    try {
      const m = await post<Message>("/messages", { body, toUserId: withId });
      setThread((t) => (t ? { ...t, messages: [...t.messages, m] } : t));
      setText("");
    } finally {
      setBusy(false);
    }
  }

  const other = thread?.with;
  let lastDay = "";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {other && (
        <div className="flex items-center gap-3 border-b border-line pb-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-pill bg-primary-soft text-body font-semibold text-primary-text">{other.displayName[0]}</span>
          <div>
            <p className="text-body font-semibold text-ink">{other.role === "counselor" ? "PDR uzmanı" : other.displayName}</p>
            <p className="text-body text-ink-2">{subtitle ?? (other.role === "counselor" ? other.displayName : "Veli")}</p>
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto py-4">
        {thread && thread.messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-pill bg-primary-soft text-primary">
              <MessageCircle className="h-7 w-7" />
            </span>
            <p className="text-title text-ink">{emptyTitle}</p>
            <p className="max-w-xs text-body text-ink-2">{emptyText}</p>
          </div>
        ) : (
          thread?.messages.map((m) => {
            const d = dayLabel(new Date(m.createdAt));
            const showDay = d !== lastDay;
            lastDay = d;
            return (
              <div key={m.id} className="flex flex-col gap-1">
                {showDay && <p className="my-2 text-center text-body text-ink-2">{d}</p>}
                <div className={cx("max-w-[80%] rounded-md px-4 py-3 text-body", m.mine ? "self-end bg-primary text-white" : "self-start border border-line bg-surface text-ink")}>{m.body}</div>
                <p className={cx("flex items-center gap-1 text-[14px] text-ink-2", m.mine ? "self-end" : "self-start")}>
                  {timeLabel(m.createdAt)}
                  {m.mine && m.readAt && (
                    <>
                      · Okundu <CheckCheck className="h-4 w-4 text-primary" />
                    </>
                  )}
                </p>
              </div>
            );
          })
        )}
        <div ref={bottom} />
      </div>

      <form onSubmit={send} className="flex items-center gap-2 border-t border-line pt-3">
        <input
          className="h-12 flex-1 rounded-sm border-2 border-field bg-surface px-4 text-body text-ink placeholder:text-placeholder focus:border-primary"
          placeholder="Mesajınızı yazın"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!other || busy}
          maxLength={2000}
        />
        <button type="submit" disabled={!text.trim() || busy} aria-label="Gönder" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-pill bg-primary text-white hover:bg-primary-dark disabled:bg-line">
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
