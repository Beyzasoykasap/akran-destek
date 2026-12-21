"use client";

import { useState } from "react";
import { Button, Card, ErrorText } from "@/components/ui";
import { ApiError, downloadCsv, post } from "@/lib/api";

type Result = { created: string[]; updated: string[] };

/** Yönetici: senaryo şablonunu indirir, doldurulmuş CSV'yi yükler. Hatalar satır numarasıyla listelenir. */
export function ScenarioUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [result, setResult] = useState<Result | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError(null);
    setLines([]);
    setResult(null);
    try {
      setResult(await post<Result>("/content/scenarios/import", { csv: await file.text() }));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setLines(((err.details as { errors?: string[] } | undefined)?.errors) ?? []);
      } else setError("Dosya sunucuya gönderilemedi. Uygulamanın (siyah pencere) açık olduğundan emin olun.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mt-6">
      <h2 className="text-h3 font-semibold">Senaryo yükle</h2>
      <p className="mt-1 text-body text-ink-2">
        Şablonu indirip Excel&apos;de doldurun: her seçenek için bir satır. Etiket sütununa <b>pasif</b>, <b>destek</b> veya <b>yardim</b> yazın. Aynı başlıkla tekrar yüklerseniz senaryo güncellenir; ancak o senaryoyu çözen öğrenci varsa güncellenemez.
      </p>
      <div className="mt-3">
        <Button type="button" variant="secondary" onClick={() => downloadCsv("/content/scenarios/template.csv", "senaryo-sablonu.csv", setError)}>
          Şablonu indir
        </Button>
      </div>
      <form onSubmit={submit} className="mt-3 flex flex-wrap items-center gap-3">
        <input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required className="text-body" />
        <Button type="submit" disabled={busy || !file}>{busy ? "Yükleniyor" : "Senaryoyu yükle"}</Button>
      </form>
      <ErrorText>{error}</ErrorText>
      {lines.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-body text-ink-2">
          {lines.map((m) => <li key={m}>{m}</li>)}
        </ul>
      )}
      {result && (
        <p className="mt-3 text-body" role="status">
          {result.created.length > 0 && <>Eklendi: {result.created.join(", ")}. </>}
          {result.updated.length > 0 && <>Güncellendi: {result.updated.join(", ")}. </>}
          Öğrenciler yeni senaryoyu listelerinde görür.
        </p>
      )}
    </Card>
  );
}
