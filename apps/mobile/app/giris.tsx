import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Link } from "expo-router";
import { CheckCircle2 } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TokenPair } from "@akran/shared";
import { Btn, Field, Input, WarnPanel } from "@/components/ds";
import { post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { colors, space, text } from "@/lib/theme";

export default function Login() {
  const { signIn } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await signIn(await post<TokenPair>("/auth/login", { email: email.trim(), password }));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: space[5], paddingTop: insets.top + space[6], paddingBottom: insets.bottom + space[6], justifyContent: "space-between" }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: space[6] }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: space[2] }}>
            <CheckCircle2 size={28} color={colors.primary} strokeWidth={2.5} />
            <Text style={[text.title, { color: colors.primary }]}>Akran Destek</Text>
          </View>
          <View style={{ gap: 4 }}>
            <Text style={text.display}>Hoş geldin</Text>
            <Text style={text.muted}>Hesabınla giriş yap.</Text>
          </View>
          <View style={{ gap: space[4] }}>
            <Field label="E-posta">
              <Input value={email} onChangeText={setEmail} placeholder="ad@okul.k12.tr" autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
            </Field>
            <Field label="Şifre">
              <Input value={password} onChangeText={setPassword} placeholder="Şifren" secureTextEntry autoComplete="password" onSubmitEditing={submit} />
            </Field>
            {error && <WarnPanel title={error} />}
          </View>
        </View>
        <View style={{ gap: space[4], marginTop: space[8] }}>
          <Btn title="Giriş yap" onPress={submit} loading={busy} disabled={!email || !password} />
          <Link href="/kayit" asChild>
            <Pressable style={{ alignItems: "center", minHeight: 44, justifyContent: "center" }}>
              <Text style={text.primary}>Davet koduyla kayıt ol</Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
