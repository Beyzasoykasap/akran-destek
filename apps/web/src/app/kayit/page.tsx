"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { TokenPair } from "@akran/shared";
import { Btn, Field, WarnPanel, inputCls } from "@/components/ds";
import { post } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type Kind = "student" | "parent" | "staff" | "school";
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export default function RegisterPage() {
  const { signIn } = useAuth();
  const [kind, setKind] = useState<Kind>("student");
  const [form, setForm] = useState({ schoolCode: "", classCode: "", parentLinkCode: "", staffCode: "", role: "counselor", schoolName: "", displayName: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const base = { displayName: form.displayName, email: form.email, password: form.password };
    const body =
      kind === "student"
        ? { ...base, schoolCode: form.schoolCode.replace(/-/g, ""), classCode: form.classCode.replace(/-/g, "") }
        : kind === "parent"
          ? { ...base, parentLinkCode: form.parentLinkCode.replace(/-/g, "") }
          : kind === "staff"
            ? { ...base, staffCode: form.staffCode, role: form.role }
            : { ...base, schoolName: form.schoolName };
    try {
      signIn(await post<TokenPair>(`/auth/register/${kind}`, body));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const tabs: { k: Kind; label: string }[] = [
    { k: "student", label: "Öğrenci" },
    { k: "parent", label: "Veli" },
    { k: "staff", label: "Personel" },
    { k: "school", label: "Okul yöneticisi" },
  ];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[440px] flex-col px-5 py-8 md:justify-center">
      <div className="flex flex-col gap-6 md:rounded-lg md:border md:border-line md:bg-surface md:p-8">
        <Link href="/giris" className="inline-flex h-12 w-12 items-center justify-center rounded-sm text-ink hover:bg-primary-soft" aria-label="Geri">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="text-display text-ink">Kayıt ol</h1>

        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.k}
              type="button"
              onClick={() => setKind(t.k)}
              className={cx("h-10 rounded-pill px-4 text-body font-semibold", kind === t.k ? "bg-primary text-white" : "border-2 border-field text-ink hover:bg-bg")}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4">
          {kind === "student" && (
            <>
              <Field label="Okul kodu" hint="Öğretmeninden aldığın kod.">
                <input className={inputCls} placeholder="Örn. AKR-2041" value={form.schoolCode} onChange={set("schoolCode")} required />
              </Field>
              <Field label="Sınıf kodu" hint="Öğretmeninden aldığın kod.">
                <input className={inputCls} placeholder="Örn. 8B-17" value={form.classCode} onChange={set("classCode")} required />
              </Field>
            </>
          )}
          {kind === "parent" && (
            <Field label="Veli bağlantı kodu" hint="Çocuğunun profilinde yazan kod.">
              <input className={inputCls} placeholder="Örn. KX7-4PM" value={form.parentLinkCode} onChange={set("parentLinkCode")} required />
            </Field>
          )}
          {kind === "school" && (
            <Field label="Okul adı" hint="Okulunuzu sisteme ilk kez siz kaydediyorsunuz; davet kodları otomatik üretilir.">
              <input className={inputCls} placeholder="Örn. Cumhuriyet Ortaokulu" value={form.schoolName} onChange={set("schoolName")} required minLength={3} />
            </Field>
          )}
          {kind === "staff" && (
            <>
              <Field label="Personel kodu" hint="Okul yönetiminden aldığın kod.">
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
          <Field label="Ad">
            <input className={inputCls} placeholder="Adın" value={form.displayName} onChange={set("displayName")} required autoComplete="name" />
          </Field>
          <Field label="E-posta">
            <input className={inputCls} type="email" placeholder="ad@okul.k12.tr" value={form.email} onChange={set("email")} required autoComplete="email" />
          </Field>
          <Field label="Şifre">
            <input className={inputCls} type="password" placeholder="En az 6 karakter" value={form.password} onChange={set("password")} required minLength={6} autoComplete="new-password" />
          </Field>
          {error && <WarnPanel title={error} />}
          <Btn type="submit" loading={busy} className="mt-2">
            Kayıt ol
          </Btn>
        </form>
      </div>
    </main>
  );
}
