import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import {
  loginIdentifierToEmail,
  loginSchema,
  registerParentSchema,
  registerSchoolSchema,
  registerStaffSchema,
  registerStudentSchema,
  type AuthUser,
} from "@akran/shared";
import { db } from "../db/client";
import { classes, parentStudent, parents, schools, students, users } from "../db/schema";
import { requireAuth, signAccess, signRefresh, verifyRefresh, type AccessPayload } from "../lib/auth";
import { generateCode } from "../lib/codes";
import { badRequest, notFound, unauthorized } from "../lib/errors";
import { parseBody } from "../lib/validate";

export const authRouter = Router();

function toAuthUser(u: typeof users.$inferSelect): AuthUser {
  return { id: u.id, schoolId: u.schoolId, role: u.role, displayName: u.displayName, email: u.email };
}

function issueTokens(u: typeof users.$inferSelect) {
  const payload: AccessPayload = { id: u.id, schoolId: u.schoolId, role: u.role };
  return { accessToken: signAccess(payload), refreshToken: signRefresh(payload), user: toAuthUser(u) };
}

async function ensureEmailFree(email: string) {
  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) throw badRequest("Bu e-posta zaten kayıtlı");
}

// ---------- Öğrenci kaydı: okul kodu + sınıf kodu ----------
authRouter.post("/register/student", async (req, res, next) => {
  try {
    const input = parseBody(req, registerStudentSchema);
    const school = await db.query.schools.findFirst({ where: eq(schools.code, input.schoolCode.toUpperCase()) });
    if (!school) throw badRequest("Okul kodu geçersiz");
    const cls = await db.query.classes.findFirst({ where: eq(classes.code, input.classCode.toUpperCase()) });
    if (!cls || cls.schoolId !== school.id) throw badRequest("Sınıf kodu geçersiz");
    await ensureEmailFree(input.email);

    const user = await db.transaction(async (tx) => {
      const [u] = await tx
        .insert(users)
        .values({
          schoolId: school.id,
          role: "student",
          email: input.email,
          passwordHash: await bcrypt.hash(input.password, 10),
          displayName: input.displayName,
        })
        .returning();
      await tx.insert(students).values({
        userId: u.id,
        classId: cls.id,
        ageGroup: cls.ageGroup,
        parentLinkCode: generateCode(8),
      });
      return u;
    });

    res.status(201).json(issueTokens(user));
  } catch (e) {
    next(e);
  }
});

// ---------- Veli kaydı: öğrencinin bağlantı kodu ----------
authRouter.post("/register/parent", async (req, res, next) => {
  try {
    const input = parseBody(req, registerParentSchema);
    const student = await db.query.students.findFirst({
      where: eq(students.parentLinkCode, input.parentLinkCode.toUpperCase()),
      with: { user: true },
    });
    if (!student) throw badRequest("Veli bağlantı kodu geçersiz");
    await ensureEmailFree(input.email);

    const user = await db.transaction(async (tx) => {
      const [u] = await tx
        .insert(users)
        .values({
          schoolId: student.user.schoolId,
          role: "parent",
          email: input.email,
          passwordHash: await bcrypt.hash(input.password, 10),
          displayName: input.displayName,
        })
        .returning();
      await tx.insert(parents).values({ userId: u.id });
      await tx.insert(parentStudent).values({ parentId: u.id, studentId: student.userId });
      return u;
    });

    res.status(201).json(issueTokens(user));
  } catch (e) {
    next(e);
  }
});

// ---------- Okul kaydı (onboarding): yeni okul + yönetici ----------
authRouter.post("/register/school", async (req, res, next) => {
  try {
    const input = parseBody(req, registerSchoolSchema);
    await ensureEmailFree(input.email);
    const user = await db.transaction(async (tx) => {
      const [school] = await tx.insert(schools).values({ name: input.schoolName, code: generateCode(8), staffCode: generateCode(8) }).returning();
      const [u] = await tx
        .insert(users)
        .values({ schoolId: school.id, role: "admin", email: input.email, passwordHash: await bcrypt.hash(input.password, 10), displayName: input.displayName })
        .returning();
      return u;
    });
    res.status(201).json(issueTokens(user));
  } catch (e) {
    next(e);
  }
});

// ---------- Personel kaydı (PDR / öğretmen): okul personel kodu ----------
authRouter.post("/register/staff", async (req, res, next) => {
  try {
    const input = parseBody(req, registerStaffSchema);
    const school = await db.query.schools.findFirst({ where: eq(schools.staffCode, input.staffCode.toUpperCase()) });
    if (!school) throw badRequest("Personel kodu geçersiz");
    await ensureEmailFree(input.email);

    const [user] = await db
      .insert(users)
      .values({
        schoolId: school.id,
        role: input.role,
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 10),
        displayName: input.displayName,
      })
      .returning();

    res.status(201).json(issueTokens(user));
  } catch (e) {
    next(e);
  }
});

// ---------- Giriş ----------
authRouter.post("/login", async (req, res, next) => {
  try {
    const input = parseBody(req, loginSchema);
    const user = await db.query.users.findFirst({ where: eq(users.email, loginIdentifierToEmail(input.email)) });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw unauthorized("Kullanıcı adı/e-posta veya şifre hatalı");
    }
    res.json(issueTokens(user));
  } catch (e) {
    next(e);
  }
});

// ---------- Refresh ----------
authRouter.post("/refresh", async (req, res, next) => {
  try {
    const { refreshToken } = parseBody(req, z.object({ refreshToken: z.string() }));
    let payload: AccessPayload;
    try {
      payload = verifyRefresh(refreshToken);
    } catch {
      throw unauthorized("Oturum süresi doldu");
    }
    const user = await db.query.users.findFirst({ where: eq(users.id, payload.id) });
    if (!user) throw unauthorized();
    res.json(issueTokens(user));
  } catch (e) {
    next(e);
  }
});

// ---------- Me ----------
authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, req.user!.id),
      with: { student: { with: { class: true } } },
    });
    if (!user) throw notFound();
    res.json({
      ...toAuthUser(user),
      student: user.student
        ? {
            classId: user.student.classId,
            className: user.student.class.name,
            ageGroup: user.student.ageGroup,
            parentLinkCode: user.student.parentLinkCode,
          }
        : null,
    });
  } catch (e) {
    next(e);
  }
});
