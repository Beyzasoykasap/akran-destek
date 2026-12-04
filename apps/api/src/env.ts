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
  API_PORT: Number(req("API_PORT", "4000")),
  NODE_ENV: process.env.NODE_ENV ?? "development",
};
