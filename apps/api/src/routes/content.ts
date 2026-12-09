import { and, asc, eq, inArray, isNull, or } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { CONTENT_KINDS } from "@akran/shared";
import { db } from "../db/client";
import { contentItems, studentProgress, students } from "../db/schema";
import { requireAuth, requireRole } from "../lib/auth";
import { badRequest, notFound } from "../lib/errors";
import { parseBody } from "../lib/validate";

export const contentRouter = Router();
contentRouter.use(requireAuth);

const STUDENT_KINDS = ["story", "scenario", "game"] as const;

async function studentOf(userId: string) {
  const s = await db.query.students.findFirst({ where: eq(students.userId, userId) });
  if (!s) throw badRequest("Öğrenci kaydı bulunamadı");
  return s;
}

/**
 * Öğrenci: kendi yaş grubuna uygun içerikler + ilerleme.
 * Öğretmen/veli/PDR: rehber türleri (ageGroup NULL).
 */
contentRouter.get("/", async (req, res, next) => {
  try {
    const q = z.object({ kind: z.enum(CONTENT_KINDS).optional() }).parse(req.query);

    if (req.user!.role === "student") {
      const s = await studentOf(req.user!.id);
      const rows = await db.query.contentItems.findMany({
        where: and(
          inArray(contentItems.kind, q.kind ? [q.kind] : [...STUDENT_KINDS]),
          or(eq(contentItems.ageGroup, s.ageGroup), isNull(contentItems.ageGroup)),
        ),
        orderBy: [asc(contentItems.kind), asc(contentItems.order)],
        columns: { id: true, kind: true, title: true, summary: true, durationMin: true, order: true, body: true },
      });
      const progress = await db.query.studentProgress.findMany({ where: eq(studentProgress.studentId, s.userId) });
      const byContent = new Map(progress.map((p) => [p.contentId, p]));

      res.json(
        rows.map((r) => {
          const p = byContent.get(r.id);
          return {
            id: r.id,
            kind: r.kind,
            title: r.title,
            summary: r.summary,
            durationMin: r.durationMin,
            total: totalSteps(r.kind, r.body),
            position: p?.position ?? 0,
            completed: !!p?.completedAt,
            updatedAt: p?.updatedAt ?? null,
          };
        }),
      );
      return;
    }

    const rows = await db.query.contentItems.findMany({
      where: and(q.kind ? eq(contentItems.kind, q.kind) : undefined, isNull(contentItems.ageGroup)),
      orderBy: [asc(contentItems.kind), asc(contentItems.order)],
    });
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

contentRouter.get("/:id", async (req, res, next) => {
  try {
    const item = await db.query.contentItems.findFirst({ where: eq(contentItems.id, req.params.id) });
    if (!item) throw notFound("İçerik bulunamadı");

    if (req.user!.role === "student") {
      const s = await studentOf(req.user!.id);
      if (item.ageGroup && item.ageGroup !== s.ageGroup) throw notFound("İçerik bulunamadı");
      const p = await db.query.studentProgress.findFirst({
        where: and(eq(studentProgress.studentId, s.userId), eq(studentProgress.contentId, item.id)),
      });
      res.json({
        ...item,
        body: studentBody(item.kind, item.body),
        total: totalSteps(item.kind, item.body),
        progress: p ? { position: p.position, completed: !!p.completedAt, choices: p.choices ?? {} } : null,
      });
      return;
    }
    res.json(item);
  } catch (e) {
    next(e);
  }
});

/** Öğrenci ilerleme kaydı: pozisyon güncelle veya tamamla */
contentRouter.post("/:id/progress", requireRole("student"), async (req, res, next) => {
  try {
    const input = parseBody(
      req,
      z.object({
        position: z.number().int().min(0),
        completed: z.boolean().default(false),
        choices: z.record(z.unknown()).optional(),
      }),
    );
    const s = await studentOf(req.user!.id);
    const item = await db.query.contentItems.findFirst({ where: eq(contentItems.id, req.params.id), columns: { id: true } });
    if (!item) throw notFound("İçerik bulunamadı");

    const [row] = await db
      .insert(studentProgress)
      .values({
        studentId: s.userId,
        contentId: item.id,
        position: input.position,
        completedAt: input.completed ? new Date() : null,
        choices: input.choices,
      })
      .onConflictDoUpdate({
        target: [studentProgress.studentId, studentProgress.contentId],
        set: {
          position: input.position,
          completedAt: input.completed ? new Date() : null,
          choices: input.choices,
          updatedAt: new Date(),
        },
      })
      .returning();
    res.json({ position: row.position, completed: !!row.completedAt });
  } catch (e) {
    next(e);
  }
});

/** Öğrenciye giden senaryo gövdesinden araştırma etiketlerini (kind) çıkarır */
function studentBody(kind: string, body: Record<string, unknown>): Record<string, unknown> {
  if (kind !== "scenario") return body;
  const nodes = (body.nodes as Record<string, { choices?: { text: string; next: string; kind?: string }[] }>) ?? {};
  const clean = Object.fromEntries(
    Object.entries(nodes).map(([id, n]) => [id, n.choices ? { ...n, choices: n.choices.map(({ text, next }) => ({ text, next })) } : n]),
  );
  return { ...body, nodes: clean };
}

function totalSteps(kind: string, body: Record<string, unknown>): number {
  if (kind === "story") return ((body.pages as unknown[]) ?? []).length;
  if (kind === "scenario") {
    const nodes = (body.nodes as Record<string, { choices?: unknown[] }>) ?? {};
    const start = body.start as string;
    return nodes[start]?.choices?.length ?? 0; // "2/3 yol denendi"
  }
  if (kind === "game") return ((body.pairs as unknown[]) ?? []).length;
  return 1;
}
