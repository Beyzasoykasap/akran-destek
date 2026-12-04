"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthUser, Role, TokenPair } from "@akran/shared";
import { loadAuth, saveAuth } from "./api";

type AuthState = {
  user: AuthUser | null;
  ready: boolean;
  signIn: (t: TokenPair) => void;
  signOut: () => void;
};

const Ctx = createContext<AuthState | null>(null);

/** Rolün ana sayfası */
export function homeFor(role: Role): string {
  switch (role) {
    case "student":
      return "/ogrenci";
    case "counselor":
      return "/pdr";
    case "teacher":
      return "/ogretmen";
    case "parent":
      return "/veli";
    case "admin":
      return "/yonetim";
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setUser(loadAuth()?.user ?? null);
    setReady(true);
  }, []);

  const signIn = useCallback(
    (t: TokenPair) => {
      saveAuth(t);
      setUser(t.user);
      router.replace(homeFor(t.user.role));
    },
    [router],
  );

  const signOut = useCallback(() => {
    saveAuth(null);
    setUser(null);
    router.replace("/giris");
  }, [router]);

  return <Ctx value={{ user, ready, signIn, signOut }}>{children}</Ctx>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be inside AuthProvider");
  return v;
}

/** Sayfayı belirli rollere kilitler; yetkisizse yönlendirir */
export function useRequireRole(...roles: Role[]) {
  const { user, ready } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/giris");
    else if (!roles.includes(user.role)) router.replace(homeFor(user.role));
  }, [ready, user, router, roles]);
  return { user, ready: ready && !!user && roles.includes(user.role) };
}
