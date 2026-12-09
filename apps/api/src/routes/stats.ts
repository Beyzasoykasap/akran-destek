import { and, asc, eq, gte, like, sql as dsql } from "drizzle-orm";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { generateCode } from "../lib/codes";
import { parseCsv } from "../lib/csv";
import { badRequest } from "../lib/errors";
import { parseBody } from "../lib/validate";
import { CASE_STATUSES, CHOICE_KINDS, LABELS, LOCAL_USER_DOMAIN, MIN_GROUP_SIZE, REPORT_TYPES, RISK_LEVELS, type ChoiceKind } from "@akran/shared";
import { db } from "../db/client";
import { cases, classes, contentItems, followUps, reports, studentProgress, students, users } from "../db/schema";
import { requireAuth, requireRole } from "../lib/auth";

export const statsRouter = Router();
statsRouter.use(requireAuth, requireRole("counselor", "admin"));

const DAYS = 30;

/** Yerel tarih anahtarı (YYYY-MM-DD); UTC kaymasını önler */
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** PDR paneli / admin özeti. Bireysel öğrenci bilgisi yok, yalnızca sayımlar. */
statsRouter.get("/overview", async (req, res, next) => {
  try {
    const schoolId = req.user!.schoolId;
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (DAYS - 1));

    const recent = await db.query.reports.findMany({
      where: and(eq(reports.schoolId, schoolId), gte(reports.createdAt, since)),
      columns: { createdAt: true, type: true, classId: true, isAnonymous: true, channel: true },
    });

    // günlük seri (30 gün, boş günler 0)
    const daily: { date: string; count: number }[] = [];
    for (let i = 0; i < DAYS; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      daily.push({ date: dayKey(d), count: 0 });
    }
    const idx = new Map(daily.map((d, i) => [d.date, i]));
    for (const r of recent) {
      const k = dayKey(new Date(r.createdAt));
      const i = idx.get(k);
      if (i !== undefined) daily[i].count++;
    }

    const byType = Object.fromEntries(REPORT_TYPES.map((t) => [t, recent.filter((r) => r.type === t).length]));
    const anonymous = recent.filter((r) => r.isAnonymous).length;
    const byChannel = { app: recent.filter((r) => r.channel === "app").length, web: recent.filter((r) => r.channel === "web").length };

    const classRows = await db.query.classes.findMany({ where: eq(classes.schoolId, schoolId), columns: { id: true, name: true }, orderBy: classes.gradeLevel });
    const byClass = classRows.map((c) => ({ classId: c.id, name: c.name, count: recent.filter((r) => r.classId === c.id).length }));

    const allCases = await db.query.cases.findMany({ where: eq(cases.schoolId, schoolId), columns: { status: true, riskLevel: true, openedAt: true, closedAt: true } });
    const open = allCases.filter((c) => c.status !== "closed");
    const byRisk = Object.fromEntries(RISK_LEVELS.map((l) => [l, open.filter((c) => c.riskLevel === l).length]));
    const byStatus = Object.fromEntries(CASE_STATUSES.map((s) => [s, allCases.filter((c) => c.status === s).length]));
    const closedDurations = allCases.filter((c) => c.closedAt).map((c) => (c.closedAt!.getTime() - c.openedAt.getTime()) / 86_400_000);
    const avgCloseDays = closedDurations.length ? Math.round((closedDurations.reduce((a, b) => a + b, 0) / closedDurations.length) * 10) / 10 : null;

    const [{ overdue }] = await db
      .select({ overdue: dsql<number>`count(*)` })
      .from(followUps)
      .innerJoin(cases, eq(cases.id, followUps.caseId))
      .where(and(eq(cases.schoolId, schoolId), eq(followUps.done, false), dsql`${followUps.dueAt} < now()`));

    res.json({
      days: DAYS,
      reports: { total: recent.length, anonymous, daily, byType, byClass, byChannel },
      cases: { open: open.length, byRisk, byStatus, avgCloseDays, overdueFollowUps: Number(overdue) },
    });
  } catch (e) {
    next(e);
  }
});

// ---------- Senaryo sonuçları ----------

