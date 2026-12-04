import { eq } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/client";
import { classes, students, users } from "../db/schema";
import { requireAuth, requireRole } from "../lib/auth";

export const schoolRouter = Router();
schoolRouter.use(requireAuth);

schoolRouter.get("/classes", requireRole("counselor", "admin", "teacher"), async (req, res, next) => {
  try {
    const rows = await db.query.classes.findMany({
      where: eq(classes.schoolId, req.user!.schoolId),
      orderBy: classes.gradeLevel,
      columns: { id: true, name: true, gradeLevel: true, ageGroup: true, code: true },
    });
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

/** PDR/admin: öğrenci listesi (vakaya öğrenci eklerken seçim için) */
schoolRouter.get("/students", requireRole("counselor", "admin"), async (req, res, next) => {
  try {
    const rows = await db
      .select({ id: students.userId, displayName: users.displayName, classId: classes.id, className: classes.name })
      .from(students)
      .innerJoin(users, eq(users.id, students.userId))
      .innerJoin(classes, eq(classes.id, students.classId))
      .where(eq(users.schoolId, req.user!.schoolId))
      .orderBy(classes.gradeLevel, users.displayName);
    res.json(rows);
  } catch (e) {
    next(e);
  }
});
