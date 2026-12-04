import { useCallback } from "react";
import { Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { ArrowLeft, BookOpen, RefreshCw } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ContentRow } from "@/components/content-cards";
import { Btn, EmptyState, Skeleton, WarnPanel } from "@/components/ds";
import { IconBtn, TabScreen } from "@/components/shell";
import { KIND_META, useContentList, type StudentKind } from "@/lib/content";
import { radius, space, text } from "@/lib/theme";

/** Keşfet (kind yok) ve kategori listeleri (kind var, geri butonu gösterir) */
export function ContentListScreen({ kind }: { kind?: StudentKind }) {
  const { items, error, reload } = useContentList(kind);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  useFocusEffect(useCallback(() => reload(), [reload]));

  return (
    <TabScreen contentStyle={{ paddingTop: insets.top + space[2], gap: space[3] }}>
      {kind && (
        <View style={{ alignSelf: "flex-start", marginLeft: -space[2] }}>
          <IconBtn icon={ArrowLeft} label="Geri" onPress={() => router.back()} />
        </View>
      )}
      <Text style={[text.display, { marginBottom: space[2] }]}>{kind ? KIND_META[kind].label : "Keşfet"}</Text>
      {error ? (
        <>
          <WarnPanel title="İçerikler yüklenemedi" sub="Tekrar dene." />
          <Btn title="Tekrar dene" icon={RefreshCw} onPress={reload} />
        </>
      ) : !items ? (
        <>
          <Skeleton height={112} style={{ borderRadius: radius.md }} />
          <Skeleton height={112} style={{ borderRadius: radius.md }} />
          <Skeleton height={112} style={{ borderRadius: radius.md }} />
        </>
      ) : items.length === 0 ? (
        <EmptyState icon={BookOpen} title="Henüz içerik yok" description="Öğretmenin içerikleri açtığında burada görünür." />
      ) : (
        items.map((i) => <ContentRow key={i.id} item={i} showKind={!kind} />)
      )}
    </TabScreen>
  );
}
