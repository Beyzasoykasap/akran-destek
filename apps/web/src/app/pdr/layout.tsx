"use client";

import { Shell } from "@/components/ui";
import { useRequireRole } from "@/lib/auth-context";

export default function CounselorLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useRequireRole("counselor", "admin");
  if (!ready) return null;
  return (
    <Shell
      title=""
      nav={[
        { href: "/pdr", label: "Panel" },
        { href: "/pdr/bildirimler", label: "Bildirimler" },
        { href: "/pdr/vakalar", label: "Vakalar" },
        { href: "/pdr/mesajlar", label: "Veli mesajları" },
        { href: "/pdr/senaryolar", label: "Senaryo sonuçları" },
      ]}
    >
      {children}
    </Shell>
  );
}
