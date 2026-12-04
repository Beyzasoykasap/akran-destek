import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { sql } from "../src/db/client";

const app = createApp();

async function login(email: string) {
  const res = await request(app).post("/auth/login").send({ email, password: "123456" });
  return res.body.accessToken as string;
}

let middle: string; // 7-B
let high: string; // 10-A

beforeAll(async () => {
  middle = await login("ogrenci1@demo.okul");
  high = await login("ogrenci4@demo.okul");
});
afterAll(async () => {
  await sql.end();
});

describe("içerik", () => {
  it("ortaokul öğrencisi sadece ortaokul içeriklerini görür", async () => {
    const res = await request(app).get("/content").set("Authorization", `Bearer ${middle}`);
    expect(res.status).toBe(200);
    const titles = res.body.map((c: { title: string }) => c.title);
    expect(titles).toContain("Koridordaki Ses");
    expect(titles).not.toContain("Sahte Hesap");
  });

  it("lise öğrencisi ortaokul hikâyesine erişemez (404)", async () => {
    const list = await request(app).get("/content?kind=story").set("Authorization", `Bearer ${middle}`);
    const id = list.body[0].id;
    const res = await request(app).get(`/content/${id}`).set("Authorization", `Bearer ${high}`);
    expect(res.status).toBe(404);
  });

  it("ilerleme kaydedilir, listede görünür ve tamamlanınca işaretlenir", async () => {
    const list = await request(app).get("/content?kind=story").set("Authorization", `Bearer ${middle}`);
    const story = list.body[0];
    expect(story.total).toBeGreaterThan(0);

    let p = await request(app).post(`/content/${story.id}/progress`).set("Authorization", `Bearer ${middle}`).send({ position: 2 });
    expect(p.status).toBe(200);
    expect(p.body).toEqual({ position: 2, completed: false });

    const again = await request(app).get("/content?kind=story").set("Authorization", `Bearer ${middle}`);
    const row = again.body.find((c: { id: string }) => c.id === story.id);
    expect(row.position).toBe(2);
    expect(row.completed).toBe(false);

    p = await request(app)
      .post(`/content/${story.id}/progress`)
      .set("Authorization", `Bearer ${middle}`)
      .send({ position: story.total, completed: true, choices: { q1: "Üzgün" } });
    expect(p.body.completed).toBe(true);

    const detail = await request(app).get(`/content/${story.id}`).set("Authorization", `Bearer ${middle}`);
    expect(detail.body.progress.completed).toBe(true);
    expect(detail.body.progress.choices.q1).toBe("Üzgün");
  });
});
