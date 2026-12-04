"use client";

import { useRequireRole } from "@/lib/auth-context";

export default function ParentLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useRequireRole("parent");
  if (!ready) return null;
  return <>{children}</>;
}
