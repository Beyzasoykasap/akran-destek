import { Tabs } from "expo-router";
import type { Home } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, font } from "@/lib/theme";

function TabIcon({ icon: Icon, focused }: { icon: typeof Home; focused: boolean }) {
  return (
    <View style={[s.iconWrap, focused && s.iconWrapActive]}>
      <Icon size={22} color={focused ? colors.primary : colors.ink2} strokeWidth={2} />
    </View>
  );
}

export function AppTabs({ screens, badges = {} }: { screens: { name: string; title: string; icon: typeof Home }[]; badges?: Record<string, number> }) {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.ink2,
        tabBarLabelPosition: "below-icon",
        tabBarStyle: {
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom,
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          borderTopWidth: 1,
        },
        tabBarItemStyle: { paddingVertical: 0 },
        tabBarIconStyle: { marginBottom: 2 },
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 13, lineHeight: 16 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {screens.map((s) => (
        <Tabs.Screen
          key={s.name}
          name={s.name}
          options={{
            title: s.title,
            tabBarIcon: ({ focused }) => <TabIcon icon={s.icon} focused={focused} />,
            tabBarBadge: badges[s.name] ? badges[s.name] : undefined,
            tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.ink, fontFamily: font.semibold, fontSize: 12 },
          }}
        />
      ))}
    </Tabs>
  );
}

const s = StyleSheet.create({
  iconWrap: { width: 40, height: 28, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  iconWrapActive: { backgroundColor: colors.primarySoft },
});
