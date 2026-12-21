"use client";

import { useState } from "react";
import { Shell } from "@/components/ui";
import { CsvImport } from "@/components/csv-import";
import { ScenarioUpload } from "@/components/scenario-upload";
import { ScenarioResults } from "@/components/scenario-results";
import { useRequireRole } from "@/lib/auth-context";

export default function AdminScenarioResultsPage() {
  const { ready } = useRequireRole("admin");
  const [version, setVersion] = useState(0);
  if (!ready) return null;
  return (
    <Shell title="" nav={[{ href: "/yonetim", label: "Okul yönetimi" }, { href: "/yonetim/senaryolar", label: "Senaryo sonuçları" }]}>
      <ScenarioResults key={version} />
      <ScenarioUpload />
      <CsvImport onDone={() => setVersion((v) => v + 1)} />
    </Shell>
  );
}
