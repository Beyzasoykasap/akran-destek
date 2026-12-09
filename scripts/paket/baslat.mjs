// Akran Destek yerel paket başlatıcısı: API'yi ve web'i başlatır, adresleri yazar.
// Çalışma: baslat-yerel.bat / baslat-ag.bat tarafından, paketle gelen node.exe ile çağrılır.
import { spawn } from "node:child_process";
import { networkInterfaces } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const node = process.execPath;
const ag = process.argv.includes("--ag");
const WEB_PORT = process.env.WEB_PORT ?? "3000";
const API_PORT = "4000";
const children = [];
let closing = false;

function shutdown(code = 0) {
  if (closing) return;
  closing = true;
  for (const c of children) c.kill();
  setTimeout(() => process.exit(code), 1500);
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

function run(name, file, env, cwd) {
  const c = spawn(node, [file], { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  const tag = (d) => String(d).split(/\r?\n/).filter(Boolean).forEach((l) => console.log(`[${name}] ${l}`));
  c.stdout.on("data", tag);
  c.stderr.on("data", tag);
  c.on("exit", (code) => {
    if (closing) return;
    console.log(`\n${name} beklenmedik sekilde durdu (kod ${code}). Pencereyi kapatip yeniden deneyin.`);
    shutdown(1);
  });
  children.push(c);
}

async function waitFor(url, ms = 90000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

console.log("\n  Akran Destek baslatiliyor. Ilk acilista 20-40 saniye surebilir...\n");

run("API", resolve(here, "api/server.mjs"), { API_PORT, NODE_ENV: "production", AKRAN_KOK: resolve(here, ".."), AKRAN_VERI: resolve(here, "../veri") }, here);
if (!(await waitFor(`http://127.0.0.1:${API_PORT}/health`))) {
  console.log("\n  API baslatilamadi. Yukaridaki hata satirlarina bakin.");
  shutdown(1);
} else {
  // ag modu: diger bilgisayarlar baglanabilir (Windows guvenlik duvari izni ister); yerel mod: yalnizca bu bilgisayar
  const HOSTNAME = ag ? "0.0.0.0" : "127.0.0.1";
  run("WEB", resolve(here, "web/apps/web/server.js"), { PORT: WEB_PORT, HOSTNAME, NODE_ENV: "production" }, resolve(here, "web/apps/web"));
  if (!(await waitFor(`http://127.0.0.1:${WEB_PORT}/giris`))) {
    console.log("\n  Web sunucusu baslatilamadi.");
    shutdown(1);
  } else {
    const lan = Object.values(networkInterfaces())
      .flat()
      .filter((i) => i && i.family === "IPv4" && !i.internal)
      .map((i) => i.address);
    console.log("\n  ============================================================");
    console.log("  UYGULAMA HAZIR. Bu pencereyi calisma boyunca KAPATMAYIN.");
    console.log(`  Bu bilgisayarda:  http://localhost:${WEB_PORT}`);
    if (ag) for (const a of lan) console.log(`  Diger bilgisayar: http://${a}:${WEB_PORT}`);
    else console.log("  (Yalnizca bu bilgisayar. Diger bilgisayarlar icin baslat-ag.bat)");
    console.log("  Kapatmak icin: bu pencerede Ctrl+C veya pencereyi kapatin.");
    console.log("  ============================================================\n");
    if (process.platform === "win32") spawn("cmd", ["/c", "start", "", `http://localhost:${WEB_PORT}`], { stdio: "ignore" });
  }
}
