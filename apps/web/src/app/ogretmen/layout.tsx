"use client";

import { Shell } from "@/components/ui";
import { useRequireRole } from "@/lib/auth-context";

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useRequireRole("teacher");
  if (!ready) return null;
  return (
    <Shell
      title=""
      nav={[
        { href: "/ogretmen", label: "Rehberler" },
        { href: "/ogretmen/anketler", label: "Nabız anketleri" },
      ]}
    >
      {children}
    </Shell>
  );
}
