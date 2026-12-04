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
