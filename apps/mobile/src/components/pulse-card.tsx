import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { BarChart3, Check } from "lucide-react-native";
import { Btn, Card } from "@/components/ds";
import { api, post } from "@/lib/api";
import { colors, radius, space, text } from "@/lib/theme";

type Survey = { id: string; title: string; questions: { id: string; text: string; scale: number }[]; answered: boolean };

export function PulseCard() {
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [open, setOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      api<Survey[]>("/pulse")
        .then((s) => setSurvey(s.find((x) => !x.answered) ?? null))
        .catch(() => {});
    }, []),
  );

  if (!survey) return null;
  const complete = survey.questions.every((q) => answers[q.id]);

  async function submit() {
    setBusy(true);
    try {
      await post(`/pulse/${survey!.id}/answers`, { answers });
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <Card style={{ flexDirection: "row", alignItems: "center", gap: space[3], backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
        <Check size={24} color={colors.primary} strokeWidth={2.5} />
        <Text style={[text.onSoftStrong, { flex: 1 }]}>Teşekkürler, cevabın sınıf toplamına eklendi.</Text>
      </Card>
    );

  return (
    <Card style={{ gap: space[4] }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
        <View style={{ width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
          <BarChart3 size={24} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={text.primary}>Sınıf anketi</Text>
          <Text style={text.bodyLg}>{survey.title}</Text>
          <Text style={text.muted}>{survey.questions.length} soru · anonim · ~1 dk</Text>
        </View>
      </View>
      {!open ? (
        <Btn title="Cevapla" variant="secondary" onPress={() => setOpen(true)} />
      ) : (
        <View style={{ gap: space[5] }}>
          {survey.questions.map((q) => (
            <View key={q.id} style={{ gap: space[2] }}>
              <Text style={text.bodyStrong}>{q.text}</Text>
              <View style={{ flexDirection: "row", gap: space[2] }} accessibilityRole="radiogroup">
                {Array.from({ length: q.scale }, (_, i) => i + 1).map((v) => {
                  const sel = answers[q.id] === v;
                  return (
                    <Pressable
                      key={v}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: sel }}
                      onPress={() => setAnswers((a) => ({ ...a, [q.id]: v }))}
                      style={{ flex: 1, height: 48, borderRadius: radius.sm, borderWidth: 2, alignItems: "center", justifyContent: "center", borderColor: sel ? colors.primary : colors.fieldBorder, backgroundColor: sel ? colors.primarySoft : colors.surface }}
                    >
                      <Text style={[text.bodyStrong, sel && { color: colors.primaryText }]}>{v}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={[text.muted, { fontSize: 14 }]}>Hiç katılmıyorum</Text>
                <Text style={[text.muted, { fontSize: 14 }]}>Tamamen katılıyorum</Text>
              </View>
            </View>
          ))}
          <Btn title="Gönder" onPress={submit} loading={busy} disabled={!complete} />
        </View>
      )}
    </Card>
  );
}
