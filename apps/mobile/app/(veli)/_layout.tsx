import { BookOpen, Home, MessageCircle, User } from "lucide-react-native";
import { AppTabs } from "@/components/app-tabs";

export default function ParentTabs() {
  return (
    <AppTabs
      screens={[
        { name: "index", title: "Ana Sayfa", icon: Home },
        { name: "rehberler", title: "Rehberler", icon: BookOpen },
        { name: "mesajlar", title: "Mesajlar", icon: MessageCircle },
        { name: "profil", title: "Profil", icon: User },
      ]}
    />
  );
}
