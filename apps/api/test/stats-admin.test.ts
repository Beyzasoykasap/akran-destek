import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { sql } from "../src/db/client";

const app = createApp();
const login = async (email: string) => (await request(app).post("/auth/login").send({ email, password: "123456" })).body.accessToken as string;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

let counselor: string;
let admin: string;
let student: string;

beforeAll(async () => {
  [counselor, admin, student] = await Promise.all([login("pdr@demo.okul"), login("admin@demo.okul"), login("ogrenci1@demo.okul")]);
});
afterAll(async () => {
  await sql.end();
});

describe("istatistik", () => {
  it("PDR 30 günlük özet alır; günlük seri 30 eleman, toplamlar tutarlı", async () => {
    const res = await request(app).get("/stats/overview").set(auth(counselor));
    expect(res.status).toBe(200);
    expect(res.body.reports.daily).toHaveLength(30);
    const sum = res.body.reports.daily.reduce((a: number, d: { count: number }) => a + d.count, 0);
    expect(sum).toBe(res.body.reports.total);
    expect(res.body.reports.total).toBeGreaterThanOrEqual(12);
    expect(res.body.cases.open).toBeGreaterThanOrEqual(1);
  });
  it("öğrenci erişemez", async () => {
    expect((await request(app).get("/stats/overview").set(auth(student))).status).toBe(403);
  });
});

describe("yönetim", () => {
  it("admin okul kodlarını, sınıfları ve kullanıcıları görür", async () => {
    const res = await request(app).get("/admin/overview").set(auth(admin));
    expect(res.status).toBe(200);
    expect(res.body.school.code).toBe("DEMO2026");
    expect(res.body.classes.map((c: { name: string }) => c.name)).toEqual(expect.arrayContaining(["7-B", "10-A"]));
    expect(res.body.users.length).toBeGreaterThanOrEqual(10);
  });
  it("sınıf ekler ve kodu yeniler; yeni kodla öğrenci kaydolabilir", async () => {
    const c = await request(app).post("/admin/classes").set(auth(admin)).send({ name: "8-C", gradeLevel: 8 });
    expect(c.status).toBe(201);
    expect(c.body.ageGroup).toBe("middle");
    const r = await request(app).post(`/admin/classes/${c.body.id}/regenerate-code`).set(auth(admin));
    expect(r.body.code).not.toBe(c.body.code);
    const reg = await request(app).post("/auth/register/student").send({ schoolCode: "DEMO2026", classCode: r.body.code, displayName: "Yeni Öğrenci", email: `yeni-${Date.now()}@demo.okul`, password: "123456" });
    expect(reg.status).toBe(201);
  });
  it("PDR admin uç noktasına erişemez", async () => {
    expect((await request(app).get("/admin/overview").set(auth(counselor))).status).toBe(403);
  });
});

describe("okul kaydı", () => {
  it("yeni okul ve yönetici oluşturur; kodlar üretilir; yönetici sınıf ekleyip öğrenci kaydı mümkün olur", async () => {
    const email = `mudur-${Date.now()}@yeniokul.k12.tr`;
    const reg = await request(app).post("/auth/register/school").send({ schoolName: "Test Ortaokulu", displayName: "Test Müdür", email, password: "123456" });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe("admin");
    const t = reg.body.accessToken;
    const ov = await request(app).get("/admin/overview").set(auth(t));
    expect(ov.body.school.name).toBe("Test Ortaokulu");
    expect(ov.body.school.code).toHaveLength(8);
    expect(ov.body.classes).toHaveLength(0);
    const c = await request(app).post("/admin/classes").set(auth(t)).send({ name: "6-A", gradeLevel: 6 });
    const st = await request(app).post("/auth/register/student").send({ schoolCode: ov.body.school.code, classCode: c.body.code, displayName: "Yeni", email: `o-${Date.now()}@yeniokul.k12.tr`, password: "123456" });
    expect(st.status).toBe(201);
    // Diğer okulun verisi görünmez
    const stats = await request(app).get("/stats/overview").set(auth(t));
    expect(stats.body.reports.total).toBe(0);
  });
});

