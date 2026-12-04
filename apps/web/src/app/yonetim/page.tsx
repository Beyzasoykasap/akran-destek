"use client";

import { Card, Shell } from "@/components/ui";
import { useRequireRole } from "@/lib/auth-context";

export default function Page() {
  const { ready } = useRequireRole("admin");
  if (!ready) return null;
  return (
    <Shell title="Okul Yönetimi" nav={[]}>
      <Card>
        <p className="text-sm text-slate-500">Bu modül Faz 5'te geliştirilecek.</p>
      </Card>
    </Shell>
  );
}
