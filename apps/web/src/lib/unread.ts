"use client";

import { useEffect, useState } from "react";
import { API_URL, api, loadAuth } from "./api";

/** Okunmamış mesaj sayısı; SSE ile anında, yedek olarak 60 sn'de bir yenilenir */
export function useUnread(enabled = true) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const load = () => api<{ unread: number }>("/messages/unread").then((r) => setN(r.unread)).catch(() => {});
    void load();
    const token = loadAuth()?.accessToken;
    let es: EventSource | null = null;
    if (token && typeof EventSource !== "undefined") {
      es = new EventSource(`${API_URL}/messages/stream?token=${encodeURIComponent(token)}`);
      es.addEventListener("message", () => void load());
    }
    const t = setInterval(load, 60_000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      es?.close();
      window.removeEventListener("focus", onFocus);
    };
  }, [enabled]);
  return n;
}
