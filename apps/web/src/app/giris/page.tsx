"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import type { TokenPair } from "@akran/shared";
import { Btn, Field, WarnPanel, inputCls } from "@/components/ds";
import { post } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      signIn(await post<TokenPair>("/auth/login", { email, password }));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[440px] flex-col px-5 py-8 md:justify-center">
      <div className="flex flex-col gap-6 md:rounded-lg md:border md:border-line md:bg-surface md:p-8">
        <Link href="/" className="flex items-center gap-2 text-title text-primary">
          <CheckCircle2 className="h-7 w-7" strokeWidth={2.5} /> Akran Destek
        </Link>
        <div>
          <h1 className="text-display text-ink">Hoş geldin</h1>
          <p className="mt-1 text-body text-ink-2">Hesabınla giriş yap.</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Kullanıcı adı veya e-posta">
            <input className={inputCls} type="text" inputMode="email" autoCapitalize="none" autoCorrect="off" placeholder="7b-001 veya ad@okul.k12.tr" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
          </Field>
          <Field label="Şifre">
            <input className={inputCls} type="password" placeholder="Şifren" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </Field>
          {error && <WarnPanel title={error} />}
          <Btn type="submit" loading={busy} className="mt-2">
            Giriş yap
          </Btn>
        </form>
        <Link href="/kayit" className="text-center text-body font-semibold text-primary hover:underline">
          Davet koduyla kayıt ol
        </Link>
      </div>
    </main>
  );
}
