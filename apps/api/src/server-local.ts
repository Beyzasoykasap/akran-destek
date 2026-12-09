/**
 * Yerel paket giriş noktası (tek dosyaya paketlenir; bkz. scripts/build-paket.mjs).
 * Sırayla: veri klasörü + gizli anahtarlar → migration → ilk kurulum verisi → API.
 * Ortam değişkenleri ESM import'larından önce ayarlanmalı; bu yüzden modüller dinamik içe aktarılır.
 */
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(process.env.AKRAN_VERI ?? "veri");
mkdirSync(dataDir, { recursive: true });

process.env.DB_DRIVER = "pglite";
process.env.PGLITE_DIR ??= resolve(dataDir, "db");
process.env.API_HOST ??= "127.0.0.1";

// JWT anahtarları kuruluma özgü ve rastgele olmalı (varsayılan geliştirme anahtarları ağdaki herkesçe bilinir)
const secretsFile = resolve(dataDir, "gizli-anahtarlar.json");
const secrets: { access: string; refresh: string } = existsSync(secretsFile)
  ? JSON.parse(readFileSync(secretsFile, "utf8"))
  : { access: randomBytes(32).toString("hex"), refresh: randomBytes(32).toString("hex") };
if (!existsSync(secretsFile)) writeFileSync(secretsFile, JSON.stringify(secrets));
process.env.JWT_ACCESS_SECRET = secrets.access;
process.env.JWT_REFRESH_SECRET = secrets.refresh;

const { runMigrations, sql } = await import("./db/client");
await runMigrations(process.env.MIGRATIONS_DIR ?? resolve(here, "drizzle"));

const { bootstrapIfEmpty } = await import("./db/bootstrap");
const info = await bootstrapIfEmpty();
if (info.created) {
  const text = `AKRAN DESTEK - ILK KURULUM BILGILERI
(Bu dosyayi not aldiktan sonra silin; sifre baska yerde saklanmaz.)

Yonetici giris:  ${info.adminEmail}
Sifre:           ${info.adminPassword}

Okul kodu (ogrenci kaydi):  ${info.schoolCode}
Personel kodu:              ${info.staffCode}
`;
  writeFileSync(resolve(process.env.AKRAN_KOK ?? process.cwd(), "ILK-KURULUM-BILGILERI.txt"), text);
  console.log("\n" + text);
}

const shutdown = async () => {
  try {
    await sql.end();
  } finally {
    process.exit(0);
  }
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await import("./index");
