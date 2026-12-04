import { useCallback } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { LogOut, Plus } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, Card, Skeleton } from "@/components/ds";
import { useAuth } from "@/lib/auth";
import { useChildren } from "@/lib/parent";
import { colors, radius, space, text } from "@/lib/theme";

export default function ParentProfile() {
  const { user, signOut } = useAuth();
  const { data, reload } = useChildren();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  useFocusEffect(useCallback(() => reload(), [reload]));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: space[5], paddingTop: insets.top + space[3], paddingBottom: space[8], gap: space[6] }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={text.display}>Profil</Text>
        <Pressable
          onPress={async () => {
            await signOut();
            router.replace("/giris");
          }}
          style={{ flexDirection: "row", alignItems: "center", gap: space[2], height: 48, paddingHorizontal: space[2] }}
        >
          <LogOut size={20} color={colors.primary} />
          <Text style={text.primary}>Çıkış yap</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
        <View style={{ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
          <Text style={[text.title, { color: colors.primaryText }]}>{user?.displayName?.[0]}</Text>
        </View>
        <View>
          <Text style={text.title}>{user?.displayName}</Text>
          <Text style={text.muted}>Veli</Text>
        </View>
      </View>
      <View style={{ gap: space[3] }}>
        <Text style={text.title}>Bağlı öğrenciler</Text>
        {!data ? (
          <Skeleton height={80} style={{ borderRadius: radius.md }} />
        ) : (
          data.children.map((c) => (
            <Card key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
              <View style={{ width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
                <Text style={text.onSoftStrong}>{c.displayName[0]}</Text>
              </View>
              <View>
                <Text style={text.bodyStrong}>{c.displayName}</Text>
                <Text style={text.muted}>{c.className} Sınıfı</Text>
              </View>
            </Card>
          ))
        )}
        <Btn title="Öğrenci ekle" variant="secondary" icon={Plus} onPress={() => router.push("/ogrenci-ekle")} />
      </View>
    </ScrollView>
  );
}