describe("toplu öğrenci hesabı", () => {
  it("admin sınıf için hesap üretir, kullanıcı adıyla giriş yapılır, numaralandırma devam eder", async () => {
    const ov = await request(app).get("/admin/overview").set(auth(admin));
    const cls = ov.body.classes[0] as { id: string; name: string };

    const r1 = await request(app).post(`/admin/classes/${cls.id}/bulk-students`).set(auth(admin)).send({ count: 3 });
    expect(r1.status).toBe(201);
    expect(r1.body.accounts).toHaveLength(3);
    const first = r1.body.accounts[0] as { username: string; password: string };
    expect(first.username).toMatch(/^[a-z0-9]+-\d{3}$/);
    expect(first.password).toHaveLength(6);

    // kullanıcı adıyla (e-posta alanı olmadan) giriş
    const ok = await request(app).post("/auth/login").send({ email: first.username, password: first.password });
    expect(ok.status).toBe(200);
    expect(ok.body.user.role).toBe("student");
    expect(ok.body.user.displayName).toBe(first.username);
    const bad = await request(app).post("/auth/login").send({ email: first.username, password: "yanlis1" });
    expect(bad.status).toBe(401);

    // ikinci üretim kaldığı yerden devam eder, çakışmaz
    const r2 = await request(app).post(`/admin/classes/${cls.id}/bulk-students`).set(auth(admin)).send({ count: 2 });
    const all = [...r1.body.accounts, ...r2.body.accounts].map((a: { username: string }) => a.username);
    expect(new Set(all).size).toBe(5);
  });

  it("yalnızca admin üretir; sınır dışı sayı reddedilir", async () => {
    const ov = await request(app).get("/admin/overview").set(auth(admin));
    const id = ov.body.classes[0].id as string;
    expect((await request(app).post(`/admin/classes/${id}/bulk-students`).set(auth(counselor)).send({ count: 2 })).status).toBe(403);
    expect((await request(app).post(`/admin/classes/${id}/bulk-students`).set(auth(admin)).send({ count: 500 })).status).toBe(400);
  });
});

describe("senaryo sonuçları", () => {
  type Acc = { username: string; password: string };
  const uniq = Date.now().toString(36).slice(-4);

  async function newClass(name: string, count: number) {
    const c = await request(app).post("/admin/classes").set(auth(admin)).send({ name, gradeLevel: 6 });
    const b = await request(app).post(`/admin/classes/${c.body.id}/bulk-students`).set(auth(admin)).send({ count });
    const tokens: string[] = [];
    for (const a of b.body.accounts as Acc[]) {
      const r = await request(app).post("/auth/login").send({ email: a.username, password: a.password });
      tokens.push(r.body.accessToken);
    }
    return { id: c.body.id as string, name, tokens };
  }

  it("sınıf bazında sayımlar doğru; 5'ten az başlayan sınıfta dağılım gizlenir ve toplamdan hariç tutulur", async () => {
    const big = await newClass(`6-A${uniq}`, 6);
    const small = await newClass(`6-B${uniq}`, 3);

    const list = await request(app).get("/content?kind=scenario").set(auth(big.tokens[0]));
    const sc = list.body.find((c: { title: string }) => c.title === "Yeni Gelen") as { id: string };
    const detail = await request(app).get(`/content/${sc.id}`).set(auth(big.tokens[0]));
    const [bystander, intervene, report] = (detail.body.body.nodes[detail.body.body.start].choices as { next: string }[]).map((c) => c.next);

    const save = (t: string, tried: string[], completed = false) =>
      request(app).post(`/content/${sc.id}/progress`).set(auth(t)).send({ position: tried.length, completed, choices: { tried } });
    // büyük sınıf: 6 öğrenciden 5'i başladı
    await save(big.tokens[0], [bystander], true);
    await save(big.tokens[1], [bystander]);
    await save(big.tokens[2], [intervene]);
    await save(big.tokens[3], [report, intervene], true);
    await save(big.tokens[4], [intervene]);
    // küçük sınıf: 3 öğrenci başladı
    for (const t of small.tokens) await save(t, [bystander]);

    const res = await request(app).get("/stats/scenarios").set(auth(counselor));
    expect(res.status).toBe(200);
    expect(res.body.minGroupSize).toBe(5);
    const s = res.body.scenarios.find((x: { id: string }) => x.id === sc.id);
    expect(s.options.map((o: { kind: string }) => o.kind)).toEqual(["passive", "support", "seek_help"]);

    const b = s.classes.find((c: { classId: string }) => c.classId === big.id);
    expect(b.suppressed).toBe(false);
    expect(b.enrolled).toBe(6);
    expect(b.started).toBe(5);
    expect(b.completed).toBe(2);
    expect(b.retried).toBe(1);
    expect(b.first).toEqual({ [bystander]: 2, [intervene]: 2, [report]: 1 });
    expect(b.tried).toEqual({ [bystander]: 2, [intervene]: 3, [report]: 1 });
    expect(b.firstKinds).toEqual({ passive: 2, support: 2, seek_help: 1 });

    const sm = s.classes.find((c: { classId: string }) => c.classId === small.id);
    expect(sm.suppressed).toBe(true);
    expect(sm.started).toBe(3);
    expect(sm.first).toBeUndefined();
    expect(sm.tried).toBeUndefined();

    // toplam, gizlenen sınıfı içermez: gösterilen sınıfların toplamına eşit
    const shown = s.classes.filter((c: { suppressed: boolean }) => !c.suppressed);
    const sumStarted = shown.reduce((a: number, c: { started: number }) => a + c.started, 0);
    expect(s.total.started).toBe(sumStarted);
  });

  it("classId/contentId filtresi çalışır, bireysel veri dönmez", async () => {
    const all = await request(app).get("/stats/scenarios").set(auth(admin));
    const first = all.body.scenarios[0];
    const one = await request(app).get(`/stats/scenarios?contentId=${first.id}`).set(auth(admin));
    expect(one.body.scenarios).toHaveLength(1);
    expect(JSON.stringify(all.body)).not.toMatch(/student|email|password|displayName/i);
  });

  it("yalnızca PDR ve admin görür", async () => {
    expect((await request(app).get("/stats/scenarios").set(auth(student))).status).toBe(403);
    expect((await request(app).get("/stats/scenarios")).status).toBe(401);
  });
});

