"use client";

import { Card, Shell } from "@/components/ui";
import { useRequireRole } from "@/lib/auth-context";

export default function Page() {
  const { ready } = useRequireRole("parent");
  if (!ready) return null;
  return (
    <Shell title="Veli" nav={[]}>
      <Card>
        <p className="text-sm text-slate-500">Bu modül Faz 4'te geliştirilecek.</p>
      </Card>
    </Shell>
  );
}
