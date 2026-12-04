import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { BookOpen, ChevronRight, RefreshCw, Users } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, EmptyState, Skeleton, WarnPanel } from "@/components/ds";
import { ProcessCard } from "@/components/process-card";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useChildren, type Guide } from "@/lib/parent";
import { colors, radius, space, text } from "@/lib/theme";

export default function ParentHome() {
  const { user } = useAuth();
  const { data, error, reload } = useChildren();
  const [guide, setGuide] = useState<Guide | null>(null);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useFocusEffect(useCallback(() => reload(), [reload]));
  useEffect(() => {
    api<Guide[]>("/content?kind=parent_guide").then((g) => setGuide(g[1] ?? g[0] ?? null)).catch(() => {});
  }, []);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: space[5], paddingTop: insets.top + space[3], paddingBottom: space[8], gap: space[4] }}>
      <Text style={text.display}>Merhaba, {user?.displayName}</Text>

      {error ? (
        <>
          <WarnPanel title="Bilgiler yüklenemedi" sub="İnternet bağlantınızı kontrol edip tekrar deneyin." />
          <Btn title="Tekrar dene" icon={RefreshCw} onPress={reload} />
        </>
      ) : !data ? (
        <>
          <Skeleton height={80} style={{ borderRadius: radius.md }} />
          <Skeleton height={260} style={{ borderRadius: radius.md }} />
        </>
      ) : data.children.length === 0 ? (
        <EmptyState icon={Users} title="Bağlı öğrenci yok" description="Çocuğunuzun profilindeki bağlantı koduyla ekleyin." action={<Btn title="Öğrenci ekle" variant="secondary" onPress={() => router.push("/ogrenci-ekle")} style={{ alignSelf: "stretch" }} />} />
      ) : (
        <>
          {data.children.map((c) => (
            <Card key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
              <View style={{ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
                <Text style={[text.title, { color: colors.primaryText }]}>{c.displayName[0]}</Text>
              </View>
              <View>
                <Text style={text.bodyLg}>{c.displayName}</Text>
                <Text style={text.muted}>{c.className} Sınıfı</Text>
              </View>
            </Card>
          ))}
          {data.children.map((c) => (
            <View key={c.id} style={{ gap: space[2] }}>
              {data.children.length > 1 && <Text style={text.mutedStrong}>{c.displayName}</Text>}
              <ProcessCard steps={data.steps} child={c} />
            </View>
          ))}
        </>
      )}

      {guide && (
        <Pressable onPress={() => router.push(`/rehber/${guide.id}`)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: space[3], padding: space[4], borderRadius: radius.md, backgroundColor: colors.primarySoft, opacity: pressed ? 0.9 : 1 })}>
          <BookOpen size={24} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={text.onSoftStrong}>Rehber önerisi</Text>
            <Text style={text.onSoft}>{guide.title}</Text>
          </View>
          <ChevronRight size={24} color={colors.primary} />
        </Pressable>
      )}
    </ScrollView>
  );
}
