/**
 * Uçtan uca akış testleri. Seed'lenmiş DB gerekir:
 *   pnpm db:up && pnpm db:reset   (kökten)
 *   pnpm --filter @akran/api test
 */
import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { db, sql } from "../src/db/client";
import { reports } from "../src/db/schema";

const app = createApp();
const PASSWORD = "123456";

async function login(email: string) {
  const res = await request(app).post("/auth/login").send({ email, password: PASSWORD });
  expect(res.status).toBe(200);
  return res.body.accessToken as string;
}

let studentToken: string;
let counselorToken: string;
let teacherToken: string;

beforeAll(async () => {
  studentToken = await login("ogrenci1@demo.okul");
  counselorToken = await login("pdr@demo.okul");
  teacherToken = await login("ogretmen@demo.okul");
});

afterAll(async () => {
  await sql.end();
});

describe("auth", () => {
  it("yanlış şifre 401 döner", async () => {
    const res = await request(app).post("/auth/login").send({ email: "pdr@demo.okul", password: "yanlis1" });
    expect(res.status).toBe(401);
  });

  it("öğrenci davet koduyla kayıt olur ve veli bağlantı kodu alır", async () => {
    const email = `test-${Date.now()}@demo.okul`;
    const res = await request(app).post("/auth/register/student").send({
      schoolCode: "DEMO2026",
      classCode: "SINIF7B",
      displayName: "Test Öğrenci",
      email,
      password: PASSWORD,
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("student");

    const me = await request(app).get("/auth/me").set("Authorization", `Bearer ${res.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.student.className).toBe("7-B");
    expect(me.body.student.parentLinkCode).toHaveLength(8);
  });

  it("geçersiz sınıf kodu 400 döner", async () => {
    const res = await request(app).post("/auth/register/student").send({
      schoolCode: "DEMO2026",
      classCode: "YOKBOYLE",
      displayName: "X Y",
      email: `x-${Date.now()}@demo.okul`,
      password: PASSWORD,
    });
    expect(res.status).toBe(400);
  });
});

describe("bildirim → vaka akışı", () => {
  let anonymousReportId: string;
  let namedReportId: string;
  let caseId: string;

  it("anonim bildirimde reporter_id DB'ye yazılmaz", async () => {
    const res = await request(app)
      .post("/reports")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ type: "witness", description: "Test: koridorda bir arkadaşıma sürekli lakap takılıyor.", isAnonymous: true });
    expect(res.status).toBe(201);
    anonymousReportId = res.body.id;

    const row = await db.query.reports.findFirst({ where: eq(reports.id, anonymousReportId) });
    expect(row?.isAnonymous).toBe(true);
    expect(row?.reporterId).toBeNull();
  });

  it("kimlikli bildirimde reporter_id dolar", async () => {
    const res = await request(app)
      .post("/reports")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ type: "bullying", description: "Test: sınıf grubunda hakkımda mesajlar paylaşılıyor.", isAnonymous: false });
    expect(res.status).toBe(201);
    namedReportId = res.body.id;

    const row = await db.query.reports.findFirst({ where: eq(reports.id, namedReportId) });
    expect(row?.reporterId).not.toBeNull();
  });

  it("öğretmen bildirim listesini göremez (403)", async () => {
    const res = await request(app).get("/reports").set("Authorization", `Bearer ${teacherToken}`);
    expect(res.status).toBe(403);
  });

  it("PDR listede anonim bildirimi reporter olmadan görür", async () => {
    const res = await request(app).get("/reports?status=new").set("Authorization", `Bearer ${counselorToken}`);
    expect(res.status).toBe(200);
    const anon = res.body.find((r: { id: string }) => r.id === anonymousReportId);
    expect(anon).toBeDefined();
    expect(anon.reporter).toBeNull();
    expect(anon.class.name).toBe("7-B");
    const named = res.body.find((r: { id: string }) => r.id === namedReportId);
    expect(named.reporter.displayName).toBe("Elif");
  });

  it("PDR vaka açar; bildirim case_opened olur ve 14 gün sonrasına takip düşer", async () => {
    const res = await request(app)
      .post("/cases")
      .set("Authorization", `Bearer ${counselorToken}`)
      .send({ reportId: namedReportId, title: "Test vakası", riskLevel: "high" });
    expect(res.status).toBe(201);
    caseId = res.body.id;
    expect(res.body.followUps).toHaveLength(1);

    const due = new Date(res.body.followUps[0].dueAt);
    const diffDays = Math.round((due.getTime() - Date.now()) / 86_400_000);
    expect(diffDays).toBe(14);

    const rep = await request(app).get(`/reports/${namedReportId}`).set("Authorization", `Bearer ${counselorToken}`);
    expect(rep.body.status).toBe("case_opened");
  });

  it("PDR vakaya öğrenci ve not ekler", async () => {
    const studentsRes = await request(app).get("/school/students").set("Authorization", `Bearer ${counselorToken}`);
    const elif = studentsRes.body.find((s: { displayName: string }) => s.displayName === "Elif");

    const add = await request(app)
      .post(`/cases/${caseId}/students`)
      .set("Authorization", `Bearer ${counselorToken}`)
      .send({ studentId: elif.id, role: "victim" });
    expect(add.status).toBe(200);
    expect(add.body.students[0].role).toBe("victim");

    const note = await request(app)
      .post(`/cases/${caseId}/notes`)
      .set("Authorization", `Bearer ${counselorToken}`)
      .send({ studentId: elif.id, note: "İlk görüşme yapıldı." });
    expect(note.status).toBe(201);
    expect(note.body.notes[0].note).toBe("İlk görüşme yapıldı.");
  });

  it("öğrenci vaka oluşturamaz (403)", async () => {
    const res = await request(app).post("/cases").set("Authorization", `Bearer ${studentToken}`).send({ title: "x" });
    expect(res.status).toBe(403);
  });

  it("vaka kapatılınca closedAt dolar", async () => {
    const res = await request(app)
      .patch(`/cases/${caseId}`)
      .set("Authorization", `Bearer ${counselorToken}`)
      .send({ status: "closed" });
    expect(res.status).toBe(200);
    expect(res.body.closedAt).not.toBeNull();
  });
});