describe("senaryo CSV dışa aktarma", () => {
  const uniq = Date.now().toString(36).slice(-4);

  it("özet CSV: noktalı virgül, BOM, gizli sınıf işareti; ham CSV yalnızca admin, öğrenci başına satır", async () => {
    const c = await request(app).post("/admin/classes").set(auth(admin)).send({ name: `6-C${uniq}`, gradeLevel: 6 });
    const b = await request(app).post(`/admin/classes/${c.body.id}/bulk-students`).set(auth(admin)).send({ count: 2 });
    const [a1, a2] = b.body.accounts as { username: string; password: string }[];
    const tok = async (a: { username: string; password: string }) => (await request(app).post("/auth/login").send({ email: a.username, password: a.password })).body.accessToken as string;
    const t1 = await tok(a1);
    const list = await request(app).get("/content?kind=scenario").set(auth(t1));
    const sc = list.body.find((x: { title: string }) => x.title === "Yeni Gelen") as { id: string };
    const d = await request(app).get(`/content/${sc.id}`).set(auth(t1));
    const opts = d.body.body.nodes[d.body.body.start].choices as { text: string; next: string }[];
    await request(app).post(`/content/${sc.id}/progress`).set(auth(t1)).send({ position: 2, completed: true, choices: { tried: [opts[0].next, opts[2].next] } });

    // özet: 2 öğrenci < 5 -> gizli
    const sum = await request(app).get("/stats/scenarios/export.csv").set(auth(counselor)).buffer(true).parse((r, cb) => { let s = ""; r.setEncoding("utf8"); r.on("data", (x) => (s += x)); r.on("end", () => cb(null, s)); });
    expect(sum.status).toBe(200);
    expect(sum.headers["content-type"]).toMatch(/text\/csv/);
    const text = sum.body as string;
    expect(text.charCodeAt(0)).toBe(0xfeff);
    const lines = text.slice(1).trim().split("\r\n");
    expect(lines[0]).toBe("senaryo;kademe;sinif;kayitli;baslayan;tamamlayan;farkli_yol_deneyen;secenek;secenek_etiketi;ilk_secim_sayisi;ilk_secim_yuzde;denenen_ogrenci_sayisi");
    const mine = lines.filter((l) => l.includes(`6-C${uniq}`));
    // sınıf iki ortaokul senaryosunda da listelenir; ikisi de gizli
    expect(mine).toHaveLength(2);
    for (const l of mine) expect(l).toContain("gizli (<5 öğrenci)");

    // ham: PDR göremez, admin görür
    expect((await request(app).get("/stats/scenarios/raw.csv").set(auth(counselor))).status).toBe(403);
    const raw = await request(app).get("/stats/scenarios/raw.csv").set(auth(admin)).buffer(true).parse((r, cb) => { let s = ""; r.setEncoding("utf8"); r.on("data", (x) => (s += x)); r.on("end", () => cb(null, s)); });
    expect(raw.status).toBe(200);
    const rawLines = (raw.body as string).slice(1).trim().split("\r\n");
    expect(rawLines[0]).toBe("sinif;kullanici_adi;senaryo;kademe;ilk_secim;ilk_secim_etiketi;denenen_yollar;yol_sayisi;tamamlandi");
    const row = rawLines.find((l) => l.includes(a1.username))!;
    expect(row).toBeDefined();
    const cells = row.split(";");
    expect(cells[1]).toBe(a1.username);
    expect(cells[4]).toBe(opts[0].text.includes(";") ? `"${opts[0].text}"` : opts[0].text);
    expect(cells[5]).toBe("Pasif kalma");
    expect(cells[7]).toBe("2");
    expect(cells[8]).toBe("1");
    // başlamamış öğrenci (a2) ham veride yok
    expect(rawLines.some((l) => l.includes(a2.username))).toBe(false);
    // takma kod: demo (ad-soyadlı) hesaplar gerçek ad yerine kod- ile yazılır
    expect(rawLines.join("\n")).not.toMatch(/ogrenci\d@demo|Elif|Zeynep|Mert|Defne/);
  });
});

