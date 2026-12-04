import * as SecureStore from "expo-secure-store";
import type { TokenPair } from "@akran/shared";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";
const KEY = "akran.auth";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function loadAuth(): Promise<TokenPair | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    return raw ? (JSON.parse(raw) as TokenPair) : null;
  } catch {
    return null;
  }
}

export async function saveAuth(t: TokenPair | null) {
  if (t) await SecureStore.setItemAsync(KEY, JSON.stringify(t));
  else await SecureStore.deleteItemAsync(KEY);
}

async function rawFetch(path: string, init: RequestInit, token?: string) {
  return fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init.headers ?? {}) },
  });
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let auth = await loadAuth();
  let res = await rawFetch(path, init, auth?.accessToken);

  if (res.status === 401 && auth?.refreshToken) {
    const r = await rawFetch("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken: auth.refreshToken }) });
    if (r.ok) {
      auth = (await r.json()) as TokenPair;
      await saveAuth(auth);
      res = await rawFetch(path, init, auth.accessToken);
    } else {
      await saveAuth(null);
    }
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(res.status, body.error ?? `Sunucu hatası (${res.status})`);
  }
  return (await res.json()) as T;
}

export const post = <T>(path: string, body: unknown) => api<T>(path, { method: "POST", body: JSON.stringify(body) });
