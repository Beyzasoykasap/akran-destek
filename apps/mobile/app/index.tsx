import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { LABELS } from "@akran/shared";
import { API_URL, api } from "@/lib/api";

export default function Index() {
  const [status, setStatus] = useState<string>("kontrol ediliyor…");

  useEffect(() => {
    api<{ ok: boolean; db: string }>("/health")
      .then((h) => setStatus(h.ok ? `çalışıyor · DB: ${h.db}` : "DB erişilemiyor"))
      .catch(() => setStatus(`erişilemiyor (${API_URL})`));
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Akran Destek</Text>
      <Text style={styles.sub}>
        {LABELS.role.student} / {LABELS.role.parent} uygulaması — Faz 0
      </Text>
      <Text style={styles.status}>API: {status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center", gap: 8 },
  title: { fontSize: 28, fontWeight: "600" },
  sub: { color: "#475569" },
  status: { marginTop: 16, fontSize: 14 },
});
