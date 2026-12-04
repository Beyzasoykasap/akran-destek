"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Btn, Field, inputCls } from "@/components/ds";
import { ParentShell } from "@/components/student-shell";
import { post } from "@/lib/api";

export default function AddStudent() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await post("/parent/link", { parentLinkCode: code.replace(/-/g, "").trim() });
      router.push("/veli/profil");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <ParentShell bare>
      <div className="mx-auto flex max-w-[640px] flex-col gap-5">
        <Link href="/veli/profil" className="inline-flex h-12 items-center gap-2 self-start text-body font-semibold text-ink hover:text-primary">
          <ArrowLeft className="h-6 w-6" /> Profil
        </Link>
        <div>
          <h1 className="text-display text-ink">Öğrenci ekle</h1>
          <p className="mt-1 text-body text-ink-2">Çocuğunuzun Profil ekranındaki bağlantı kodunu girin.</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Bağlantı kodu" error={error ?? undefined}>
            <input className={inputCls} placeholder="Örn. KX7-4PM" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required autoFocus />
          </Field>
          <Btn type="submit" loading={busy} disabled={code.replace(/-/g, "").length < 6}>
            Ekle
          </Btn>
          <Link href="/veli/profil" className="text-center text-body font-semibold text-ink-2 hover:text-ink">
            Vazgeç
          </Link>
        </form>
      </div>
    </ParentShell>
  );
}
