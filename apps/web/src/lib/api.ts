import type { TokenPair } from "@akran/shared";

/** Web LAN IP'si üzerinden açılınca (telefon, projeksiyon) localhost API'si yerine aynı makineye git */
function resolveApiUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
  // Yerel paket: API aynı origin üzerinden "/api" yoluyla (Next rewrites) erişilir; tek port, CORS yok
  if (configured.startsWith("/")) return typeof window === "undefined" ? configured : `${window.location.origin}${configured}`;
  if (typeof window === "undefined") return configured;
  const url = new URL(configured);
  const pageHost = window.location.hostname;
  if (url.hostname === "localhost" && pageHost !== "localhost") url.hostname = pageHost;
  return url.origin;
}

export const API_URL = resolveApiUrl();
const STORAGE_KEY = "akran.auth";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function loadAuth(): TokenPair | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TokenPair) : null;
  } catch {
    return null;
  }
}

export function saveAuth(t: TokenPair | null) {
  if (typeof window === "undefined") return;
  if (t) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
  else window.localStorage.removeItem(STORAGE_KEY);
}

async function rawFetch(path: string, init: RequestInit, token?: string) {
  return fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
}

/** Yetkili istek: access token süresi dolmuşsa refresh dener, sonra tekrar dener */
async function authedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  let auth = loadAuth();
  let res = await rawFetch(path, init, auth?.accessToken);

  if (res.status === 401 && auth?.refreshToken) {
    const r = await rawFetch("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken: auth.refreshToken }) });
    if (r.ok) {
      auth = (await r.json()) as TokenPair;
      saveAuth(auth);
      res = await rawFetch(path, init, auth.accessToken);
    } else {
      saveAuth(null);
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? `API ${res.status}`, body.details);
  }
  return res;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  return (await authedFetch(path, init)).json() as Promise<T>;
}

/** Yetkili metin/CSV isteği (tarayıcıdan indirme için) */
export async function apiText(path: string): Promise<string> {
  return (await authedFetch(path)).text();
}

export const post = <T>(path: string, body: unknown) => api<T>(path, { method: "POST", body: JSON.stringify(body) });
export const patch = <T>(path: string, body: unknown) => api<T>(path, { method: "PATCH", body: JSON.stringify(body) });

/** CSV'yi yetkili çekip indirir. fetch().text() baştaki BOM'u atar; Türkçe Excel için geri eklenir. */
export async function downloadCsv(path: string, filename: string, onError: (m: string) => void) {
  try {
    const text = await apiText(path);
    const url = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    onError((e as Error).message);
  }
}
