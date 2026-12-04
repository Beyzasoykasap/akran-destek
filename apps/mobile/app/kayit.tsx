import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TokenPair } from "@akran/shared";
import { Btn, Field, Input, WarnPanel } from "@/components/ds";
import { post } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { colors, radius, space, text } from "@/lib/theme";

type Kind = "student" | "parent";

export default function Register() {
  const { signIn } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<Kind>("student");
  const [f, setF] = useState({ schoolCode: "", classCode: "", parentLinkCode: "", displayName: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const valid = f.displayName.length >= 2 && f.email.includes("@") && f.password.length >= 6 && (kind === "student" ? f.schoolCode && f.classCode : f.parentLinkCode);

  async function submit() {
    setBusy(true);
    setError(null);
    const base = { displayName: f.displayName.trim(), email: f.email.trim(), password: f.password };
    const body =
      kind === "student"
        ? { ...base, schoolCode: f.schoolCode.replace(/-/g, "").trim(), classCode: f.classCode.replace(/-/g, "").trim() }
        : { ...base, parentLinkCode: f.parentLinkCode.replace(/-/g, "").trim() };
    try {
      await signIn(await post<TokenPair>(`/auth/register/${kind}`, body));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: space[5], paddingTop: insets.top + space[2], paddingBottom: insets.bottom + space[6], gap: space[6] }} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => router.back()} style={{ width: 48, height: 48, justifyContent: "center" }} accessibilityLabel="Geri">
          <ArrowLeft size={24} color={colors.ink} />
        </Pressable>
        <Text style={text.display}>Kayıt ol</Text>

        <View style={{ flexDirection: "row", gap: space[2] }}>
          {(["student", "parent"] as Kind[]).map((k) => (
            <Pressable
              key={k}
              onPress={() => setKind(k)}
              style={{ height: 40, paddingHorizontal: space[4], borderRadius: radius.pill, justifyContent: "center", backgroundColor: kind === k ? colors.primary : "transparent", borderWidth: kind === k ? 0 : 2, borderColor: colors.fieldBorder }}
            >
              <Text style={[text.bodyStrong, { color: kind === k ? "#fff" : colors.ink }]}>{k === "student" ? "Öğrenci" : "Veli"}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ gap: space[4] }}>
          {kind === "student" ? (
            <>
              <Field label="Okul kodu" hint="Öğretmeninden aldığın kod.">
                <Input value={f.schoolCode} onChangeText={set("schoolCode")} placeholder="Örn. AKR-2041" autoCapitalize="characters" />
              </Field>
              <Field label="Sınıf kodu" hint="Öğretmeninden aldığın kod.">
                <Input value={f.classCode} onChangeText={set("classCode")} placeholder="Örn. 8B-17" autoCapitalize="characters" />
              </Field>
            </>
          ) : (
            <Field label="Veli bağlantı kodu" hint="Çocuğunun profilinde yazan kod.">
              <Input value={f.parentLinkCode} onChangeText={set("parentLinkCode")} placeholder="Örn. KX7-4PM" autoCapitalize="characters" />
            </Field>
          )}
          <Field label="Ad">
            <Input value={f.displayName} onChangeText={set("displayName")} placeholder="Adın" autoComplete="name" />
          </Field>
          <Field label="E-posta">
            <Input value={f.email} onChangeText={set("email")} placeholder="ad@okul.k12.tr" autoCapitalize="none" keyboardType="email-address" />
          </Field>
          <Field label="Şifre">
            <Input value={f.password} onChangeText={set("password")} placeholder="En az 6 karakter" secureTextEntry />
          </Field>
          {error && <WarnPanel title={error} />}
        </View>

        <Btn title="Kayıt ol" onPress={submit} loading={busy} disabled={!valid} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
