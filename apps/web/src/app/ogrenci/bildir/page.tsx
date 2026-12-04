"use client";

import { useState } from "react";
import Link from "next/link";
import { LABELS, REPORT_TYPES, type ReportType } from "@akran/shared";
import { Button, Card, ErrorText, Field } from "@/components/ui";
import { post } from "@/lib/api";

export default function ReportPage() {
  const [type, setType] = useState<ReportType>("witness");
  const [description, setDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await post("/reports", { type, description, isAnonymous, channel: "web" });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <p className="text-lg font-medium">Bildirimin PDR uzmanına ulaştı.</p>
        <p className="mt-2 text-sm text-slate-600">
          {isAnonymous ? "Kimliğin kaydedilmedi; sadece sınıfın görünüyor." : "PDR uzmanı seninle iletişime geçebilir."}
        </p>
        <Link href="/ogrenci" className="mt-4 inline-block text-sm underline">
          Ana sayfaya dön
        </Link>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-lg">
      <h2 className="mb-1 text-lg font-medium">Yardım İste / Bildir</h2>
      <p className="mb-4 text-sm text-slate-600">Bu formu sadece okulunun PDR uzmanı görür.</p>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Ne oldu?">
          <div className="space-y-1">
            {REPORT_TYPES.map((t) => (
              <label key={t} className="flex items-center gap-2 text-sm">
                <input type="radio" name="type" checked={type === t} onChange={() => setType(t)} />
                {LABELS.reportType[t]}
              </label>
            ))}
          </div>
        </Field>
        <Field label="Kısaca anlat (en az 10 karakter)">
          <textarea
            className="w-full rounded-md border px-3 py-2 text-sm"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            minLength={10}
            required
          />
        </Field>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} className="mt-0.5" />
          <span>
            <b>Adımı verme.</b> İşaretliyse kimliğin veritabanına hiç yazılmaz; PDR sadece sınıfını görür.
          </span>
        </label>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={busy} className="w-full">
          Gönder
        </Button>
      </form>
    </Card>
  );
}
