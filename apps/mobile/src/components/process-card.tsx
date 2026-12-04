import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Check, MessageCircle } from "lucide-react-native";
import { Card, Chip } from "@/components/ds";
import type { Child } from "@/lib/parent";
import { colors, radius, space, text } from "@/lib/theme";

export function ProcessCard({ steps, child }: { steps: string[]; child: Child | null }) {
  const router = useRouter();
  const p = child?.process;
  return (
    <Card style={{ gap: space[4] }}>
      <View>
        <Text style={text.title}>Okulun izlediği süreç</Text>
        {p?.active ? (
          <Text style={[text.muted, { marginTop: 4 }]}>
            <Text style={text.bodyStrong}>Süreç devam ediyor.</Text> Aşama: {p.label}.
          </Text>
        ) : (
          <Text style={[text.muted, { marginTop: 4 }]}>Şu an çocuğunuzla ilgili açık bir süreç yok.</Text>
        )}
      </View>
      <View style={{ gap: space[3] }}>
        {steps.map((s, i) => {
          const n = i + 1;
          const done = !!p?.active && n < p.step;
          const now = !!p?.active && n === p.step;
          return (
            <View key={s} style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: radius.pill,
                  borderWidth: 2,
                  alignItems: "center",
                  justifyContent: "center",
                  borderColor: done || now ? colors.primary : colors.fieldBorder,
                  backgroundColor: done ? colors.primarySoft : now ? colors.primary : "transparent",
                }}
              >
                {done ? <Check size={16} color={colors.primary} strokeWidth={3} /> : <Text style={[text.bodyStrong, { color: now ? "#fff" : colors.ink2 }]}>{n}</Text>}
              </View>
              <Text style={now ? text.bodyStrong : text.muted}>{s}</Text>
              {now && <Chip>Şu an</Chip>}
            </View>
          );
        })}
      </View>
      <Text style={text.muted}>{p?.active ? "Ayrıntılar gizlidir. Sorularınız için PDR uzmanına yazabilirsiniz." : "Bir bildirim olursa okul bu adımları izler."}</Text>
      {p?.active && (
        <Pressable onPress={() => router.push("/(veli)/mesajlar")} style={{ height: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space[2] }}>
          <MessageCircle size={20} color={colors.primary} />
          <Text style={text.primary}>PDR uzmanına yaz</Text>
        </Pressable>
      )}
    </Card>
  );
}
