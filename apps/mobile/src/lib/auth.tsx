import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AuthUser, TokenPair } from "@akran/shared";
import { api, loadAuth, saveAuth } from "./api";

export type Me = AuthUser & {
  student: { classId: string; className: string; ageGroup: "middle" | "high"; parentLinkCode: string } | null;
};

type AuthState = {
  user: AuthUser | null;
  me: Me | null;
  ready: boolean;
  signIn: (t: TokenPair) => Promise<void>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  const refreshMe = useCallback(async () => {
    try {
      setMe(await api<Me>("/auth/me"));
    } catch {
      setMe(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const t = await loadAuth();
      setUser(t?.user ?? null);
      setReady(true);
      if (t) void refreshMe();
    })();
  }, [refreshMe]);

  const signIn = useCallback(
    async (t: TokenPair) => {
      await saveAuth(t);
      setUser(t.user);
      void refreshMe();
    },
    [refreshMe],
  );

  const signOut = useCallback(async () => {
    await saveAuth(null);
    setUser(null);
    setMe(null);
  }, []);

  return <Ctx.Provider value={{ user, me, ready, signIn, signOut, refreshMe }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be inside AuthProvider");
  return v;
}
