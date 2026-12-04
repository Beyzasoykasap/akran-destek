import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { api } from "./api";

/** Okunmamış mesaj sayısı: 30 sn'de bir ve uygulama öne gelince */
export function useUnread(enabled = true) {
  const [n, setN] = useState(0);
  const load = useCallback(() => api<{ unread: number }>("/messages/unread").then((r) => setN(r.unread)).catch(() => {}), []);
  useEffect(() => {
    if (!enabled) return;
    void load();
    const t = setInterval(load, 30_000);
    const sub = AppState.addEventListener("change", (st) => st === "active" && void load());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [enabled, load]);
  return n;
}
