import { useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, Check, Lock, MessageCircle, RefreshCw, X } from "lucide-react-native";
import { REPORT_TYPES, type ReportType } from "@akran/shared";
import { BigCircle, Btn, Card, InfoStrip, Input, OptionCard, StepProgress, WarnPanel } from "@/components/ds";
import { FlowBar, FlowScreen, IconBtn } from "@/components/shell";
import { post } from "@/lib/api";
import { colors, radius, space, text } from "@/lib/theme";

const TYPE_COPY: Record<ReportType, { title: string; desc: string }> = {
  bullying: { title: "Zorbalığa maruz kaldım", desc: "Bana kötü davranıldı ya da beni dışladılar." },
  witness: { title: "Zorbalığa tanık oldum", desc: "Başkasına kötü davranıldığını gördüm." },
  help_request: { title: "Yardım istiyorum", desc: "Emin değilim, biriyle konuşmak istiyorum." },
};
const MIN = 10;

export default function ReportFlow() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [type, setType] = useState<ReportType | null>(null);
  const [description, setDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const cancel = () => router.back();

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await post("/reports", { type, description: description.trim(), isAnonymous, channel: "app" });
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <FlowScreen footer={<Btn title="Ana sayfaya dön" onPress={() => router.replace("/")} />}>
        <View style={{ alignItems: "center", gap: space[5], paddingVertical: space[8] }}>
          <BigCircle icon={Check} />
          <Text style={[text.display, { textAlign: "center" }]}>Bildirimin PDR uzmanına ulaştı.</Text>
          <Text style={[text.muted, { textAlign: "center" }]}>Bize güvendiğin için teşekkürler. Şimdi olacaklar:</Text>
          <View style={{ alignSelf: "stretch", gap: space[2] }}>
            {["PDR uzmanı bildirimini okur.", "Gerekirse okulda destek için adım atar."].map((t, i) => (
              <View key={t} style={{ flexDirection: "row", alignItems: "center", gap: space[3] }}>
                <View style={{ width: 28, height: 28, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
                  <Text style={text.onSoftStrong}>{i + 1}</Text>
                </View>
                <Text style={text.body}>{t}</Text>
              </View>
            ))}
          </View>
          <View style={{ alignSelf: "stretch" }}>
            <InfoStrip title={isAnonymous ? "Adın kaydedilmedi." : "PDR uzmanı seninle iletişime geçebilir."} sub={isAnonymous ? "Bu bildirim anonim olarak gönderildi." : "Adını yalnızca o görür."} />
          </View>
        </View>
      </FlowScreen>
    );

  const bar = (
    <FlowBar left={<IconBtn icon={ArrowLeft} label="Geri" onPress={() => (step > 1 ? setStep((s) => (s - 1) as 1 | 2) : cancel())} />} right={<IconBtn icon={X} label="İptal" onPress={cancel} muted showLabel />}>
      <StepProgress step={step} total={3} />
    </FlowBar>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <FlowScreen
        bar={bar}
        footer={
          step === 1 ? (
            <Btn title="Devam" disabled={!type} onPress={() => setStep(2)} />
          ) : step === 2 ? (
            <Btn title="Devam" disabled={description.trim().length < MIN} onPress={() => setStep(3)} />
          ) : (
            <Btn title={busy ? "Gönderiliyor" : error ? "Tekrar dene" : "Gönder"} icon={error && !busy ? RefreshCw : undefined} onPress={submit} loading={busy} />
          )
        }
      >
        <Card style={{ gap: space[6] }}>
          {step === 1 && (
            <>
              <View>
                <Text style={text.display}>Ne oldu?</Text>
                <Text style={[text.muted, { marginTop: 4 }]}>Sana en yakın olanı seç. Doğru ya da yanlış cevap yok.</Text>
              </View>
              <View style={{ gap: space[3] }}>
                {REPORT_TYPES.map((t) => (
                  <OptionCard key={t} selected={type === t} title={TYPE_COPY[t].title} description={TYPE_COPY[t].desc} onPress={() => setType(t)} />
                ))}
              </View>
            </>
          )}
          {step === 2 && (
            <>
              <Text style={text.display}>Kısaca anlat</Text>
              <InfoStrip title="Bunu sadece okulunun PDR uzmanı görür." />
              <View style={{ gap: space[2] }}>
                <Text style={text.bodyStrong}>Ne oldu?</Text>
                <Input multiline value={description} onChangeText={setDescription} placeholder="Ne olduğunu kendi kelimelerinle yaz." maxLength={2000} />
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={text.muted}>İsmini yazman gerekmez.</Text>
                  <Text style={text.muted}>{description.trim().length < MIN ? `En az ${MIN} karakter` : `${description.length} karakter`}</Text>
                </View>
              </View>
            </>
          )}
          {step === 3 && (
            <>
              <Text style={text.display}>Adını vermek ister misin?</Text>
              {error && <WarnPanel title="Bildirim gönderilemedi." sub="Yazdıkların silinmedi. Tekrar deneyebilirsin." />}
              <View style={{ gap: space[3] }}>
                <OptionCard selected={isAnonymous} title="Anonim kalayım" description="Bildirim adın olmadan gider." onPress={() => setIsAnonymous(true)} disabled={busy} />
                <OptionCard selected={!isAnonymous} title="Adımı ekleyeyim" description="PDR uzmanı seninle konuşabilir." onPress={() => setIsAnonymous(false)} disabled={busy} />
              </View>
              {isAnonymous ? (
                <InfoStrip icon={Lock} title="Adın kaydedilmez, sadece sınıfın görünür." sub="Sen söylemedikçe kimse kim olduğunu öğrenemez." />
              ) : (
                <InfoStrip icon={MessageCircle} title="PDR uzmanı seninle iletişime geçebilir." sub="Adını yalnızca PDR uzmanı görür." />
              )}
            </>
          )}
        </Card>
      </FlowScreen>
    </KeyboardAvoidingView>
  );
}
