import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { Btn, Field, Input } from "@/components/ds";
import { FlowBar, FlowScreen, IconBtn } from "@/components/shell";
import { post } from "@/lib/api";
import { space, text } from "@/lib/theme";

export default function AddStudent() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await post("/parent/link", { parentLinkCode: code.replace(/-/g, "").trim() });
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <FlowScreen
      bar={<FlowBar left={<IconBtn icon={ArrowLeft} label="Profil" onPress={() => router.back()} showLabel />} />}
      footer={
        <>
          <Btn title="Ekle" onPress={submit} loading={busy} disabled={code.replace(/-/g, "").length < 6} />
          <Pressable onPress={() => router.back()} style={{ height: 44, alignItems: "center", justifyContent: "center" }}>
            <Text style={text.mutedStrong}>Vazgeç</Text>
          </Pressable>
        </>
      }
    >
      <View style={{ gap: space[5] }}>
        <View>
          <Text style={text.display}>Öğrenci ekle</Text>
          <Text style={[text.muted, { marginTop: 4 }]}>Çocuğunuzun Profil ekranındaki bağlantı kodunu girin.</Text>
        </View>
        <Field label="Bağlantı kodu" error={error ?? undefined}>
          <Input value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="Örn. KX7-4PM" autoCapitalize="characters" autoFocus error={!!error} />
        </Field>
      </View>
    </FlowScreen>
  );
}
