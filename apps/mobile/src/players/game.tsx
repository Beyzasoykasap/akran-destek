import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Check, RotateCcw, Smile, X } from "lucide-react-native";
import { BigCircle, Btn, Progress } from "@/components/ds";
import { FlowBar, FlowScreen, IconBtn } from "@/components/shell";
import { saveProgress, type ContentDetail, type GameBody } from "@/lib/content";
import { colors, radius, space, text } from "@/lib/theme";

function shuffle<T>(arr: T[], seed: number) {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Tone = "idle" | "picked" | "matched" | "wrong";
const toneStyle: Record<Tone, { bg: string; border: string; fg: string }> = {
  idle: { bg: colors.surface, border: colors.fieldBorder, fg: colors.ink },
  picked: { bg: colors.accentSoft, border: colors.accent, fg: colors.ink },
  matched: { bg: colors.primarySoft, border: colors.primary, fg: colors.primaryText },
  wrong: { bg: colors.accentSoft, border: colors.accent, fg: colors.ink },
};

function Tile({ label, tone, strong, disabled, onPress }: { label: string; tone: Tone; strong?: boolean; disabled?: boolean; onPress: () => void }) {
  const t = toneStyle[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        minHeight: 72,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: space[2],
        padding: space[3],
        borderRadius: radius.md,
        borderWidth: 2,
        borderColor: t.border,
        backgroundColor: pressed && tone === "idle" ? colors.bg : t.bg,
        opacity: disabled && tone === "idle" ? 0.6 : 1,
      })}
    >
      <Text style={[strong ? text.bodyStrong : text.body, { color: t.fg, flex: 1 }]}>{label}</Text>
      {tone === "matched" && <Check size={20} color={colors.primary} strokeWidth={2.5} />}
    </Pressable>
  );
}

export function GamePlayer({ item }: { item: ContentDetail }) {
  const body = item.body as GameBody;
  const total = body.pairs.length;
  const router = useRouter();

  const [seed, setSeed] = useState(7);
  const feelings = useMemo(() => shuffle(body.pairs.map((p) => p.feeling), seed), [body.pairs, seed]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => router.replace("/oyunlar");

  function pickFeeling(f: string) {
    if (picked === null) return;
    if (body.pairs[picked].feeling === f) {
      const m = new Set(matched).add(picked);
      setMatched(m);
      setPicked(null);
      setWrong(null);
      void saveProgress(item.id, m.size).catch(() => {});
      if (m.size === total) {
        setBusy(true);
        saveProgress(item.id, total, true)
          .then(() => setDone(true))
          .finally(() => setBusy(false));
      }
    } else {
      setWrong(f);
      setTimeout(() => setWrong(null), 1200);
    }
  }

  function restart() {
    setMatched(new Set());
    setPicked(null);
    setWrong(null);
    setDone(false);
    setSeed((s) => s + 1);
  }

  if (done)
    return (
      <FlowScreen
        footer={
          <>
            <Btn title="Ana sayfaya dön" onPress={() => router.replace("/")} />
            <Btn title="Tekrar oyna" variant="secondary" icon={RotateCcw} onPress={restart} />
          </>
        }
      >
        <View style={{ alignItems: "center", justifyContent: "center", gap: space[4], paddingVertical: space[12] }}>
          <BigCircle icon={Smile} />
          <Text style={[text.display, { textAlign: "center" }]}>{total} eşleştirmeyi tamamladın</Text>
          <Text style={[text.muted, { textAlign: "center" }]}>Aynı durumda herkes aynı şeyi hissetmeyebilir. Hislerini fark etmek, başkasını anlamanın ilk adımıdır.</Text>
        </View>
      </FlowScreen>
    );

  return (
    <FlowScreen
      bar={
        <FlowBar left={<IconBtn icon={X} label="Kapat" onPress={close} />}>
          <Progress value={matched.size} total={total} />
        </FlowBar>
      }
    >
      <View style={{ gap: space[6] }}>
        <View>
          <Text style={text.display}>Duyguyu eşleştir</Text>
          <Text style={[text.muted, { marginTop: 4 }]}>{body.intro ?? "Önce bir durum, sonra ona uyan duyguyu seç."}</Text>
        </View>
        {wrong && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: space[2], padding: space[3], borderRadius: radius.md, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.accentSoft }}>
            <RotateCcw size={20} color={colors.ink} />
            <Text style={text.bodyStrong}>Tam olmadı. Bir daha düşün.</Text>
          </View>
        )}
        <View style={{ flexDirection: "row", gap: space[3] }}>
          <View style={{ flex: 1, gap: space[3] }}>
            {body.pairs.map((p, i) => (
              <Tile key={i} label={p.situation} tone={matched.has(i) ? "matched" : picked === i ? "picked" : "idle"} disabled={matched.has(i) || busy} onPress={() => setPicked(i)} />
            ))}
          </View>
          <View style={{ flex: 1, gap: space[3] }}>
            {feelings.map((f) => {
              const idx = body.pairs.findIndex((p) => p.feeling === f);
              const isMatched = matched.has(idx);
              return <Tile key={f} label={f} strong tone={isMatched ? "matched" : wrong === f ? "wrong" : "idle"} disabled={isMatched || picked === null || busy} onPress={() => pickFeeling(f)} />;
            })}
          </View>
        </View>
      </View>
    </FlowScreen>
  );
}
