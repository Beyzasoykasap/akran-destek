import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Check, MessageCircle, X } from "lucide-react-native";
import { Btn, Card, Skeleton, WarnPanel } from "@/components/ds";
import { FlowBar, FlowScreen, IconBtn } from "@/components/shell";
import { api } from "@/lib/api";
import type { Guide, GuideSection } from "@/lib/parent";
import { colors, radius, space, text } from "@/lib/theme";

function Section({ s }: { s: GuideSection }) {
  if (s.kind === "bullets")
    return (
      <View style={{ gap: space[2] }}>
        <Text style={text.title}>{s.title}</Text>
        {s.items.map((i) => (
          <View key={i} style={{ flexDirection: "row", gap: space[2], paddingLeft: space[2] }}>
            <Text style={text.body}>•</Text>
            <Text style={[text.body, { flex: 1 }]}>{i}</Text>
          </View>
        ))}
      </View>
    );
  const isDo = s.kind === "do";
  return (
    <Card style={isDo ? { gap: space[2], backgroundColor: colors.primarySoft, borderColor: colors.primarySoft } : { gap: space[2] }}>
      <Text style={[text.title, isDo && { color: colors.primaryText }]}>{s.title}</Text>
      {s.items.map((i) => (
        <View key={i} style={{ flexDirection: "row", alignItems: "flex-start", gap: space[2] }}>
          {isDo ? <Check size={18} color={colors.primary} strokeWidth={2.5} style={{ marginTop: 3 }} /> : <X size={18} color={colors.ink} strokeWidth={2.5} style={{ marginTop: 3 }} />}
          <Text style={[isDo ? text.onSoft : text.body, { flex: 1 }]}>{i}</Text>
        </View>
      ))}
    </Card>
  );
}

export default function GuideDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [g, setG] = useState<Guide | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api<Guide>(`/content/${id}`).then(setG).catch((e) => setError((e as Error).message));
  }, [id]);

  return (
    <FlowScreen
      bar={<FlowBar left={<IconBtn icon={ArrowLeft} label="Rehberler" onPress={() => router.back()} showLabel />} />}
      footer={g ? <Btn title="PDR uzmanına yaz" icon={MessageCircle} onPress={() => router.push("/(veli)/mesajlar")} /> : undefined}
    >
      {error ? (
        <WarnPanel title="Rehber yüklenemedi" sub={error} />
      ) : !g ? (
        <View style={{ gap: space[4] }}>
          <Skeleton height={40} width="75%" />
          <Skeleton height={160} style={{ borderRadius: radius.md }} />
        </View>
      ) : (
        <View style={{ gap: space[5] }}>
          <Text style={text.display}>{g.title}</Text>
          {g.body.intro ? <Text style={text.muted}>{g.body.intro}</Text> : null}
          {g.body.sections.map((s) => (
            <Section key={s.title} s={s} />
          ))}
        </View>
      )}
    </FlowScreen>
  );
}
