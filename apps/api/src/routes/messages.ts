import { and, asc, desc, eq, isNull, or, sql as dsql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client";
import { messages, users } from "../db/schema";
import { requireAuth, requireRole } from "../lib/auth";
import { badRequest, notFound } from "../lib/errors";
import { parseBody } from "../lib/validate";

export const messagesRouter = Router();
messagesRouter.use(requireAuth);

/** Okulun PDR uzmanı (ilk kayıtlı) */
async function counselorOf(schoolId: string) {
  return db.query.users.findFirst({ where: and(eq(users.schoolId, schoolId), eq(users.role, "counselor")), orderBy: asc(users.createdAt) });
}

/**
 * Veli: PDR ile tek sohbet. PDR: ?with=<parentId> ile o veliyle sohbet.
 * Dönen mesajlar okundu olarak işaretlenir.
 */
messagesRouter.get("/", requireRole("parent", "counselor"), async (req, res, next) => {
  try {
    let other: { id: string; displayName: string; role: string } | undefined;
    if (req.user!.role === "parent") {
      const c = await counselorOf(req.user!.schoolId);
      if (!c) return res.json({ with: null, messages: [] });
      other = { id: c.id, displayName: c.displayName, role: c.role };
    } else {
      const { with: withId } = z.object({ with: z.string().uuid() }).parse(req.query);
      const p = await db.query.users.findFirst({ where: and(eq(users.id, withId), eq(users.schoolId, req.user!.schoolId), eq(users.role, "parent")) });
      if (!p) throw notFound("Veli bulunamadı");
      other = { id: p.id, displayName: p.displayName, role: p.role };
    }
    const me = req.user!.id;
    const rows = await db.query.messages.findMany({
      where: or(and(eq(messages.fromUserId, me), eq(messages.toUserId, other.id)), and(eq(messages.fromUserId, other.id), eq(messages.toUserId, me))),
      orderBy: asc(messages.createdAt),
    });
    await db
      .update(messages)
      .set({ readAt: new Date() })
      .where(and(eq(messages.toUserId, me), eq(messages.fromUserId, other.id), isNull(messages.readAt)));
    res.json({
      with: other,
      messages: rows.map((m) => ({ id: m.id, body: m.body, mine: m.fromUserId === me, createdAt: m.createdAt, readAt: m.readAt })),
    });
  } catch (e) {
    next(e);
  }
});

messagesRouter.post("/", requireRole("parent", "counselor"), async (req, res, next) => {
  try {
    const input = parseBody(req, z.object({ body: z.string().min(1).max(2000), toUserId: z.string().uuid().optional() }));
    let toUserId = input.toUserId;
    if (req.user!.role === "parent") {
      const c = await counselorOf(req.user!.schoolId);
      if (!c) throw badRequest("Okulda kayıtlı PDR uzmanı yok");
      toUserId = c.id;
    } else if (!toUserId) {
      throw badRequest("toUserId gerekli");
    }
    const [m] = await db
      .insert(messages)
      .values({ schoolId: req.user!.schoolId, fromUserId: req.user!.id, toUserId, body: input.body })
      .returning();
    res.status(201).json({ id: m.id, body: m.body, mine: true, createdAt: m.createdAt, readAt: null });
  } catch (e) {
    next(e);
  }
});

/** PDR: veli sohbetleri listesi (son mesaj + okunmamış sayısı) */
messagesRouter.get("/threads", requireRole("counselor"), async (req, res, next) => {
  try {
    const me = req.user!.id;
    const rows = await db
      .select({
        otherId: dsql<string>`case when ${messages.fromUserId} = ${me} then ${messages.toUserId} else ${messages.fromUserId} end`,
        lastBody: dsql<string>`(array_agg(${messages.body} order by ${messages.createdAt} desc))[1]`,
        lastAt: dsql<string>`max(${messages.createdAt})`,
        unread: dsql<number>`count(*) filter (where ${messages.toUserId} = ${me} and ${messages.readAt} is null)`,
      })
      .from(messages)
      .where(and(eq(messages.schoolId, req.user!.schoolId), or(eq(messages.fromUserId, me), eq(messages.toUserId, me))))
      .groupBy(dsql`1`)
      .orderBy(desc(dsql`max(${messages.createdAt})`));
    const ids = rows.map((r) => r.otherId);
    const people = ids.length ? await db.query.users.findMany({ where: (u, { inArray }) => inArray(u.id, ids), columns: { id: true, displayName: true } }) : [];
    const name = new Map(people.map((p) => [p.id, p.displayName]));
    res.json(rows.map((r) => ({ parentId: r.otherId, displayName: name.get(r.otherId) ?? "Veli", lastBody: r.lastBody, lastAt: r.lastAt, unread: Number(r.unread) })));
  } catch (e) {
    next(e);
  }
});
