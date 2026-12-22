// Yerel paketi üretir: paket/akran-destek (klasör) ve paket/akran-destek-paket.zip
// Kullanım: node scripts/build-paket.mjs   (depo kökünden)
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const out = join(root, "paket/akran-destek");
const NODE_VERSION = process.env.PAKET_NODE_VERSION ?? "22.23.5";
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: "inherit", cwd: root, ...opts });

rmSync(join(root, "paket"), { recursive: true, force: true });
mkdirSync(join(out, "app/api"), { recursive: true });

// 1) API: tek dosya. PGlite'ın WASM dosyaları paketlenemediği için ayrı kopyalanır.
console.log("[1/5] API paketleniyor");
await build({
  entryPoints: [join(root, "apps/api/src/server-local.ts")],
  outfile: join(out, "app/api/server.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  external: ["@electric-sql/pglite"],
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  logLevel: "warning",
});
cpSync(join(root, "apps/api/drizzle"), join(out, "app/api/drizzle"), { recursive: true });
cpSync(join(root, "apps/api/node_modules/@electric-sql/pglite"), join(out, "app/api/node_modules/@electric-sql/pglite"), { recursive: true, dereference: true });

// 2) Web: bağımsız (standalone) çıktı, API aynı origin üzerinden /api ile
console.log("[2/5] Web derleniyor");
rmSync(join(root, "apps/web/.next"), { recursive: true, force: true });
sh("pnpm", ["--filter", "@akran/web", "build"], { env: { ...process.env, AKRAN_PAKET: "1", NEXT_PUBLIC_API_URL: "/api", NEXT_TELEMETRY_DISABLED: "1" } });
const standalone = join(root, "apps/web/.next/standalone");
cpSync(standalone, join(out, "app/web"), { recursive: true, dereference: true });
cpSync(join(root, "apps/web/.next/static"), join(out, "app/web/apps/web/.next/static"), { recursive: true });
if (existsSync(join(root, "apps/web/public"))) cpSync(join(root, "apps/web/public"), join(out, "app/web/apps/web/public"), { recursive: true });
// pnpm'de next'in bağımlılıkları (styled-jsx, @swc/helpers, postcss...) .pnpm içinde next'in yanında durur; next
// kopyalanınca bu yan bağlantı kaybolur. Aynı bağımlılıkları apps/web/node_modules altına da yerleştir.
{
  const pnpmDir = join(out, "app/web/node_modules/.pnpm");
  const nextDir = readdirSync(pnpmDir).find((n) => n.startsWith("next@"));
  const sib = join(pnpmDir, nextDir, "node_modules");
  const dest = join(out, "app/web/apps/web/node_modules");
  for (const n of readdirSync(sib)) {
    if (n === "next") continue;
    const names = n.startsWith("@") ? readdirSync(join(sib, n)).map((m) => join(n, m)) : [n];
    for (const m of names) if (!existsSync(join(dest, m))) cpSync(join(sib, m), join(dest, m), { recursive: true, dereference: true });
  }
}
// Windows 260 karakter yol sınırı: .pnpm altındaki uzun klasör adlarını kısalt (Node çözümlemesi klasör adına değil
// node_modules sırasına bakar, bu yüzden güvenli). Zip'i Downloads gibi uzun yollara açan kullanıcılar için.
{
  const pnpmDir = join(out, "app/web/node_modules/.pnpm");
  readdirSync(pnpmDir).forEach((n, i) => renameSync(join(pnpmDir, n), join(pnpmDir, `d${i}`)));
  renameSync(pnpmDir, join(out, "app/web/node_modules/_p"));
  // next'in .pnpm içindeki kopyası apps/web/node_modules/next ile aynı; çift tutmaya gerek yok (yer ve yol uzunluğu)
  for (const n of readdirSync(join(out, "app/web/node_modules/_p"))) rmSync(join(out, "app/web/node_modules/_p", n, "node_modules/next"), { recursive: true, force: true });
}
// derleme makinesine özgü (Linux) ikili dosyalar Windows'ta işe yaramaz ve yer kaplar
for (const dir of ["node_modules/@next", "node_modules/@img"]) {
  const base = join(out, "app/web", dir);
  if (!existsSync(base)) continue;
  for (const n of readdirSync(base)) if (/^(swc-|sharp-)/.test(n) || dir.endsWith("@img")) rmSync(join(base, n), { recursive: true, force: true });
}

// 3) Taşınabilir Windows Node
console.log(`[3/5] Windows Node ${NODE_VERSION} indiriliyor`);
const tmp = join(tmpdir(), `akran-node-${Date.now()}`);
mkdirSync(tmp, { recursive: true });
sh("npm", ["pack", `node-win-x64@${NODE_VERSION}`, "--silent"], { cwd: tmp });
const tgz = readdirSync(tmp).find((f) => f.endsWith(".tgz"));
sh("tar", ["-xzf", join(tmp, tgz), "-C", tmp]);
mkdirSync(join(out, "node"), { recursive: true });
cpSync(join(tmp, "package/bin/node.exe"), join(out, "node/node.exe"));
for (const f of ["LICENSE", "README.md"]) if (existsSync(join(tmp, "package", f))) cpSync(join(tmp, "package", f), join(out, "node", f === "LICENSE" ? "LICENSE" : "NODE-README.md"));

// 4) Başlatıcı ve betikler (Windows: CRLF)
console.log("[4/5] Betikler yaziliyor");
cpSync(join(root, "scripts/paket/baslat.mjs"), join(out, "app/baslat.mjs"));
const crlf = (s) => s.replace(/\r?\n/g, "\r\n");
const head = `@echo off
setlocal
cd /d "%~dp0"
title Akran Destek
`;
writeFileSync(join(out, "baslat-yerel.bat"), crlf(`${head}"%~dp0node\\node.exe" "%~dp0app\\baslat.mjs"
echo.
echo Uygulama kapandi.
pause
`));
writeFileSync(join(out, "baslat-ag.bat"), crlf(`${head}"%~dp0node\\node.exe" "%~dp0app\\baslat.mjs" --ag
echo.
echo Uygulama kapandi.
pause
`));
writeFileSync(join(out, "sifirla.bat"), crlf(`${head}echo Bu islem mevcut tum verileri (hesaplar, sonuclar) "veri-yedek-..." klasorune tasir
echo ve temiz bir veritabani ile baslatir. Once CSV dosyalarini indirdiginizden emin olun.
echo Uygulama acikse once kapatin.
set /p ONAY=Devam etmek icin EVET yazin: 
if /i not "%ONAY%"=="EVET" goto :iptal
if not exist "%~dp0veri" goto :yok
for /f "tokens=*" %%i in ('"%~dp0node\\node.exe" -e "console.log(new Date().toISOString().slice(0,16).replace(/[:T]/g,'-'))"') do set TS=%%i
move "%~dp0veri" "%~dp0veri-yedek-%TS%" >nul
echo Tamam. Veriler "veri-yedek-%TS%" klasorune tasindi. Uygulama bir sonraki acilista temiz baslar.
echo Yedek klasorunde ogrenci cevaplari var; isiniz bitince klasoru silin.
goto :son
:yok
echo Veri klasoru yok, yapilacak bir sey yok.
goto :son
:iptal
echo Iptal edildi.
:son
pause
`));
writeFileSync(join(out, "verileri-sil.bat"), crlf(`${head}echo DIKKAT: "veri" ve "veri-yedek-..." klasorleri KALICI olarak silinecek (ogrenci cevaplari dahil).
echo CSV dosyalarini indirdiyseniz devam edin. Uygulama acikse once kapatin.
set /p ONAY=Devam etmek icin SIL yazin: 
if /i not "%ONAY%"=="SIL" goto :iptal
if exist "%~dp0veri" rmdir /s /q "%~dp0veri"
for /d %%d in ("%~dp0veri-yedek-*") do rmdir /s /q "%%d"
if exist "%~dp0ILK-KURULUM-BILGILERI.txt" del "%~dp0ILK-KURULUM-BILGILERI.txt"
echo Silindi.
goto :son
:iptal
echo Iptal edildi.
:son
pause
`));
writeFileSync(join(out, "KULLANIM.txt"), "﻿" + crlf(readKullanim()));

function readKullanim() {
  return execFileSync("cat", [join(root, "scripts/paket/KULLANIM.txt")], { encoding: "utf8" });
}

// 5) Zip
console.log("[5/5] Zip olusturuluyor");
sh("zip", ["-qr", "akran-destek-paket.zip", "akran-destek"], { cwd: join(root, "paket") });
console.log("\nHazir: paket/akran-destek-paket.zip");
