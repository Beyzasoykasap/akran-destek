import { and, asc, eq, gte, sql as dsql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { CASE_STATUSES, CHOICE_KINDS, MIN_GROUP_SIZE, REPORT_TYPES, RISK_LEVELS, type ChoiceKind } from "@akran/shared";
import { db } from "../db/client";
import { cases, classes, contentItems, followUps, reports, studentProgress, students } from "../db/schema";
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
statsRouter.get("/scenarios", async (req, res, next) => {
  try {
    const q = z.object({ contentId: z.string().uuid().optional(), classId: z.string().uuid().optional() }).parse(req.query);
    const schoolId = req.user!.schoolId;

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

    res.json({ minGroupSize: MIN_GROUP_SIZE, scenarios: out });
  } catch (e) {
    next(e);
  }
});
