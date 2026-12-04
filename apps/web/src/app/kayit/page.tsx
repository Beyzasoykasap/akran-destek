"use client";

import { useState } from "react";
import Link from "next/link";
import type { TokenPair } from "@akran/shared";
import { Button, Card, ErrorText, Field, inputCls } from "@/components/ui";
import { post } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type Kind = "student" | "parent" | "staff";

export default function RegisterPage() {
  const { signIn } = useAuth();
  const [kind, setKind] = useState<Kind>("student");
  const [form, setForm] = useState({
    schoolCode: "",
    classCode: "",
    parentLinkCode: "",
    staffCode: "",
    role: "counselor",
    displayName: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const base = { displayName: form.displayName, email: form.email, password: form.password };
    const body =
      kind === "student"
        ? { ...base, schoolCode: form.schoolCode, classCode: form.classCode }
        : kind === "parent"
          ? { ...base, parentLinkCode: form.parentLinkCode }
          : { ...base, staffCode: form.staffCode, role: form.role };
    try {
      signIn(await post<TokenPair>(`/auth/register/${kind}`, body));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const tabs: { k: Kind; label: string }[] = [
    { k: "student", label: "Öğrenci" },
    { k: "parent", label: "Veli" },
    { k: "staff", label: "Okul personeli" },
  ];

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-1 text-2xl font-semibold">Kayıt ol</h1>
      <p className="mb-6 text-sm text-slate-600">Okulundan aldığın davet koduyla</p>
      <div className="mb-3 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.k}
            onClick={() => setKind(t.k)}
            className={`rounded-md px-3 py-1 text-sm ${kind === t.k ? "bg-slate-900 text-white" : "border bg-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Card>
        <form onSubmit={submit} className="space-y-3">
          {kind === "student" && (
            <>
              <Field label="Okul kodu">
                <input className={inputCls} value={form.schoolCode} onChange={set("schoolCode")} required />
              </Field>
              <Field label="Sınıf kodu">
                <input className={inputCls} value={form.classCode} onChange={set("classCode")} required />
              </Field>
            </>
          )}
          {kind === "parent" && (
            <Field label="Veli bağlantı kodu (öğrencinin profilinde)">
              <input className={inputCls} value={form.parentLinkCode} onChange={set("parentLinkCode")} required />
            </Field>
          )}
          {kind === "staff" && (
            <>
              <Field label="Personel kodu">
                <input className={inputCls} value={form.staffCode} onChange={set("staffCode")} required />
              </Field>
              <Field label="Görev">
                <select className={inputCls} value={form.role} onChange={set("role")}>
                  <option value="counselor">PDR Uzmanı</option>
                  <option value="teacher">Öğretmen</option>
                </select>
              </Field>
            </>
          )}
          <Field label="Ad Soyad">
            <input className={inputCls} value={form.displayName} onChange={set("displayName")} required />
          </Field>
          <Field label="E-posta">
            <input className={inputCls} type="email" value={form.email} onChange={set("email")} required />
          </Field>
          <Field label="Şifre (en az 6 karakter)">
            <input className={inputCls} type="password" value={form.password} onChange={set("password")} required minLength={6} />
          </Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" disabled={busy} className="w-full">
            Kayıt ol
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm text-slate-600">
        <Link href="/giris" className="underline">
          Giriş sayfasına dön
        </Link>
      </p>
    </main>
  );
}