type Option = { next: string; text: string; kind: ChoiceKind | null };
type Counts = Record<string, number>;
type Group = {
  started: number;
  completed: number;
  /** Başa dönüp birden fazla yol deneyen öğrenci */
  retried: number;
  /** İlk seçimin dağılımı: seçenek `next` -> öğrenci sayısı */
  first: Counts;
  /** Her yolu deneyen öğrenci sayısı (bir öğrenci birden fazla yol deneyebilir) */
  tried: Counts;
  /** İlk seçimin etiketine göre dağılım */
  firstKinds: Counts;
};

const emptyGroup = (options: Option[]): Group => ({
  started: 0,
  completed: 0,
  retried: 0,
  first: Object.fromEntries(options.map((o) => [o.next, 0])),
  tried: Object.fromEntries(options.map((o) => [o.next, 0])),
  firstKinds: Object.fromEntries(CHOICE_KINDS.map((k) => [k, 0])),
});

function addTo(g: Group, other: Group) {
  g.started += other.started;
  g.completed += other.completed;
  g.retried += other.retried;
  for (const k of Object.keys(other.first)) g.first[k] = (g.first[k] ?? 0) + other.first[k];
  for (const k of Object.keys(other.tried)) g.tried[k] = (g.tried[k] ?? 0) + other.tried[k];
  for (const k of Object.keys(other.firstKinds)) g.firstKinds[k] = (g.firstKinds[k] ?? 0) + other.firstKinds[k];
}

/**
 * Senaryo sonuçları: senaryo × sınıf kırılımında yalnızca sayımlar.
 * Bir sınıfta başlayan öğrenci MIN_GROUP_SIZE'dan azsa dağılım verilmez (suppressed).
 * Toplam yalnızca gösterilen sınıflardan hesaplanır; böylece toplamdan gizli sınıf çıkarılamaz.
 * Bireysel öğrenci verisi dönmez.
 */
type ScenarioQuery = { contentId?: string; classId?: string };
const scenarioQuery = z.object({ contentId: z.string().uuid().optional(), classId: z.string().uuid().optional() });

async function scenarioStats(schoolId: string, q: ScenarioQuery) {
  const scenarios = await db.query.contentItems.findMany({
    where: and(eq(contentItems.kind, "scenario"), q.contentId ? eq(contentItems.id, q.contentId) : undefined),
    orderBy: [asc(contentItems.ageGroup), asc(contentItems.order)],
  });
  const schoolClasses = await db.query.classes.findMany({
    where: and(eq(classes.schoolId, schoolId), q.classId ? eq(classes.id, q.classId) : undefined),
    orderBy: [asc(classes.gradeLevel), asc(classes.name)],
  });
  const enrolled = await db
    .select({ classId: students.classId, n: dsql<number>`count(*)` })
    .from(students)
    .groupBy(students.classId);
  const enrolledBy = new Map(enrolled.map((e) => [e.classId, Number(e.n)]));

  const progress = await db
    .select({ contentId: studentProgress.contentId, classId: students.classId, completedAt: studentProgress.completedAt, choices: studentProgress.choices })
    .from(studentProgress)
    .innerJoin(students, eq(students.userId, studentProgress.studentId))
    .innerJoin(classes, eq(classes.id, students.classId))
    .where(eq(classes.schoolId, schoolId));

  const out = scenarios.map((sc) => {
    const body = sc.body as { start?: string; nodes?: Record<string, { choices?: { text: string; next: string; kind?: string }[] }> };
    const start = body.start ? body.nodes?.[body.start] : undefined;
    const options: Option[] = (start?.choices ?? []).map((c) => ({
      next: c.next,
      text: c.text,
      kind: (CHOICE_KINDS as readonly string[]).includes(c.kind ?? "") ? (c.kind as ChoiceKind) : null,
    }));
    const kindOf = new Map(options.map((o) => [o.next, o.kind]));

    const perClass = new Map<string, Group>();
    for (const row of progress) {
      if (row.contentId !== sc.id) continue;
      const g = perClass.get(row.classId) ?? emptyGroup(options);
      perClass.set(row.classId, g);
      const tried = Array.isArray((row.choices as { tried?: unknown } | null)?.tried) ? ((row.choices as { tried: string[] }).tried) : [];
      g.started++;
      if (row.completedAt) g.completed++;
      if (tried.length > 1) g.retried++;
      if (tried.length > 0) {
        g.first[tried[0]] = (g.first[tried[0]] ?? 0) + 1;
        const kind = kindOf.get(tried[0]);
        if (kind) g.firstKinds[kind]++;
      }
      for (const t of new Set(tried)) g.tried[t] = (g.tried[t] ?? 0) + 1;
    }

    const total = emptyGroup(options);
    const classRows = schoolClasses
      .filter((c) => c.ageGroup === sc.ageGroup)
      .map((c) => {
        const g = perClass.get(c.id) ?? emptyGroup(options);
        const base = { classId: c.id, className: c.name, ageGroup: c.ageGroup, enrolled: enrolledBy.get(c.id) ?? 0, started: g.started };
        if (g.started < MIN_GROUP_SIZE) return { ...base, suppressed: true as const };
        addTo(total, g);
        return { ...base, suppressed: false as const, completed: g.completed, retried: g.retried, first: g.first, tried: g.tried, firstKinds: g.firstKinds };
      });

    return {
      id: sc.id,
      title: sc.title,
      ageGroup: sc.ageGroup,
      options,
      classes: classRows,
      total: total.started >= MIN_GROUP_SIZE ? total : null,
    };
  });
  return out;
}

