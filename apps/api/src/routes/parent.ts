import { and, desc, eq, inArray } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client";
import { caseStudents, cases, classes, parentStudent, reports, students, users } from "../db/schema";
import { requireAuth, requireRole } from "../lib/auth";
import { badRequest } from "../lib/errors";
import { parseBody } from "../lib/validate";

export const parentRouter = Router();
parentRouter.use(requireAuth, requireRole("parent"));

/**
 * Velinin gördüğü süreç aşaması. Vaka detayı, not, risk veya diğer öğrenci bilgisi asla dönmez.
 *  1 Bildirim  → öğrencinin kimlikli bildirimi var, henüz incelenmedi
 *  2 İnceleme  → bildirim incelemede
 *  3 Görüşme ve plan → açık vaka
 *  4 Takip     → vaka takipte
 */
export const PROCESS_STEPS = ["Bildirim", "İnceleme", "Görüşme ve plan", "Takip"] as const;

async function stageFor(studentId: string): Promise<{ active: boolean; step: number; label: string }> {
  const cs = await db
    .select({ status: cases.status })
    .from(caseStudents)
    .innerJoin(cases, eq(cases.id, caseStudents.caseId))
    .where(and(eq(caseStudents.studentId, studentId), inArray(cases.status, ["open", "monitoring"])))
    .orderBy(desc(cases.openedAt))
    .limit(1);
  if (cs[0]) {
    const step = cs[0].status === "monitoring" ? 4 : 3;
    return { active: true, step, label: PROCESS_STEPS[step - 1] };
  }
  const r = await db.query.reports.findFirst({
    where: and(eq(reports.reporterId, studentId), inArray(reports.status, ["new", "in_review"])),
    orderBy: desc(reports.createdAt),
    columns: { status: true },
  });
  if (r) {
    const step = r.status === "in_review" ? 2 : 1;
    return { active: true, step, label: PROCESS_STEPS[step - 1] };
  }
  return { active: false, step: 0, label: "" };
}

parentRouter.get("/children", async (req, res, next) => {
  try {
    const rows = await db
      .select({ id: students.userId, displayName: users.displayName, className: classes.name, ageGroup: students.ageGroup })
      .from(parentStudent)
      .innerJoin(students, eq(students.userId, parentStudent.studentId))
      .innerJoin(users, eq(users.id, students.userId))
      .innerJoin(classes, eq(classes.id, students.classId))
      .where(eq(parentStudent.parentId, req.user!.id));

    const children = await Promise.all(rows.map(async (c) => ({ ...c, process: await stageFor(c.id) })));
    res.json({ steps: PROCESS_STEPS, children });
  } catch (e) {
    next(e);
  }
});

/** Yeni öğrenci bağla */
parentRouter.post("/link", async (req, res, next) => {
  try {
    const { parentLinkCode } = parseBody(req, z.object({ parentLinkCode: z.string().min(6) }));
    const s = await db.query.students.findFirst({ where: eq(students.parentLinkCode, parentLinkCode.toUpperCase()), with: { user: true } });
    if (!s) throw badRequest("Veli bağlantı kodu geçersiz");
    if (s.user.schoolId !== req.user!.schoolId) throw badRequest("Bu öğrenci farklı bir okulda");
    await db.insert(parentStudent).values({ parentId: req.user!.id, studentId: s.userId }).onConflictDoNothing();
    res.status(201).json({ id: s.userId, displayName: s.user.displayName });
  } catch (e) {
    next(e);
  }
});
