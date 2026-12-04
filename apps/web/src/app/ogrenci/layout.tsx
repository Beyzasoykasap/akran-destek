"use client";

import { useRequireRole } from "@/lib/auth-context";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useRequireRole("student");
  if (!ready) return null;
  return <>{children}</>;
}
