import { Compass, Home, User } from "lucide-react-native";
import { AppTabs } from "@/components/app-tabs";

export default function StudentTabs() {
  return (
    <AppTabs
      screens={[
        { name: "index", title: "Ana Sayfa", icon: Home },
        { name: "kesfet", title: "Keşfet", icon: Compass },
        { name: "profil", title: "Profil", icon: User },
      ]}
    />
  );
}
