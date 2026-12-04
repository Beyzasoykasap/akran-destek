import { Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useRouter } from "expo-router";
import { LifeBuoy, type LucideIcon } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, space, text } from "@/lib/theme";

/** Tab ekranları için: kaydırılabilir içerik + sabit Bildir butonu */
export function TabScreen({ children, contentStyle }: { children: React.ReactNode; contentStyle?: ViewStyle }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: 120 }, contentStyle]} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      <ReportFab />
    </View>
  );
}

export function ReportFab() {
  const router = useRouter();
  return (
    <Pressable onPress={() => router.push("/bildir")} style={({ pressed }) => [s.fab, pressed && { opacity: 0.9 }]} accessibilityRole="button" accessibilityLabel="Yardım İste / Bildir">
      <LifeBuoy size={24} color={colors.ink} strokeWidth={2} />
      <Text style={text.bodyStrong}>Yardım İste / Bildir</Text>
    </Pressable>
  );
}

/** Akış ekranları (içerik, bildir): güvenli alan + üst çubuk + içerik + alt aksiyon */
export function FlowScreen({ bar, children, footer }: { bar?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      {bar && <View style={{ paddingHorizontal: space[5], paddingTop: space[2], gap: space[4] }}>{bar}</View>}
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: space[6] }]} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer && <View style={{ paddingHorizontal: space[5], paddingBottom: insets.bottom + space[4], paddingTop: space[3], gap: space[3] }}>{footer}</View>}
    </View>
  );
}

export function FlowBar({ left, right, children }: { left?: React.ReactNode; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <View style={{ gap: space[4] }}>
      <View style={{ height: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View>{left}</View>
        <View>{right}</View>
      </View>
      {children}
    </View>
  );
}

export function IconBtn({ icon: Icon, label, onPress, muted, showLabel }: { icon: LucideIcon; label: string; onPress: () => void; muted?: boolean; showLabel?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={({ pressed }) => [s.iconBtn, pressed && { backgroundColor: colors.primarySoft }]}>
      <Icon size={24} color={muted ? colors.ink2 : colors.ink} strokeWidth={2} />
      {showLabel && <Text style={muted ? text.mutedStrong : text.bodyStrong}>{label}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: space[5], paddingTop: space[5] },
  fab: {
    position: "absolute",
    right: space[5],
    bottom: space[5],
    height: 56,
    paddingHorizontal: space[5],
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    shadowColor: colors.ink,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  iconBtn: { height: 48, minWidth: 48, paddingHorizontal: space[2], borderRadius: radius.sm, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space[2] },
});
