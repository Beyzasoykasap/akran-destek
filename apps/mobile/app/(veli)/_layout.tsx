import { BookOpen, Home, MessageCircle, User } from "lucide-react-native";
import { AppTabs } from "@/components/app-tabs";
import { useUnread } from "@/lib/unread";

export default function ParentTabs() {
  const unread = useUnread();
  return (
    <AppTabs
      badges={{ mesajlar: unread }}
      screens={[
        { name: "index", title: "Ana Sayfa", icon: Home },
        { name: "rehberler", title: "Rehberler", icon: BookOpen },
        { name: "mesajlar", title: "Mesajlar", icon: MessageCircle },
        { name: "profil", title: "Profil", icon: User },
      ]}
    />
  );
}
