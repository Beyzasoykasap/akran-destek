import { and, eq, gte, sql as dsql } from "drizzle-orm";
import { Router } from "express";
import { CASE_STATUSES, REPORT_TYPES, RISK_LEVELS } from "@akran/shared";
import { db } from "../db/client";
import { cases, classes, followUps, reports } from "../db/schema";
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
