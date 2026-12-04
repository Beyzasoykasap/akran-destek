import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { BookOpen, ChevronRight, Clock, Smile, Split, type LucideIcon } from "lucide-react-native";
import { Card, IconBox, Pill, Progress } from "@/components/ds";
import { KIND_META, type ContentListItem, type StudentKind } from "@/lib/content";
import { colors, space, text } from "@/lib/theme";

export const KIND_ICON: Record<StudentKind, LucideIcon> = { story: BookOpen, scenario: Split, game: Smile };

export function CategoryCard({ kind, done, total }: { kind: StudentKind; done: number; total: number }) {
  const router = useRouter();
  const m = KIND_META[kind];
  return (
    <Pressable onPress={() => router.push(m.href as never)} style={({ pressed }) => pressed && { opacity: 0.85 }}>
      <Card style={{ gap: space[3] }}>
        <View style={s.row}>
          <IconBox icon={KIND_ICON[kind]} />
          <View style={{ flex: 1 }}>
            <Text style={text.title}>{m.label}</Text>
            <Text style={text.muted}>{m.tagline}</Text>
          </View>
          <ChevronRight size={24} color={colors.ink} />
        </View>
        <Progress value={done} total={total} label={`${done}/${total} tamamlandı`} />
      </Card>
    </Pressable>
  );
}

export function ContentRow({ item, showKind }: { item: ContentListItem; showKind?: boolean }) {
  const router = useRouter();
  const kind = item.kind as StudentKind;
  const Icon = KIND_ICON[kind];
  const inProgress = !item.completed && item.position > 0;
  return (
    <Pressable onPress={() => router.push(`/icerik/${item.id}`)} style={({ pressed }) => pressed && { opacity: 0.85 }}>
      <Card style={[s.row, { gap: space[3] }]}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={text.bodyLg}>{item.title}</Text>
          {item.summary ? <Text style={text.muted}>{item.summary}</Text> : null}
          <View style={[s.row, { flexWrap: "wrap", gap: space[3] }]}>
            {showKind && (
              <View style={[s.row, { gap: 4 }]}>
                <Icon size={16} color={colors.primary} />
                <Text style={text.primary}>{KIND_META[kind].single}</Text>
              </View>
            )}
            <View style={[s.row, { gap: 4 }]}>
              <Clock size={16} color={colors.ink2} />
              <Text style={text.muted}>~{item.durationMin} dk</Text>
            </View>
            {item.completed ? <Pill done>Tamamlandı</Pill> : inProgress ? <Pill>Devam ediyor</Pill> : null}
          </View>
        </View>
        <ChevronRight size={24} color={colors.ink} />
      </Card>
    </Pressable>
  );
}

const s = StyleSheet.create({ row: { flexDirection: "row", alignItems: "center", gap: space[3] } });
