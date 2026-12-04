"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, ErrorText, Field, inputCls } from "@/components/ui";
import { api, post } from "@/lib/api";

type Q = { id: string; text: string; scale: number };
type Cls = { id: string; name: string };

export default function NewSurvey() {
  const router = useRouter();
  const [classes, setClasses] = useState<Cls[]>([]);
  const [classId, setClassId] = useState("");
  const [title, setTitle] = useState("Bu hafta sınıfımız nasıldı?");
  const [questions, setQuestions] = useState<Q[]>([]);
  const [closesIn, setClosesIn] = useState("7");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Cls[]>("/school/classes").then((c) => {
      setClasses(c);
      setClassId(c[0]?.id ?? "");
    });
    api<Q[]>("/pulse/template").then(setQuestions);
  }, []);

  const setQ = (i: number, text: string) => setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, text } : q)));
  const addQ = () => setQuestions((qs) => [...qs, { id: `q${qs.length + 1}`, text: "", scale: 5 }]);
  const removeQ = (i: number) => setQuestions((qs) => qs.filter((_, j) => j !== i).map((q, j) => ({ ...q, id: `q${j + 1}` })));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const closesAt = closesIn ? new Date(Date.now() + Number(closesIn) * 86_400_000).toISOString() : undefined;
      const s = await post<{ id: string }>("/pulse", { classId, title, questions, closesAt });
      router.push(`/ogretmen/anketler/${s.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h2 className="text-xl font-semibold">Yeni nabız anketi</h2>
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Sınıf">
              <select className={inputCls} value={classId} onChange={(e) => setClassId(e.target.value)} required>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Kaç gün açık kalsın?">
              <input className={inputCls} type="number" min={1} max={30} value={closesIn} onChange={(e) => setClosesIn(e.target.value)} />
            </Field>
          </div>
          <Field label="Başlık">
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} required />
          </Field>
          <div className="space-y-2">
            <p className="text-sm text-slate-600">Sorular (1 = hiç katılmıyorum … 5 = tamamen katılıyorum)</p>
            {questions.map((q, i) => (
              <div key={q.id} className="flex gap-2">
                <span className="w-8 shrink-0 pt-2 text-sm text-slate-400">{i + 1}.</span>
                <input className={inputCls} value={q.text} onChange={(e) => setQ(i, e.target.value)} required minLength={3} />
                <button type="button" onClick={() => removeQ(i)} className="text-sm text-slate-400 hover:text-red-700" disabled={questions.length <= 1}>
                  Sil
                </button>
              </div>
            ))}
            {questions.length < 8 && (
              <button type="button" onClick={addQ} className="text-sm underline">
                Soru ekle
              </button>
            )}
          </div>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" disabled={busy || !classId}>
            Anketi aç
          </Button>
        </form>
      </Card>
      <p className="text-sm text-slate-500">Öğrenciler ana sayfalarında anketi görür. Cevaplar anonimdir; yalnızca sınıf toplamı görünür.</p>
    </div>
  );
}
