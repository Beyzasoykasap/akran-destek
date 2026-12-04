import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Image as ImageIcon, X } from "lucide-react-native";
import { BigCircle, Btn, Input, Progress } from "@/components/ds";
import { Scene } from "@/components/scene";
import { FlowBar, FlowScreen, IconBtn } from "@/components/shell";
import { saveProgress, type ContentDetail, type StoryBody } from "@/lib/content";
import { colors, radius, space, text } from "@/lib/theme";

type Phase = "read" | "questions" | "done";

function BackSquare({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel="Geri"
      style={{ width: 56, height: 56, borderRadius: radius.md, borderWidth: 2, borderColor: disabled ? colors.line : colors.primary, alignItems: "center", justifyContent: "center" }}
    >
      <ArrowLeft size={24} color={disabled ? colors.line : colors.primary} />
    </Pressable>
  );
}

export function StoryPlayer({ item, nextId }: { item: ContentDetail; nextId?: string }) {
  const body = item.body as StoryBody;
  const total = body.pages.length;
  const router = useRouter();
  const startPage = item.progress?.completed ? 0 : Math.min(item.progress?.position ?? 0, total - 1);
  const [page, setPage] = useState(startPage);
  const [phase, setPhase] = useState<Phase>("read");
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const c = (item.progress?.choices ?? {}) as Record<string, string>;
    return Object.fromEntries(body.questions.map((q) => [q.id, c[q.id] ?? ""]));
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (phase === "read" && page > 0 && !item.progress?.completed) void saveProgress(item.id, page).catch(() => {});
  }, [page, phase, item.id, item.progress?.completed]);

  const close = () => router.replace("/hikayeler");

  async function finish() {
    setBusy(true);
    try {
      await saveProgress(item.id, total, true, answers);
      setPhase("done");
    } finally {
      setBusy(false);
    }
  }

  if (phase === "done")
    return (
      <FlowScreen
        footer={
          <>
            {nextId && <Btn title="Sıradaki hikâye" icon={ArrowRight} onPress={() => router.replace(`/icerik/${nextId}`)} />}
            <Btn title="Hikâyelere dön" variant="secondary" onPress={close} />
          </>
        }
      >
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space[4], paddingVertical: space[12] }}>
          <BigCircle icon={Check} />
          <Text style={text.display}>Hikâyeyi bitirdin</Text>
          <Text style={[text.muted, { textAlign: "center" }]}>Düşündüğün için teşekkürler. Başkasının yerine geçmek, anlamanın ilk adımı.</Text>
        </View>
      </FlowScreen>
    );

  if (phase === "questions")
    return (
      <FlowScreen
        bar={
          <FlowBar left={<IconBtn icon={X} label="Kapat" onPress={close} />}>
            <Progress value={total} total={total} />
          </FlowBar>
        }
        footer={
          <View style={{ flexDirection: "row", gap: space[3] }}>
            <BackSquare onPress={() => setPhase("read")} />
            <Btn title="Bitir" icon={CheckCircle2} onPress={finish} loading={busy} style={{ flex: 1 }} />
          </View>
        }
      >
        <View style={{ gap: space[6] }}>
          <View>
            <Text style={text.display}>Biraz düşünelim</Text>
            <Text style={[text.muted, { marginTop: 4 }]}>İstediğin kadar yazabilirsin. Doğru ya da yanlış yok.</Text>
          </View>
          {body.questions.map((q) => (
            <View key={q.id} style={{ gap: space[2] }}>
              <Text style={text.bodyStrong}>{q.text}</Text>
              <Input multiline value={answers[q.id]} onChangeText={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} placeholder="Aklına gelenleri yaz." style={{ minHeight: 96 }} />
            </View>
          ))}
        </View>
      </FlowScreen>
    );

  const p = body.pages[page];
  const last = page === total - 1;
  return (
    <FlowScreen
      bar={
        <FlowBar left={<IconBtn icon={X} label="Kapat" onPress={close} />}>
          <Progress value={page + 1} total={total} />
        </FlowBar>
      }
      footer={
        <View style={{ flexDirection: "row", gap: space[3] }}>
          <BackSquare onPress={() => setPage((x) => x - 1)} disabled={page === 0} />
          <Btn title={last ? "Sorulara geç" : "İleri"} icon={ArrowRight} onPress={() => (last ? setPhase("questions") : setPage((x) => x + 1))} style={{ flex: 1 }} />
        </View>
      }
    >
      <View style={{ gap: space[6] }}>
        {p.scene ? (
          <View style={{ height: 176, borderRadius: radius.md, overflow: "hidden" }}>
            <Scene id={p.scene} />
          </View>
        ) : (
          <View style={{ height: 176, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center", gap: space[2] }}>
            <ImageIcon size={32} color={colors.primaryText} strokeWidth={1.5} />
            <Text style={text.onSoft}>{p.imageHint ?? "Görsel alanı"}</Text>
          </View>
        )}
        <Text style={[text.body, { fontSize: 18, lineHeight: 28 }]}>{p.text}</Text>
      </View>
    </FlowScreen>
  );
}
