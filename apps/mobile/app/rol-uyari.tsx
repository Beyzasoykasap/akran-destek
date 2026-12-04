import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Monitor } from "lucide-react-native";
import { LABELS } from "@akran/shared";
import { BigCircle, Btn } from "@/components/ds";
import { FlowScreen } from "@/components/shell";
import { useAuth } from "@/lib/auth";
import { space, text } from "@/lib/theme";

/** PDR, öğretmen ve yönetici mobil uygulamayı kullanmaz; web paneline yönlendirilir */
export default function RoleWarning() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  return (
    <FlowScreen
      footer={
        <Btn
          title="Çıkış yap"
          onPress={async () => {
            await signOut();
            router.replace("/giris");
          }}
        />
      }
    >
      <View style={{ alignItems: "center", gap: space[4], paddingVertical: space[12] }}>
        <BigCircle icon={Monitor} />
        <Text style={[text.display, { textAlign: "center" }]}>Bu uygulama öğrenci ve veliler için</Text>
        <Text style={[text.muted, { textAlign: "center" }]}>
          {user ? `${LABELS.role[user.role]} hesabıyla giriş yaptın. ` : ""}
          PDR, öğretmen ve yönetim panelleri web üzerinden kullanılır: bilgisayarda localhost:3000 adresine gir.
        </Text>
      </View>
    </FlowScreen>
  );
}