describe("senaryo sonuçları okul izolasyonu", () => {
  it("başka okulun yöneticisi bu okulun sınıflarını, sayımlarını ve ham verisini göremez", async () => {
    const email = `izole-${Date.now()}@test.okul`;
    const reg = await request(app).post("/auth/register/school").send({ schoolName: "İzolasyon Test Okulu", displayName: "Müdür", email, password: "123456" });
    expect(reg.status).toBe(201);
    const other = reg.body.accessToken as string;

    const res = await request(app).get("/stats/scenarios").set(auth(other));
    expect(res.status).toBe(200);
    // senaryo içerikleri ortaktır ama hiçbir sınıf/sayım demo okuldan sızmaz
    for (const s of res.body.scenarios) {
      expect(s.classes).toEqual([]);
      expect(s.total).toBeNull();
    }

    const raw = await request(app).get("/stats/scenarios/raw.csv").set(auth(other));
    expect(raw.status).toBe(200);
    expect(raw.text.slice(1).trim().split("\r\n")).toHaveLength(1); // yalnızca başlık satırı

    // demo okulun bir sınıfını filtre olarak vermek de veri döndürmez
    const ov = await request(app).get("/admin/overview").set(auth(admin));
    const demoClass = ov.body.classes[0].id as string;
    const filtered = await request(app).get(`/stats/scenarios?classId=${demoClass}`).set(auth(other));
    for (const s of filtered.body.scenarios) expect(s.classes).toEqual([]);
  });
});

