import { useEffect } from "react";
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Gate() {
  const { user, ready } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    const inAuth = segments[0] === "giris" || segments[0] === "kayit";
    const home = user?.role === "parent" ? "/(veli)" : "/(tabs)";
    if (!user && !inAuth) router.replace("/giris");
    else if (user && inAuth) router.replace(home);
    else if (user?.role === "parent" && segments[0] === "(tabs)") router.replace("/(veli)");
    else if (user && user.role !== "parent" && segments[0] === "(veli)") router.replace("/(tabs)");
  }, [ready, user, segments, router]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(veli)" />
      <Stack.Screen name="rehber/[id]" />
      <Stack.Screen name="ogrenci-ekle" options={{ presentation: "modal" }} />
      <Stack.Screen name="giris" />
      <Stack.Screen name="kayit" />
      <Stack.Screen name="hikayeler" />
      <Stack.Screen name="senaryolar" />
      <Stack.Screen name="oyunlar" />
      <Stack.Screen name="icerik/[id]" options={{ gestureEnabled: false }} />
      <Stack.Screen name="bildir" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Gate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
