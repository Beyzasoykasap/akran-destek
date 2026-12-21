import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { sql } from "../src/db/client";

const app = createApp();
const login = async (email: string) => (await request(app).post("/auth/login").send({ email, password: "123456" })).body.accessToken as string;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const H = "kademe;baslik;ozet;durum;secenek;etiket;sonuc;ders";

let admin: string;
let counselor: string;
let student: string;
beforeAll(async () => {
  [admin, counselor, student] = await Promise.all([login("admin@demo.okul"), login("pdr@demo.okul"), login("ogrenci1@demo.okul")]);
});
afterAll(async () => {
  await sql.end();
});

const imp = (csv: string, t = admin) => request(app).post("/content/scenarios/import").set(auth(t)).send({ csv });

describe("senaryo CSV yükleme", () => {
  const uniq = Date.now().toString(36).slice(-5);
  const title = `Test Senaryo ${uniq}`;
  const csv = [
    H,
    `ortaokul;${title};Özet;"Durum; noktalı virgüllü ""metin""";Seçenek A;pasif;Sonuç A;Ders A`,
    `ortaokul;${title};;;Seçenek B;Doğrudan destek;Sonuç B;`,
    `ortaokul;${title};;;Seçenek C;yardim;Sonuç C;`,
  ].join("\r\n");

  it("şablon yalnızca admin için iner ve yüklenebilir biçimdedir", async () => {
    expect((await request(app).get("/content/scenarios/template.csv").set(auth(counselor))).status).toBe(403);
    const t = await request(app).get("/content/scenarios/template.csv").set(auth(admin));
    expect(t.status).toBe(200);
    expect(t.text.replace(/^\uFEFF/, "").startsWith(H)).toBe(true);
    const r = await imp(t.text.replace("Örnek Senaryo", `Sablon ${uniq}`).replaceAll("Örnek Senaryo", `Sablon ${uniq}`));
    expect(r.status).toBe(200);
    expect(r.body.created).toEqual([`Sablon ${uniq}`]);
  });

  it("senaryoyu ekler; öğrenci görür, etiketler öğrenciye sızmaz, çözüp ilerleme kaydedebilir", async () => {
    const r = await imp(csv);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ created: [title], updated: [] });

    const list = await request(app).get("/content?kind=scenario").set(auth(student));
    const sc = list.body.find((x: { title: string }) => x.title === title);
    expect(sc).toBeTruthy();
    expect(sc.total).toBe(3);
    const d = await request(app).get(`/content/${sc.id}`).set(auth(student));
    const start = d.body.body.nodes[d.body.body.start];
    expect(start.text).toBe('Durum; noktalı virgüllü "metin"');
    expect(start.choices.map((c: { text: string }) => c.text)).toEqual(["Seçenek A", "Seçenek B", "Seçenek C"]);
    expect(JSON.stringify(d.body)).not.toContain("passive");
    const p = await request(app).post(`/content/${sc.id}/progress`).set(auth(student)).send({ position: 1, completed: false, choices: { tried: [start.choices[1].next] } });
    expect(p.status).toBe(200);
  });

  it("öğrenci sonucu olan senaryonun üzerine yazılmaz; sonucu olmayan güncellenir", async () => {
    const r = await imp(csv);
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/öğrenci kaydı var/);

    const fresh = `Taze ${uniq}`;
    const c2 = csv.replaceAll(title, fresh);
    expect((await imp(c2)).body.created).toEqual([fresh]);
    const again = await imp(c2.replace("Sonuç A", "Yeni sonuç"));
    expect(again.body).toEqual({ created: [], updated: [fresh] });
  });

  it("hatalar satır numarasıyla toplanır ve hiçbir şey kaydedilmez", async () => {
    const bad = [
      H,
      `ilkokul;Hatalı ${uniq};;Durum;A;belki;Sonuç;`,
      `ilkokul;Hatalı ${uniq};;;B;pasif;;`,
      `lise;Tek Seçenek ${uniq};;Durum;A;pasif;Sonuç;`,
      `lise;İyi ${uniq};;Durum;A;pasif;S1;`,
      `lise;İyi ${uniq};;;B;destek;S2;`,
    ].join("\r\n");
    const r = await imp(bad);
    expect(r.status).toBe(400);
    const errs = r.body.details.errors as string[];
    expect(errs.some((e) => /kademe/.test(e))).toBe(true);
    expect(errs.some((e) => /etiket/.test(e))).toBe(true);
    expect(errs.some((e) => /sonuç metni boş/.test(e))).toBe(true);
    expect(errs.some((e) => /seçenek sayısı/.test(e))).toBe(true);
    const list = await request(app).get("/content?kind=scenario").set(auth(student));
    expect(list.body.some((x: { title: string }) => x.title === `İyi ${uniq}`)).toBe(false); // geçerli grup da kaydedilmedi
  });

  it("yanlış başlık ve yetkisiz kullanıcı reddedilir", async () => {
    expect((await imp("a;b\r\n1;2\r\n")).status).toBe(400);
    expect((await imp(csv, counselor)).status).toBe(403);
    expect((await imp(csv, student)).status).toBe(403);
  });
});
