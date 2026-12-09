"use client";

import { useState } from "react";
import { Button, Card, ErrorText, Field, inputCls } from "@/components/ui";
import { ApiError, post } from "@/lib/api";

type Result = { rows: number; imported: number; createdStudents: number; createdClasses: number; errors: string[] };

/** Başka bilgisayardan alınan "Ham veri CSV" dosyasını bu bilgisayara ekler (yalnızca yönetici). */
export function CsvImport({ onDone }: { onDone: () => void }) {
  const [source, setSource] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const csv = await file.text();
      setResult(await post<Result>("/stats/scenarios/import", { csv, source: source.trim() }));
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Dosya yüklenemedi");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mt-6">
      <h2 className="text-h3 font-semibold">Ham CSV içe aktar</h2>
      <p className="mt-1 text-body text-ink-2">
        Başka bir bilgisayardan aldığınız &quot;Ham veri CSV&quot; dosyasını buraya ekleyin. Her bilgisayar için farklı bir kaynak adı yazın (örn. lab1-pc3). Aynı kaynak adıyla aynı dosyayı tekrar yüklemek sonuçları çoğaltmaz.
      </p>
      <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-[200px_1fr_auto] sm:items-end">
        <Field label="Kaynak adı">
          <input className={inputCls} value={source} onChange={(e) => setSource(e.target.value)} maxLength={30} placeholder="lab1-pc3" required />
        </Field>
        <Field label="CSV dosyası">
          <input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required className="text-body" />
        </Field>
        <Button type="submit" disabled={busy || !file || !source.trim()}>{busy ? "Yükleniyor" : "İçe aktar"}</Button>
      </form>
      <ErrorText>{error}</ErrorText>
      {result && (
        <div className="mt-3 text-body" role="status">
          <p>
            {result.imported} / {result.rows} satır eklendi ({result.createdStudents} yeni öğrenci kaydı, {result.createdClasses} yeni sınıf).
          </p>
          {result.errors.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-ink-2">
              {result.errors.map((m) => <li key={m}>{m}</li>)}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}