statsRouter.get("/scenarios", async (req, res, next) => {
  try {
    const out = await scenarioStats(req.user!.schoolId, scenarioQuery.parse(req.query));
    res.json({ minGroupSize: MIN_GROUP_SIZE, scenarios: out });
  } catch (e) {
    next(e);
  }
});

// ---------- CSV dışa aktarma ----------

/** Türkçe Excel ondalık virgül kullandığı için ayraç noktalı virgüldür; UTF-8 BOM ile Türkçe karakterler doğru açılır. */
const csvCell = (v: string | number | null | undefined) => {
  let t = v == null ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@]/.test(t)) t = `'${t}`; // formül enjeksiyonunu önle
  return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

function sendCsv(res: import("express").Response, filename: string, header: string[], rows: (string | number | null)[][]) {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send("\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n");
}

/** Özet CSV (PDR/admin): senaryo × sınıf × seçenek sayımları; MIN_GROUP_SIZE'dan küçük sınıflar gizli işaretlenir. */
statsRouter.get("/scenarios/export.csv", async (req, res, next) => {
  try {
    const out = await scenarioStats(req.user!.schoolId, scenarioQuery.parse(req.query));
    const rows: (string | number | null)[][] = [];
    for (const sc of out) {
      for (const c of sc.classes) {
        const base = [sc.title, sc.ageGroup ? LABELS.ageGroup[sc.ageGroup] : "", c.className, c.enrolled, c.started];
        if (c.suppressed) {
          rows.push([...base, null, null, `gizli (<${MIN_GROUP_SIZE} öğrenci)`, null, null, null, null, null]);
          continue;
        }
        const n = Object.values(c.first).reduce((a, b) => a + b, 0);
        for (const o of sc.options) {
          const v = c.first[o.next] ?? 0;
          rows.push([...base, c.completed, c.retried, o.text, o.kind ? LABELS.choiceKind[o.kind] : "", v, n ? Math.round((1000 * v) / n) / 10 : 0, c.tried[o.next] ?? 0]);
        }
      }
    }
    sendCsv(res, "senaryo-sonuclari.csv", ["senaryo", "kademe", "sinif", "kayitli", "baslayan", "tamamlayan", "farkli_yol_deneyen", "secenek", "secenek_etiketi", "ilk_secim_sayisi", "ilk_secim_yuzde", "denenen_ogrenci_sayisi"], rows);
  } catch (e) {
    next(e);
  }
});

/**
 * Ham CSV (yalnızca admin): öğrenci başına satır. Kullanıcı adı yalnızca toplu üretilmiş hesaplar için yazılır
 * (örn. 7b-001); ad-soyadla kayıtlı hesaplar kimlik yerine kısa bir takma kodla yazılır.
 * Bilgisayarlar arası sonuç birleştirmek için senaryo başlığı ve seçenek metni kullanılır (id'ler kuruluma özgüdür).
 */
