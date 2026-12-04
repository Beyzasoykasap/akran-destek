import { useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Check, Lightbulb, RotateCcw, X } from "lucide-react-native";
import { BigCircle, Btn, Card, ChoiceRow, Chip, Progress } from "@/components/ds";
import { FlowBar, FlowScreen, IconBtn } from "@/components/shell";
import { saveProgress, type ContentDetail, type ScenarioBody } from "@/lib/content";
import { colors, radius, space, text } from "@/lib/theme";

export function ScenarioPlayer({ item }: { item: ContentDetail }) {
  const body = item.body as ScenarioBody;
  const start = body.nodes[body.start];
  const total = start.choices?.length ?? 0;
  const router = useRouter();

  const [tried, setTried] = useState<string[]>(() => ((item.progress?.choices?.tried as string[]) ?? []).filter((t) => body.nodes[t]));
  const [current, setCurrent] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => router.replace("/senaryolar");

  async function choose(next: string) {
    setCurrent(next);
    const t = tried.includes(next) ? tried : [...tried, next];
    setTried(t);
    await saveProgress(item.id, t.length, false, { tried: t }).catch(() => {});
  }

  async function finish() {
    setBusy(true);
    try {
      await saveProgress(item.id, tried.length, true, { tried });
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <FlowScreen
        footer={
          <>
            <Btn title="Senaryolara dön" onPress={close} />
            {tried.length < total && (
              <Btn
                title="Başa dön ve farklı seç"
                variant="secondary"
                icon={RotateCcw}
                onPress={() => {
                  setDone(false);
                  setCurrent(null);
                }}
              />
            )}
          </>
        }
      >
        <View style={{ alignItems: "center", justifyContent: "center", gap: space[4], paddingVertical: space[12] }}>
          <BigCircle icon={Check} />
          <Text style={text.display}>Senaryoyu tamamladın</Text>
          <Text style={[text.muted, { textAlign: "center" }]}>
            {tried.length}/{total} yolu denedin. Her seçimin bir sonucu var; bunu fark etmek önemli.
          </Text>
        </View>
      </FlowScreen>
    );

  if (current) {
    const node = body.nodes[current];
    const label = start.choices?.find((c) => c.next === current)?.text;
    return (
      <FlowScreen
        bar={
          <FlowBar left={<IconBtn icon={X} label="Kapat" onPress={close} />}>
            <Progress value={tried.length} total={total} />
          </FlowBar>
        }
        footer={
          <>
            <Btn title="Bitir" onPress={finish} loading={busy} />
            <Btn title="Başa dön ve farklı seç" variant="ghost" icon={RotateCcw} onPress={() => setCurrent(null)} />
          </>
        }
      >
        <View style={{ gap: space[6] }}>
          <View>
            <Text style={text.muted}>Seçimin</Text>
            <Text style={text.title}>{label}</Text>
          </View>
          <Text style={[text.body, { fontSize: 18, lineHeight: 28 }]}>{node.text}</Text>
          {node.lesson && (
            <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft, gap: space[2] }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: space[2] }}>
                <Lightbulb size={20} color={colors.primaryText} />
                <Text style={text.onSoftStrong}>Ne öğrendik?</Text>
              </View>
              <Text style={text.onSoft}>{node.lesson}</Text>
            </Card>
          )}
          <View style={{ flexDirection: "row", alignItems: "center", gap: space[2] }}>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {start.choices?.map((c) => (
                <View key={c.next} style={{ width: 10, height: 10, borderRadius: radius.pill, backgroundColor: tried.includes(c.next) ? colors.primary : "transparent", borderWidth: tried.includes(c.next) ? 0 : 1, borderColor: colors.fieldBorder }} />
              ))}
            </View>
            <Text style={text.muted}>
              {tried.length}/{total} yol denendi
            </Text>
          </View>
        </View>
      </FlowScreen>
    );
  }

  return (
    <FlowScreen
      bar={
        <FlowBar left={<IconBtn icon={X} label="Kapat" onPress={close} />}>
          <Progress value={tried.length} total={total} />
        </FlowBar>
      }
    >
      <View style={{ gap: space[6] }}>
        <Chip>{`Senaryo · ${item.title}`}</Chip>
        <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
          <Text style={[text.onSoft, { fontSize: 18, lineHeight: 28 }]}>{start.text}</Text>
        </Card>
        <View style={{ gap: space[3] }}>
          {start.choices?.map((c) => (
            <ChoiceRow key={c.next} title={c.text} onPress={() => choose(c.next)} />
          ))}
        </View>
      </View>
    </FlowScreen>
  );
}
