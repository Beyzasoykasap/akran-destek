import { asc, eq, sql as dsql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { AGE_GROUPS } from "@akran/shared";
import { db } from "../db/client";
import { classes, schools, students, users } from "../db/schema";
import { requireAuth, requireRole } from "../lib/auth";
import { generateCode } from "../lib/codes";
import { badRequest, notFound } from "../lib/errors";
import { parseBody } from "../lib/validate";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole("admin"));

adminRouter.get("/overview", async (req, res, next) => {
  try {
    const school = await db.query.schools.findFirst({ where: eq(schools.id, req.user!.schoolId) });
    if (!school) throw notFound();
    const cls = await db
      .select({ id: classes.id, name: classes.name, code: classes.code, gradeLevel: classes.gradeLevel, ageGroup: classes.ageGroup, studentCount: dsql<number>`count(${students.userId})` })
      .from(classes)
      .leftJoin(students, eq(students.classId, classes.id))
      .where(eq(classes.schoolId, school.id))
      .groupBy(classes.id)
      .orderBy(asc(classes.gradeLevel), asc(classes.name));
    const people = await db.query.users.findMany({
      where: eq(users.schoolId, school.id),
      orderBy: [asc(users.role), asc(users.displayName)],
      columns: { id: true, role: true, displayName: true, email: true, createdAt: true },
      with: { student: { with: { class: { columns: { name: true } } } } },
    });
    res.json({
      school: { id: school.id, name: school.name, code: school.code, staffCode: school.staffCode },
      classes: cls.map((c) => ({ ...c, studentCount: Number(c.studentCount) })),
      users: people.map((u) => ({ id: u.id, role: u.role, displayName: u.displayName, email: u.email, createdAt: u.createdAt, className: u.student?.class.name ?? null })),
    });
  } catch (e) {
    next(e);
  }
});

adminRouter.post("/classes", async (req, res, next) => {
  try {
    const input = parseBody(req, z.object({ name: z.string().min(1).max(32), gradeLevel: z.number().int().min(5).max(12) }));
    const ageGroup = input.gradeLevel <= 8 ? AGE_GROUPS[0] : AGE_GROUPS[1];
    const [c] = await db
      .insert(classes)
      .values({ schoolId: req.user!.schoolId, name: input.name, gradeLevel: input.gradeLevel, ageGroup, code: generateCode(8) })
      .returning();
    res.status(201).json(c);
  } catch (e) {
    next(e);
  }
});

/** Sınıf davet kodunu yenile (eski kod geçersiz olur) */
adminRouter.post("/classes/:id/regenerate-code", async (req, res, next) => {
  try {
    const [c] = await db
      .update(classes)
      .set({ code: generateCode(8) })
      .where(eq(classes.id, req.params.id))
      .returning({ id: classes.id, code: classes.code, schoolId: classes.schoolId });
    if (!c || c.schoolId !== req.user!.schoolId) throw badRequest("Sınıf bulunamadı");
    res.json({ id: c.id, code: c.code });
  } catch (e) {
    next(e);
  }
});