statsRouter.get("/scenarios/raw.csv", requireRole("admin"), async (req, res, next) => {
  try {
    const q = scenarioQuery.parse(req.query);
    const schoolId = req.user!.schoolId;
    const scenarios = await db.query.contentItems.findMany({
      where: and(eq(contentItems.kind, "scenario"), q.contentId ? eq(contentItems.id, q.contentId) : undefined),
    });
    const byId = new Map(scenarios.map((sc) => {
      const body = sc.body as { start?: string; nodes?: Record<string, { choices?: { text: string; next: string; kind?: string }[] }> };
      const opts = new Map((body.start ? body.nodes?.[body.start]?.choices ?? [] : []).map((c) => [c.next, c]));
      return [sc.id, { sc, opts }];
    }));

    const rows = await db
      .select({
        contentId: studentProgress.contentId,
        email: users.email,
        userId: users.id,
        className: classes.name,
        classId: classes.id,
        completedAt: studentProgress.completedAt,
        choices: studentProgress.choices,
      })
      .from(studentProgress)
      .innerJoin(students, eq(students.userId, studentProgress.studentId))
      .innerJoin(users, eq(users.id, students.userId))
      .innerJoin(classes, eq(classes.id, students.classId))
      .where(and(eq(classes.schoolId, schoolId), q.classId ? eq(classes.id, q.classId) : undefined))
      .orderBy(asc(classes.gradeLevel), asc(classes.name), asc(users.email));

    const out: (string | number | null)[][] = [];
    for (const r of rows) {
      const entry = byId.get(r.contentId);
      if (!entry) continue;
      const tried = Array.isArray((r.choices as { tried?: unknown } | null)?.tried) ? (r.choices as { tried: string[] }).tried : [];
      const label = (id: string) => entry.opts.get(id)?.text ?? id;
      const first = tried[0] ? entry.opts.get(tried[0]) : undefined;
      const username = r.email.endsWith(LOCAL_USER_DOMAIN) ? r.email.slice(0, -LOCAL_USER_DOMAIN.length) : `kod-${r.userId.slice(0, 6)}`;
      out.push([
        r.className,
        username,
        entry.sc.title,
        entry.sc.ageGroup ? LABELS.ageGroup[entry.sc.ageGroup] : "",
        first?.text ?? "",
        first?.kind ? LABELS.choiceKind[first.kind as ChoiceKind] ?? "" : "",
        tried.map(label).join(" | "),
        tried.length,
        r.completedAt ? 1 : 0,
      ]);
    }
    sendCsv(res, "senaryo-ham-veri.csv", ["sinif", "kullanici_adi", "senaryo", "kademe", "ilk_secim", "ilk_secim_etiketi", "denenen_yollar", "yol_sayisi", "tamamlandi"], out);
  } catch (e) {
    next(e);
  }
});

// ---------- Ham CSV içe aktarma (yedek model: birden çok bilgisayarın sonuçlarını birleştirme) ----------

const RAW_HEADER = ["sinif", "kullanici_adi", "senaryo", "kademe", "ilk_secim", "ilk_secim_etiketi", "denenen_yollar", "yol_sayisi", "tamamlandi"];

/**
 * Başka bir bilgisayardan alınan ham CSV'yi bu veritabanına ekler (yalnızca admin).
 * - Aynı kullanıcı adı farklı bilgisayarlarda farklı öğrencilere verilmiş olabilir; bu yüzden içe aktarılan her
 *   öğrenci "<kullanıcı adı>~<kaynak>" adıyla ayrı bir hesap olur (kaynak = bilgisayar/dosya adı). Sınıflar ad üzerinden birleşir.
 * - Aynı kaynak adıyla aynı dosyayı yeniden yüklemek kayıtları ezer, çoğaltmaz.
 * - Senaryo başlığı ve seçenek metniyle eşleştirilir (id'ler kuruluma özgüdür). İçe aktarılan hesaplara giriş yapılamaz.
 */
