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