describe("ham CSV içe aktarma", () => {
  const uniq = Date.now().toString(36).slice(-4);
  const rawText = async (t: string) => (await request(app).get("/stats/scenarios/raw.csv").set(auth(t)).buffer(true).parse((r, cb) => { let s = ""; r.setEncoding("utf8"); r.on("data", (x) => (s += x)); r.on("end", () => cb(null, s)); })).body as string;

  it("başka bilgisayarın ham CSV'sini ekler; kaynaklar çakışmaz; aynı kaynak tekrar yüklenince çoğalmaz; hatalar raporlanır", async () => {
    const className = `6-I${uniq}`;
    const c = await request(app).post("/admin/classes").set(auth(admin)).send({ name: className, gradeLevel: 6 });
    const b = await request(app).post(`/admin/classes/${c.body.id}/bulk-students`).set(auth(admin)).send({ count: 3 });
    const accs = b.body.accounts as { username: string; password: string }[];
    const tokens = await Promise.all(accs.map(async (a) => (await request(app).post("/auth/login").send({ email: a.username, password: a.password })).body.accessToken as string));
    const list = await request(app).get("/content?kind=scenario").set(auth(tokens[0]));
    const sc = list.body.find((x: { title: string }) => x.title === "Yeni Gelen") as { id: string };
    const d = await request(app).get(`/content/${sc.id}`).set(auth(tokens[0]));
    const o = (d.body.body.nodes[d.body.body.start].choices as { next: string }[]).map((x) => x.next);
    await request(app).post(`/content/${sc.id}/progress`).set(auth(tokens[0])).send({ position: 1, completed: false, choices: { tried: [o[0]] } });
    await request(app).post(`/content/${sc.id}/progress`).set(auth(tokens[1])).send({ position: 2, completed: true, choices: { tried: [o[1], o[2]] } });

    const all = (await rawText(admin)).replace(/^﻿/, "").trim().split("\r\n");
    const csv = [all[0], ...all.filter((l) => l.startsWith(`${className};`))].join("\r\n") + "\r\n";
    expect(csv.trim().split("\r\n")).toHaveLength(3); // başlık + 2 öğrenci

    const imp = (source: string, text = csv, token = admin) => request(app).post("/stats/scenarios/import").set(auth(token)).send({ csv: text, source });
    const r1 = await imp(`pcx${uniq}`);
    expect(r1.status).toBe(200);
    expect(r1.body).toMatchObject({ rows: 2, imported: 2, createdStudents: 2, createdClasses: 0 });

    // aynı kaynak tekrar: çoğalmaz
    const r2 = await imp(`pcx${uniq}`);
    expect(r2.body).toMatchObject({ imported: 2, createdStudents: 0 });
    // farklı kaynak: aynı kullanıcı adları ayrı öğrenciler olur
    const r3 = await imp(`pcy${uniq}`);
    expect(r3.body).toMatchObject({ imported: 2, createdStudents: 2 });

    const after = (await rawText(admin)).split("\r\n").filter((l) => l.startsWith(`${className};`));
    expect(after).toHaveLength(2 + 4); // 2 özgün + pcx(2) + pcy(2)
    const moved = after.filter((l) => l.includes(`~pcx${uniq};`));
    expect(moved).toHaveLength(2);
    // seçimler ve tamamlama korunur
    const second = moved.find((l) => l.split(";")[7] === "2")!;
    expect(second.split(";")[8]).toBe("1");

    // yeni sınıf adı otomatik oluşturulur ve doğru kademeye düşer
    const newClass = `9-Z${uniq}`;
    const csv2 = csv.replace(new RegExp(`^${className};`, "gm"), `${newClass};`);
    const r4 = await imp(`pcz${uniq}`, csv2);
    expect(r4.body).toMatchObject({ createdClasses: 1, createdStudents: 2 });
    const ov = await request(app).get("/admin/overview").set(auth(admin));
    expect(ov.body.classes.find((x: { name: string }) => x.name === newClass)).toMatchObject({ gradeLevel: 9, ageGroup: "high" });

    // hatalar: bilinmeyen senaryo satırı atlanır ve raporlanır
    const bad = csv.replaceAll("Yeni Gelen", "Olmayan Senaryo");
    const r5 = await imp(`pcb${uniq}`, bad);
    expect(r5.body.imported).toBe(0);
    expect(r5.body.errors[0]).toMatch(/^Satır 2: bilinmeyen senaryo/);
  });

  it("yanlış biçim, yetkisiz kullanıcı ve geçersiz kaynak adı reddedilir", async () => {
    expect((await request(app).post("/stats/scenarios/import").set(auth(admin)).send({ csv: "a;b\r\n1;2\r\n", source: "pc1" })).status).toBe(400);
    expect((await request(app).post("/stats/scenarios/import").set(auth(counselor)).send({ csv: "x", source: "pc1" })).status).toBe(403);
    expect((await request(app).post("/stats/scenarios/import").set(auth(admin)).send({ csv: "x", source: "../etc" })).status).toBe(400);
  });
});
