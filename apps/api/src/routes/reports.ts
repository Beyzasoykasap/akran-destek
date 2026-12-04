import { and, desc, eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { REPORT_STATUSES, createReportSchema } from "@akran/shared";
import { db } from "../db/client";
import { reports, students } from "../db/schema";
import { requireAuth, requireRole } from "../lib/auth";
import { badRequest, forbidden, notFound } from "../lib/errors";
import { parseBody } from "../lib/validate";

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

/** Öğrenci bildirim gönderir. Anonimse reporterId hiç yazılmaz. */
reportsRouter.post("/", requireRole("student"), async (req, res, next) => {
  try {
    const input = parseBody(req, createReportSchema);
    const student = await db.query.students.findFirst({ where: eq(students.userId, req.user!.id) });
    if (!student) throw badRequest("Öğrenci kaydı bulunamadı");

    const [report] = await db
      .insert(reports)
      .values({
        schoolId: req.user!.schoolId,
        classId: student.classId,
        reporterId: input.isAnonymous ? null : student.userId,
        isAnonymous: input.isAnonymous,
        type: input.type,
        description: input.description,
        channel: input.channel,
      })
      .returning({ id: reports.id, status: reports.status, createdAt: reports.createdAt });

    res.status(201).json(report);
  } catch (e) {
    next(e);
  }
});

/** Öğrenci kendi kimlikli bildirimlerini görür (anonimler listelenemez — bağ yok) */
reportsRouter.get("/mine", requireRole("student"), async (req, res, next) => {
  try {
    const rows = await db.query.reports.findMany({
      where: eq(reports.reporterId, req.user!.id),
      orderBy: desc(reports.createdAt),
      columns: { id: true, type: true, status: true, createdAt: true },
    });
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

/** PDR/admin: okulun bildirimleri */
reportsRouter.get("/", requireRole("counselor", "admin"), async (req, res, next) => {
  try {
    const q = z
      .object({ status: z.enum(REPORT_STATUSES).optional(), classId: z.string().uuid().optional() })
      .parse(req.query);

    const rows = await db.query.reports.findMany({
      where: and(
        eq(reports.schoolId, req.user!.schoolId),
        q.status ? eq(reports.status, q.status) : undefined,
        q.classId ? eq(reports.classId, q.classId) : undefined,
      ),
      orderBy: desc(reports.createdAt),
      with: { class: { columns: { id: true, name: true } }, reporter: { with: { user: { columns: { displayName: true } } } } },
    });

    res.json(
      rows.map((r) => ({
        id: r.id,
        type: r.type,
        status: r.status,
        channel: r.channel,
        isAnonymous: r.isAnonymous,
        description: r.description,
        createdAt: r.createdAt,
        class: r.class,
        reporter: r.isAnonymous || !r.reporter ? null : { id: r.reporter.userId, displayName: r.reporter.user.displayName },
      })),
    );
  } catch (e) {
    next(e);
  }
});

reportsRouter.get("/:id", requireRole("counselor", "admin"), async (req, res, next) => {
  try {
    const r = await db.query.reports.findFirst({
      where: and(eq(reports.id, req.params.id), eq(reports.schoolId, req.user!.schoolId)),
      with: { class: { columns: { id: true, name: true } }, reporter: { with: { user: { columns: { displayName: true } } } } },
    });
    if (!r) throw notFound("Bildirim bulunamadı");
    res.json({
      id: r.id,
      type: r.type,
      status: r.status,
      channel: r.channel,
      isAnonymous: r.isAnonymous,
      description: r.description,
      createdAt: r.createdAt,
      class: r.class,
      reporter: r.isAnonymous || !r.reporter ? null : { id: r.reporter.userId, displayName: r.reporter.user.displayName },
    });
  } catch (e) {
    next(e);
  }
});

reportsRouter.patch("/:id", requireRole("counselor"), async (req, res, next) => {
  try {
    const { status } = parseBody(req, z.object({ status: z.enum(REPORT_STATUSES) }));
    const [r] = await db
      .update(reports)
      .set({ status })
      .where(and(eq(reports.id, req.params.id), eq(reports.schoolId, req.user!.schoolId)))
      .returning({ id: reports.id, status: reports.status });
    if (!r) throw forbidden();
    res.json(r);
  } catch (e) {
    next(e);
  }
});
