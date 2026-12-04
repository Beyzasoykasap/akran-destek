"use client";

import { Card, Shell } from "@/components/ui";
import { useRequireRole } from "@/lib/auth-context";

export default function Page() {
  const { ready } = useRequireRole("teacher");
  if (!ready) return null;
  return (
    <Shell title="Öğretmen" nav={[]}>
      <Card>
        <p className="text-sm text-slate-500">Bu modül Faz 4'te geliştirilecek.</p>
      </Card>
    </Shell>
  );
}
