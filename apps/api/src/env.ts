import "dotenv/config";

function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing env: ${name}`);
  return v;
}

export const env = {
  DATABASE_URL: req("DATABASE_URL", "postgres://akran:akran@localhost:5433/akran_destek"),
  JWT_ACCESS_SECRET: req("JWT_ACCESS_SECRET", "dev-access-secret"),
  JWT_REFRESH_SECRET: req("JWT_REFRESH_SECRET", "dev-refresh-secret"),
  /** "postgres" (varsayılan, geliştirme) ya da "pglite" (gömülü, kurulumsuz yerel paket) */
  DB_DRIVER: req("DB_DRIVER", "postgres") as "postgres" | "pglite",
  /** pglite veri dizini (ya da testler için "memory://") */
  PGLITE_DIR: req("PGLITE_DIR", "./veri"),
  /** Dinlenen adres. Geliştirmede 0.0.0.0 (telefon erişimi); yerel pakette 127.0.0.1 (yalnızca web sunucusu erişir) */
  API_HOST: req("API_HOST", "0.0.0.0"),
  API_PORT: Number(req("API_PORT", "4000")),
  NODE_ENV: process.env.NODE_ENV ?? "development",
};
