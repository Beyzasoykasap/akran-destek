import { useCallback } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { ArrowRight, BookOpen, RefreshCw } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CategoryCard } from "@/components/content-cards";
import { Btn, Card, Chip, EmptyState, Progress, Skeleton, WarnPanel } from "@/components/ds";
import { PulseCard } from "@/components/pulse-card";
import { TabScreen } from "@/components/shell";
import { useAuth } from "@/lib/auth";
import { useContentList, type StudentKind } from "@/lib/content";
import { colors, radius, space, text } from "@/lib/theme";

const KINDS: StudentKind[] = ["story", "scenario", "game"];

export default function Home() {
  const { user, me } = useAuth();
  const { items, error, reload } = useContentList();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useFocusEffect(useCallback(() => reload(), [reload]));

  const resume = items?.filter((i) => !i.completed && i.position > 0).sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))[0];

  return (
    <TabScreen contentStyle={{ paddingTop: insets.top + space[3], gap: space[6] }}>
      <View style={{ gap: space[2], alignItems: "flex-start" }}>
        {me?.student ? <Chip>{`${me.student.className} Sınıfı`}</Chip> : <Skeleton height={32} width={100} style={{ borderRadius: radius.pill }} />}
        <Text style={text.display}>Merhaba, {user?.displayName}</Text>
      </View>

      {error ? (
        <View style={{ gap: space[3] }}>
          <WarnPanel title="İçerikler yüklenemedi" sub="İnternet bağlantını kontrol et, sonra tekrar dene. Yardım istemek için aşağıdaki buton çalışmaya devam eder." />
          <Btn title="Tekrar dene" icon={RefreshCw} onPress={reload} />
        </View>
      ) : !items ? (
        <View style={{ gap: space[3] }}>
          <Skeleton height={96} style={{ borderRadius: radius.md }} />
          <Skeleton height={112} style={{ borderRadius: radius.md }} />
          <Skeleton height={112} style={{ borderRadius: radius.md }} />
          <Skeleton height={112} style={{ borderRadius: radius.md }} />
        </View>
      ) : items.length === 0 ? (
        <EmptyState icon={BookOpen} title="Henüz içerik yok" description="Öğretmenin içerikleri açtığında hikâyeler, senaryolar ve oyunlar burada görünür." action={<Btn title="Yenile" variant="secondary" icon={RefreshCw} onPress={reload} style={{ alignSelf: "stretch" }} />} />
      ) : (
        <View style={{ gap: space[3] }}>
          <PulseCard />
          {resume && (
            <Card style={{ flexDirection: "row", alignItems: "center", gap: space[4], borderColor: colors.primarySoft }}>
              <View style={{ flex: 1, gap: space[2] }}>
                <Text style={text.primary}>Devam et</Text>
                <Text style={text.bodyLg}>{resume.title}</Text>
                <Progress value={resume.position} total={resume.total} />
              </View>
              <Pressable
                onPress={() => router.push(`/icerik/${resume.id}`)}
                accessibilityLabel="Devam et"
                style={({ pressed }) => ({ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: pressed ? colors.primaryDark : colors.primary, alignItems: "center", justifyContent: "center" })}
              >
                <ArrowRight size={24} color="#fff" />
              </Pressable>
            </Card>
          )}
          {KINDS.map((k) => {
            const of = items.filter((i) => i.kind === k);
            return <CategoryCard key={k} kind={k} done={of.filter((i) => i.completed).length} total={of.length} />;
          })}
        </View>
      )}
    </TabScreen>
  );
}
