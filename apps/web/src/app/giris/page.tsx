"use client";

import { useState } from "react";
import Link from "next/link";
import type { TokenPair } from "@akran/shared";
import { Button, Card, ErrorText, Field, inputCls } from "@/components/ui";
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
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-1 text-2xl font-semibold">Akran Destek</h1>
      <p className="mb-6 text-sm text-slate-600">Giriş yap</p>
      <Card>
        <form onSubmit={submit} className="space-y-3">
          <Field label="E-posta">
            <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Şifre">
            <input className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" disabled={busy} className="w-full">
            Giriş
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm text-slate-600">
        Hesabın yok mu?{" "}
        <Link href="/kayit" className="underline">
          Davet koduyla kayıt ol
        </Link>
      </p>
    </main>
  );
}
