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
