import { and, desc, eq, inArray } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { CASE_STUDENT_ROLES, FOLLOW_UP_DAYS, createCaseNoteSchema, createCaseSchema, updateCaseSchema } from "@akran/shared";
import { db } from "../db/client";
import { caseNotes, caseStudents, cases, followUps, reports, students } from "../db/schema";
import { requireAuth, requireRole } from "../lib/auth";
import { badRequest, notFound } from "../lib/errors";
import { parseBody } from "../lib/validate";

export const casesRouter = Router();
casesRouter.use(requireAuth, requireRole("counselor", "admin"));

async function loadCase(id: string, schoolId: string) {
  const c = await db.query.cases.findFirst({
    where: and(eq(cases.id, id), eq(cases.schoolId, schoolId)),
    with: {
      report: { columns: { id: true, type: true, description: true, isAnonymous: true, createdAt: true } },
      counselor: { columns: { id: true, displayName: true } },
      students: { with: { student: { with: { user: { columns: { displayName: true } }, class: { columns: { name: true } } } } } },
      notes: { orderBy: desc(caseNotes.createdAt), with: { author: { columns: { displayName: true } } } },
      followUps: { orderBy: followUps.dueAt },
    },
  });
  if (!c) throw notFound("Vaka bulunamadı");
  return {
    ...c,
    students: c.students.map((cs) => ({
      studentId: cs.studentId,
      role: cs.role,
      displayName: cs.student.user.displayName,
      className: cs.student.class.name,
    })),
  };
}

casesRouter.get("/", async (req, res, next) => {
  try {
    const rows = await db.query.cases.findMany({
      where: eq(cases.schoolId, req.user!.schoolId),
      orderBy: desc(cases.openedAt),
      with: { counselor: { columns: { displayName: true } }, students: true },
    });
    res.json(rows.map((c) => ({ ...c, studentCount: c.students.length, students: undefined })));
  } catch (e) {
    next(e);
  }
});

casesRouter.post("/", requireRole("counselor"), async (req, res, next) => {
  try {
    const parsed = parseBody(req, createCaseSchema);
    const input = { ...parsed, students: parsed.students ?? [] };
    const schoolId = req.user!.schoolId;

    if (input.reportId) {
      const r = await db.query.reports.findFirst({ where: and(eq(reports.id, input.reportId), eq(reports.schoolId, schoolId)) });
      if (!r) throw badRequest("Bildirim bulunamadı");
    }
    if (input.students.length) {
      const ids = input.students.map((s) => s.studentId);
      const found = await db.query.students.findMany({ where: inArray(students.userId, ids), with: { user: true } });
      if (found.length !== ids.length || found.some((s) => s.user.schoolId !== schoolId)) {
        throw badRequest("Öğrenci listesi geçersiz");
      }
    }

    const created = await db.transaction(async (tx) => {
      const [c] = await tx
        .insert(cases)
        .values({ schoolId, reportId: input.reportId, counselorId: req.user!.id, title: input.title, riskLevel: input.riskLevel })
        .returning();
      if (input.students.length) {
        await tx.insert(caseStudents).values(input.students.map((s) => ({ caseId: c.id, studentId: s.studentId, role: s.role })));
      }
      const due = new Date();
      due.setDate(due.getDate() + FOLLOW_UP_DAYS);
      await tx.insert(followUps).values({ caseId: c.id, dueAt: due, note: `${FOLLOW_UP_DAYS} gün sonra kontrol görüşmesi` });
      if (input.reportId) {
        await tx.update(reports).set({ status: "case_opened" }).where(eq(reports.id, input.reportId));
      }
      return c;
    });

    res.status(201).json(await loadCase(created.id, schoolId));
  } catch (e) {
    next(e);
  }
});

casesRouter.get("/:id", async (req, res, next) => {
  try {
    res.json(await loadCase(req.params.id, req.user!.schoolId));
  } catch (e) {
    next(e);
  }
});

casesRouter.patch("/:id", requireRole("counselor"), async (req, res, next) => {
  try {
    const input = parseBody(req, updateCaseSchema);
    const [c] = await db
      .update(cases)
      .set({ ...input, closedAt: input.status === "closed" ? new Date() : undefined })
      .where(and(eq(cases.id, req.params.id), eq(cases.schoolId, req.user!.schoolId)))
      .returning({ id: cases.id });
    if (!c) throw notFound("Vaka bulunamadı");
    res.json(await loadCase(c.id, req.user!.schoolId));
  } catch (e) {
    next(e);
  }
});

casesRouter.post("/:id/students", requireRole("counselor"), async (req, res, next) => {
  try {
    const input = parseBody(req, z.object({ studentId: z.string().uuid(), role: z.enum(CASE_STUDENT_ROLES) }));
    await loadCase(req.params.id, req.user!.schoolId);
    await db
      .insert(caseStudents)
      .values({ caseId: req.params.id, studentId: input.studentId, role: input.role })
      .onConflictDoUpdate({ target: [caseStudents.caseId, caseStudents.studentId], set: { role: input.role } });
    res.json(await loadCase(req.params.id, req.user!.schoolId));
  } catch (e) {
    next(e);
  }
});

casesRouter.post("/:id/notes", requireRole("counselor"), async (req, res, next) => {
  try {
    const input = parseBody(req, createCaseNoteSchema);
    await loadCase(req.params.id, req.user!.schoolId);
    await db.insert(caseNotes).values({ caseId: req.params.id, authorId: req.user!.id, studentId: input.studentId, note: input.note });
    res.status(201).json(await loadCase(req.params.id, req.user!.schoolId));
  } catch (e) {
    next(e);
  }
});
