import bcrypt from "bcryptjs";
import { and, asc, eq, like, sql as dsql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { AGE_GROUPS, LOCAL_USER_DOMAIN } from "@akran/shared";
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

/**
 * Toplu öğrenci hesabı: ad/e-posta olmadan, "7b-001" biçiminde kullanıcı adı + rastgele şifre.
 * Şifreler yalnızca bu yanıtta düz metin döner (hash'lenerek saklanır); liste kâğıtta tutulur.
 * Numaralandırma sınıfın mevcut toplu hesaplarından devam eder.
 */
adminRouter.post("/classes/:id/bulk-students", async (req, res, next) => {
  try {
    const input = parseBody(req, z.object({ count: z.number().int().min(1).max(60) }));
    const cls = await db.query.classes.findFirst({ where: eq(classes.id, req.params.id) });
    if (!cls || cls.schoolId !== req.user!.schoolId) throw badRequest("Sınıf bulunamadı");

    const prefix = cls.name.toLowerCase().replace(/[^a-z0-9]/g, "") || "s";
    const existing = await db
      .select({ email: users.email })
      .from(users)
      .where(and(eq(users.schoolId, cls.schoolId), like(users.email, `${prefix}-%${LOCAL_USER_DOMAIN}`)));
    const taken = existing
      .map((u) => Number(u.email.slice(prefix.length + 1, -LOCAL_USER_DOMAIN.length)))
      .filter((n) => Number.isInteger(n));
    const start = (taken.length ? Math.max(...taken) : 0) + 1;

    const accounts: { username: string; password: string }[] = [];
    for (let i = 0; i < input.count; i++) {
      accounts.push({ username: `${prefix}-${String(start + i).padStart(3, "0")}`, password: generateCode(6) });
    }
    const hashes = await Promise.all(accounts.map((a) => bcrypt.hash(a.password, 10)));

    await db.transaction(async (tx) => {
      for (let i = 0; i < accounts.length; i++) {
        const [u] = await tx
          .insert(users)
          .values({
            schoolId: cls.schoolId,
            role: "student",
            email: `${accounts[i].username}${LOCAL_USER_DOMAIN}`,
            passwordHash: hashes[i],
            displayName: accounts[i].username,
          })
          .returning({ id: users.id });
        await tx.insert(students).values({ userId: u.id, classId: cls.id, ageGroup: cls.ageGroup, parentLinkCode: generateCode(8) });
      }
    });

    res.status(201).json({ className: cls.name, accounts });
  } catch (e) {
    next(e);
  }
});
