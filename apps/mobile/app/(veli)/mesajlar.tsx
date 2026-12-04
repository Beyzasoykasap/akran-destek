import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { CheckCheck, MessageCircle, Send } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Input } from "@/components/ds";
import { api, post } from "@/lib/api";
import type { Message, Thread } from "@/lib/parent";
import { colors, radius, space, text } from "@/lib/theme";

const timeLabel = (d: string) => new Date(d).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
function dayLabel(d: Date) {
  const t = new Date();
  const y = new Date();
  y.setDate(t.getDate() - 1);
  if (d.toDateString() === t.toDateString()) return "Bugün";
  if (d.toDateString() === y.toDateString()) return "Dün";
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
}

export default function Messages() {
  const insets = useSafeAreaInsets();
  const [thread, setThread] = useState<Thread | null>(null);
  const [textVal, setTextVal] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<FlatList<Message>>(null);

  const load = useCallback(() => api<Thread>("/messages").then(setThread).catch(() => {}), []);
  useFocusEffect(
    useCallback(() => {
      void load();
      const t = setInterval(load, 10_000);
      return () => clearInterval(t);
    }, [load]),
  );
  useEffect(() => {
    if (thread?.messages.length) setTimeout(() => list.current?.scrollToEnd({ animated: false }), 50);
  }, [thread?.messages.length]);

  async function send() {
    const body = textVal.trim();
    if (!body) return;
    setBusy(true);
    try {
      const m = await post<Message>("/messages", { body });
      setThread((t) => (t ? { ...t, messages: [...t.messages, m] } : t));
      setTextVal("");
    } finally {
      setBusy(false);
    }
  }

  const other = thread?.with;
  const msgs = thread?.messages ?? [];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={0}>
      <View style={{ paddingTop: insets.top + space[2], paddingHorizontal: space[5], paddingBottom: space[3], borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", gap: space[3] }}>
        <View style={{ width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
          <Text style={text.onSoftStrong}>{other?.displayName?.[0] ?? "P"}</Text>
        </View>
        <View>
          <Text style={text.bodyStrong}>PDR uzmanı</Text>
          <Text style={text.muted}>{other?.displayName ?? "Okul"}</Text>
        </View>
      </View>

      <FlatList
        ref={list}
        data={msgs}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: space[5], gap: space[2], flexGrow: 1 }}
        ListEmptyComponent={
          thread ? (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space[3] }}>
              <View style={{ width: 64, height: 64, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
                <MessageCircle size={28} color={colors.primary} />
              </View>
              <Text style={text.title}>Henüz mesaj yok</Text>
              <Text style={[text.muted, { textAlign: "center", maxWidth: 260 }]}>Sorularınız için okulun PDR uzmanına yazabilirsiniz.</Text>
            </View>
          ) : undefined
        }
        renderItem={({ item: m, index }) => {
          const d = dayLabel(new Date(m.createdAt));
          const prev = index > 0 ? dayLabel(new Date(msgs[index - 1].createdAt)) : null;
          return (
            <View style={{ gap: 4, alignItems: m.mine ? "flex-end" : "flex-start" }}>
              {d !== prev && <Text style={[text.muted, { alignSelf: "center", marginVertical: space[2] }]}>{d}</Text>}
              <View style={{ maxWidth: "80%", paddingHorizontal: space[4], paddingVertical: space[3], borderRadius: radius.md, backgroundColor: m.mine ? colors.primary : colors.surface, borderWidth: m.mine ? 0 : 1, borderColor: colors.line }}>
                <Text style={[text.body, m.mine && { color: "#fff" }]}>{m.body}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Text style={[text.muted, { fontSize: 14 }]}>{timeLabel(m.createdAt)}</Text>
                {m.mine && m.readAt ? (
                  <>
                    <Text style={[text.muted, { fontSize: 14 }]}>· Okundu</Text>
                    <CheckCheck size={16} color={colors.primary} />
                  </>
                ) : null}
              </View>
            </View>
          );
        }}
      />

      <View style={{ flexDirection: "row", alignItems: "center", gap: space[2], paddingHorizontal: space[5], paddingTop: space[3], paddingBottom: space[3], borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg }}>
        <Input value={textVal} onChangeText={setTextVal} placeholder="Mesajınızı yazın" style={{ flex: 1, height: 48 }} editable={!!other && !busy} maxLength={2000} />
        <Pressable onPress={send} disabled={!textVal.trim() || busy} accessibilityLabel="Gönder" style={({ pressed }) => ({ width: 48, height: 48, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", backgroundColor: !textVal.trim() || busy ? colors.line : pressed ? colors.primaryDark : colors.primary })}>
          <Send size={20} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
