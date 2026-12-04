import { Tabs } from "expo-router";
import { Compass, Home, User } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { colors, font } from "@/lib/theme";

function TabIcon({ icon: Icon, focused }: { icon: typeof Home; focused: boolean }) {
  return (
    <View style={[s.iconWrap, focused && s.iconWrapActive]}>
      <Icon size={22} color={focused ? colors.primary : colors.ink2} strokeWidth={2} />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.ink2,
        tabBarStyle: { height: 64, backgroundColor: colors.surface, borderTopColor: colors.line, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 14, lineHeight: 16, marginBottom: 6 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Ana Sayfa", tabBarIcon: ({ focused }) => <TabIcon icon={Home} focused={focused} /> }} />
      <Tabs.Screen name="kesfet" options={{ title: "Keşfet", tabBarIcon: ({ focused }) => <TabIcon icon={Compass} focused={focused} /> }} />
      <Tabs.Screen name="profil" options={{ title: "Profil", tabBarIcon: ({ focused }) => <TabIcon icon={User} focused={focused} /> }} />
    </Tabs>
  );
}

const s = StyleSheet.create({
  iconWrap: { width: 40, height: 28, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  iconWrapActive: { backgroundColor: colors.primarySoft },
});
