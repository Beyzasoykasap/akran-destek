"use client";

import { Shell } from "@/components/ui";
import { useRequireRole } from "@/lib/auth-context";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useRequireRole("student");
  if (!ready) return null;
  return (
    <Shell
      title=""
      nav={[
        { href: "/ogrenci", label: "Ana sayfa" },
        { href: "/ogrenci/bildir", label: "Yardım İste / Bildir" },
      ]}
    >
      {children}
    </Shell>
  );
}
