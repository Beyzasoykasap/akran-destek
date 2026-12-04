import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight, Clock } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card, Skeleton } from "@/components/ds";
import { api } from "@/lib/api";
import type { Guide } from "@/lib/parent";
import { colors, radius, space, text } from "@/lib/theme";

export default function Guides() {
  const [guides, setGuides] = useState<Guide[] | null>(null);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    api<Guide[]>("/content?kind=parent_guide").then(setGuides).catch(() => setGuides([]));
  }, []);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: space[5], paddingTop: insets.top + space[3], paddingBottom: space[8], gap: space[3] }}>
      <Text style={[text.display, { marginBottom: space[2] }]}>Rehberler</Text>
      {!guides ? (
        <>
          <Skeleton height={80} style={{ borderRadius: radius.md }} />
          <Skeleton height={80} style={{ borderRadius: radius.md }} />
        </>
      ) : (
        guides.map((g) => (
          <Pressable key={g.id} onPress={() => router.push(`/rehber/${g.id}`)} style={({ pressed }) => pressed && { opacity: 0.85 }}>
            <Card style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={text.bodyLg}>{g.title}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Clock size={16} color={colors.ink2} />
                  <Text style={text.muted}>~{g.durationMin} dk</Text>
                </View>
              </View>
              <ChevronRight size={24} color={colors.ink} />
            </Card>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}