statsRouter.post("/scenarios/import", requireRole("admin"), async (req, res, next) => {
  try {
    const input = parseBody(req, z.object({ csv: z.string().min(1), source: z.string().trim().min(1).max(30).regex(/^[\p{L}\p{N}_-]+$/u, "Kaynak adı yalnızca harf, rakam, - ve _ içerebilir") }));
    const schoolId = req.user!.schoolId;
    const table = parseCsv(input.csv);
    if (table.length === 0 || table[0].join(";") !== RAW_HEADER.join(";")) throw badRequest("Bu dosya 'Ham veri CSV' biçiminde değil (başlık satırı uyuşmuyor)");

    const scenarios = await db.query.contentItems.findMany({ where: eq(contentItems.kind, "scenario") });
    const scenarioByTitle = new Map(
      scenarios.map((sc) => {
        const body = sc.body as { start?: string; nodes?: Record<string, { choices?: { text: string; next: string }[] }> };
        const opts = new Map((body.start ? body.nodes?.[body.start]?.choices ?? [] : []).map((c) => [c.text, c.next]));
        return [sc.title, { id: sc.id, opts }];
      }),
    );

    const result = { rows: table.length - 1, imported: 0, createdStudents: 0, createdClasses: 0, errors: [] as string[] };
    const err = (line: number, msg: string) => {
      if (result.errors.length < 10) result.errors.push(`Satır ${line}: ${msg}`);
    };
    const hash = await bcrypt.hash(randomBytes(16).toString("hex"), 10); // içe aktarılan hesaplara giriş yapılamaz

    await db.transaction(async (tx) => {
      const classRows = await tx.query.classes.findMany({ where: eq(classes.schoolId, schoolId) });
      const classByName = new Map(classRows.map((c) => [c.name, c]));
      const suffix = `~${input.source}${LOCAL_USER_DOMAIN}`;
      const existing = await tx.select({ id: users.id, email: users.email }).from(users).where(and(eq(users.schoolId, schoolId), like(users.email, `%${suffix}`)));
      const userByEmail = new Map(existing.map((u) => [u.email, u.id]));

      for (let i = 1; i < table.length; i++) {
        const line = i + 1;
        const [className, username, title, kademe, , , paths, , done] = table[i];
        const sc = scenarioByTitle.get(title);
        if (!className || !username || !sc) {
          err(line, !sc ? `bilinmeyen senaryo "${title}"` : "sınıf veya kullanıcı adı boş");
          continue;
        }
        const tried = paths ? paths.split(" | ").map((t) => sc.opts.get(t)) : [];
        if (tried.length === 0 || tried.some((t) => !t)) {
          err(line, "seçenek metni bu kurulumdaki senaryoyla eşleşmiyor");
          continue;
        }

        let cls = classByName.get(className);
        if (!cls) {
          const g = Number(className.match(/^\d{1,2}/)?.[0]);
          const gradeLevel = g >= 5 && g <= 12 ? g : kademe === "Lise" ? 9 : 6;
          [cls] = await tx
            .insert(classes)
            .values({ schoolId, name: className, gradeLevel, ageGroup: gradeLevel <= 8 ? "middle" : "high", code: generateCode(8) })
            .returning();
          classByName.set(className, cls);
          result.createdClasses++;
        }

        const email = `${username}${suffix}`;
        let userId = userByEmail.get(email);
        if (!userId) {
          const [u] = await tx.insert(users).values({ schoolId, role: "student", email, passwordHash: hash, displayName: `${username}~${input.source}` }).returning({ id: users.id });
          await tx.insert(students).values({ userId: u.id, classId: cls.id, ageGroup: cls.ageGroup, parentLinkCode: generateCode(8) });
          userByEmail.set(email, u.id);
          userId = u.id;
          result.createdStudents++;
        }

        const values = { studentId: userId, contentId: sc.id, position: tried.length, completedAt: done === "1" ? new Date() : null, choices: { tried: tried as string[] } };
        await tx.insert(studentProgress).values(values).onConflictDoUpdate({ target: [studentProgress.studentId, studentProgress.contentId], set: { position: values.position, completedAt: values.completedAt, choices: values.choices, updatedAt: new Date() } });
        result.imported++;
      }
    });

    res.json(result);
  } catch (e) {
    next(e);
  }
});
