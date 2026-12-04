"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthUser, Role, TokenPair } from "@akran/shared";
import { api, loadAuth, saveAuth } from "./api";

export type Me = AuthUser & {
  student: { classId: string; className: string; ageGroup: "middle" | "high"; parentLinkCode: string } | null;
};

type AuthState = {
  user: AuthUser | null;
  me: Me | null;
  ready: boolean;
  refreshMe: () => Promise<void>;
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
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();

  const refreshMe = useCallback(async () => {
    try {
      setMe(await api<Me>("/auth/me"));
    } catch {
      setMe(null);
    }
  }, []);

  useEffect(() => {
    const u = loadAuth()?.user ?? null;
    setUser(u);
    setReady(true);
    if (u) void refreshMe();
  }, [refreshMe]);

  const signIn = useCallback(
    (t: TokenPair) => {
      saveAuth(t);
      setUser(t.user);
      void refreshMe();
      router.replace(homeFor(t.user.role));
    },
    [router, refreshMe],
  );

  const signOut = useCallback(() => {
    saveAuth(null);
    setUser(null);
    setMe(null);
    router.replace("/giris");
  }, [router]);

  return <Ctx value={{ user, me, ready, signIn, signOut, refreshMe }}>{children}</Ctx>;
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
