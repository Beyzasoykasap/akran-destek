import { and, asc, eq, lte } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client";
import { cases, followUps } from "../db/schema";
import { requireAuth, requireRole } from "../lib/auth";
import { notFound } from "../lib/errors";
import { parseBody } from "../lib/validate";

export const followUpsRouter = Router();
followUpsRouter.use(requireAuth, requireRole("counselor", "admin"));

/** ?due=today → bugün ve gecikmiş, yapılmamış takipler; parametresiz → tüm açık takipler */
followUpsRouter.get("/", async (req, res, next) => {
  try {
    const { due } = z.object({ due: z.enum(["today"]).optional() }).parse(req.query);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const rows = await db
      .select({
        id: followUps.id,
        caseId: followUps.caseId,
        caseTitle: cases.title,
        riskLevel: cases.riskLevel,
        dueAt: followUps.dueAt,
        note: followUps.note,
        done: followUps.done,
      })
      .from(followUps)
      .innerJoin(cases, eq(cases.id, followUps.caseId))
      .where(and(eq(cases.schoolId, req.user!.schoolId), eq(followUps.done, false), due ? lte(followUps.dueAt, endOfToday) : undefined))
      .orderBy(asc(followUps.dueAt));

    res.json(rows);
  } catch (e) {
    next(e);
  }
});

followUpsRouter.patch("/:id", requireRole("counselor"), async (req, res, next) => {
  try {
    const input = parseBody(req, z.object({ done: z.boolean().optional(), note: z.string().max(1000).optional() }));
    const [row] = await db
      .update(followUps)
      .set(input)
      .from(cases)
      .where(and(eq(followUps.id, req.params.id), eq(cases.id, followUps.caseId), eq(cases.schoolId, req.user!.schoolId)))
      .returning({ id: followUps.id, done: followUps.done, note: followUps.note });
    if (!row) throw notFound("Takip bulunamadı");
    res.json(row);
  } catch (e) {
    next(e);
  }
});
