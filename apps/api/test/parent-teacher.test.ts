import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { sql } from "../src/db/client";

const app = createApp();
const login = async (email: string) => (await request(app).post("/auth/login").send({ email, password: "123456" })).body.accessToken as string;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

let parent4: string; // Mert'in velisi (açık vaka var)
let parent1: string; // Elif'in velisi
let counselor: string;
let teacher: string;
let student1: string; // 7-B

beforeAll(async () => {
  [parent4, parent1, counselor, teacher, student1] = await Promise.all([
    login("veli4@demo.okul"),
    login("veli1@demo.okul"),
    login("pdr@demo.okul"),
    login("ogretmen@demo.okul"),
    login("ogrenci1@demo.okul"),
  ]);
});
afterAll(async () => {
  await sql.end();
});

describe("veli", () => {
  it("çocuğunu ve yalnızca süreç aşamasını görür; vaka detayı dönmez", async () => {
    const res = await request(app).get("/parent/children").set(auth(parent4));
    expect(res.status).toBe(200);
    expect(res.body.steps).toHaveLength(4);
    const mert = res.body.children.find((c: { displayName: string }) => c.displayName === "Mert");
    expect(mert.process).toEqual({ active: true, step: 3, label: "Görüşme ve plan" });
    expect(JSON.stringify(res.body)).not.toMatch(/risk|note|not\b|siber/i);
  });

  it("süreç olmayan çocuk için active=false", async () => {
    const res = await request(app).get("/parent/children").set(auth(parent1));
    expect(res.body.children[0].process.active).toBe(false);
  });

  it("bağlantı koduyla ikinci öğrenci ekler", async () => {
    const res = await request(app).post("/parent/link").set(auth(parent1)).send({ parentLinkCode: "VELI0002" });
    expect(res.status).toBe(201);
    const list = await request(app).get("/parent/children").set(auth(parent1));
    expect(list.body.children).toHaveLength(2);
  });

  it("öğrenci veli uç noktalarına erişemez", async () => {
    expect((await request(app).get("/parent/children").set(auth(student1))).status).toBe(403);
  });
});

describe("mesajlar", () => {
  it("veli PDR ile sohbeti görür ve mesaj gönderir; PDR okunmamış sayısını görür", async () => {
    const before = await request(app).get("/messages").set(auth(parent4));
    expect(before.body.with.role).toBe("counselor");
    expect(before.body.messages.length).toBeGreaterThanOrEqual(2);

    const sent = await request(app).post("/messages").set(auth(parent4)).send({ body: "Yarın 10:00 uygun." });
    expect(sent.status).toBe(201);

    const threads = await request(app).get("/messages/threads").set(auth(counselor));
    const t = threads.body.find((x: { displayName: string }) => x.displayName === "Mert'in Velisi");
    expect(t.unread).toBeGreaterThanOrEqual(1);
    expect(t.lastBody).toBe("Yarın 10:00 uygun.");

    const thread = await request(app).get(`/messages?with=${t.parentId}`).set(auth(counselor));
    expect(thread.body.messages.at(-1).mine).toBe(false);

    const after = await request(app).get("/messages/threads").set(auth(counselor));
    expect(after.body.find((x: { parentId: string }) => x.parentId === t.parentId).unread).toBe(0);
  });
});

describe("nabız anketi", () => {
  it("öğretmen şablondan anket açar, öğrenci bir kez cevaplar, öğretmen toplu sonucu görür", async () => {
    const classes = await request(app).get("/school/classes").set(auth(teacher));
    const cls = classes.body.find((c: { name: string }) => c.name === "10-A");
    const template = await request(app).get("/pulse/template").set(auth(teacher));
    const created = await request(app).post("/pulse").set(auth(teacher)).send({ classId: cls.id, title: "Test anketi", questions: template.body.slice(0, 2) });
    expect(created.status).toBe(201);

    const s4 = await login("ogrenci4@demo.okul");
    const open = await request(app).get("/pulse").set(auth(s4));
    const mine = open.body.find((s: { id: string }) => s.id === created.body.id);
    expect(mine.answered).toBe(false);

    const ans = await request(app).post(`/pulse/${created.body.id}/answers`).set(auth(s4)).send({ answers: { q1: 4, q2: 5 } });
    expect(ans.status).toBe(201);
    const again = await request(app).post(`/pulse/${created.body.id}/answers`).set(auth(s4)).send({ answers: { q1: 1, q2: 1 } });
    expect(again.status).toBe(400);

    const result = await request(app).get(`/pulse/${created.body.id}`).set(auth(teacher));
    expect(result.body.answerCount).toBe(1);
    expect(result.body.results[0]).toMatchObject({ id: "q1", avg: 4, dist: [0, 0, 0, 1, 0] });
    expect(JSON.stringify(result.body)).not.toContain("ogrenci4");
  });

  it("7-B öğrencisi 10-A anketini göremez; seed anketi görür", async () => {
    const res = await request(app).get("/pulse").set(auth(student1));
    expect(res.body.some((s: { title: string }) => s.title === "Test anketi")).toBe(false);
    expect(res.body.some((s: { title: string }) => s.title.includes("nasıldı"))).toBe(true);
  });
});
