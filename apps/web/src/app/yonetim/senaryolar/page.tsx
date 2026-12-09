"use client";

import { Shell } from "@/components/ui";
import { ScenarioResults } from "@/components/scenario-results";
import { useRequireRole } from "@/lib/auth-context";

export default function AdminScenarioResultsPage() {
  const { ready } = useRequireRole("admin");
  if (!ready) return null;
  return (
    <Shell title="" nav={[{ href: "/yonetim", label: "Okul yönetimi" }, { href: "/yonetim/senaryolar", label: "Senaryo sonuçları" }]}>
      <ScenarioResults />
    </Shell>
  );
}
