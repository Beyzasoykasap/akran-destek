import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useFocusEffect, useRouter } from "expo-router";
import { Check, Copy, LogOut } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LABELS, type ReportStatus, type ReportType } from "@akran/shared";
import { Card, Pill, Skeleton } from "@/components/ds";
import { TabScreen } from "@/components/shell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { colors, font, radius, space, text } from "@/lib/theme";

type MyReport = { id: string; type: ReportType; status: ReportStatus; createdAt: string };

export default function Profile() {
  const { user, me, signOut, refreshMe } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [mine, setMine] = useState<MyReport[] | null>(null);
  const [copied, setCopied] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refreshMe();
      api<MyReport[]>("/reports/mine").then(setMine).catch(() => setMine([]));
    }, [refreshMe]),
  );

  const code = me?.student?.parentLinkCode;
  const pretty = code ? `${code.slice(0, 3)}-${code.slice(3)}` : "";

  async function copy() {
    if (!code) return;
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <TabScreen contentStyle={{ paddingTop: insets.top + space[3], gap: space[6] }}>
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
          {me?.student ? <Text style={text.muted}>{me.student.className} Sınıfı</Text> : <Skeleton height={20} width={96} style={{ marginTop: 4 }} />}
        </View>
      </View>

      <Card style={{ gap: space[3] }}>
        <Text style={text.bodyStrong}>Veli bağlantı kodu</Text>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space[3] }}>
          {code ? <Text style={{ fontFamily: font.bold, fontSize: 28, lineHeight: 34, letterSpacing: 4, color: colors.primaryText }}>{pretty}</Text> : <Skeleton height={34} width={160} />}
          <Pressable onPress={copy} style={{ height: 40, paddingHorizontal: space[3], borderRadius: radius.sm, borderWidth: 2, borderColor: colors.primary, flexDirection: "row", alignItems: "center", gap: 6 }}>
            {copied ? <Check size={16} color={colors.primary} /> : <Copy size={16} color={colors.primary} />}
            <Text style={text.primary}>{copied ? "Kopyalandı" : "Kopyala"}</Text>
          </Pressable>
        </View>
        <Text style={text.muted}>Bu kodu velinle paylaş; uygulamaya bu kodla kayıt olur.</Text>
      </Card>

      <View style={{ gap: space[3] }}>
        <View>
          <Text style={text.title}>Kimliğinle gönderdiğin bildirimler</Text>
          <Text style={text.muted}>Anonim gönderdiklerin burada görünmez. Adın kaydedilmediği için onları listeleyemeyiz.</Text>
        </View>
        {!mine ? (
          <Skeleton height={80} style={{ borderRadius: radius.md }} />
        ) : mine.length === 0 ? (
          <Card>
            <Text style={text.muted}>Kimlikli bildirimin yok.</Text>
          </Card>
        ) : (
          mine.map((r) => (
            <Card key={r.id} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space[3] }}>
              <View>
                <Text style={text.bodyStrong}>{LABELS.reportType[r.type]}</Text>
                <Text style={text.muted}>{new Date(r.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}</Text>
              </View>
              <Pill done={r.status === "closed"}>{LABELS.reportStatus[r.status]}</Pill>
            </Card>
          ))
        )}
      </View>
    </TabScreen>
  );
}
