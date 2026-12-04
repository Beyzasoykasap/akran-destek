import { createHash } from "node:crypto";
import { and, desc, eq, gt, isNull, or } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/client";
import { classes, pulseAnswers, pulseSurveys, students } from "../db/schema";
import { env } from "../env";
import { requireAuth, requireRole } from "../lib/auth";
import { badRequest, notFound } from "../lib/errors";
import { parseBody } from "../lib/validate";

export const pulseRouter = Router();
pulseRouter.use(requireAuth);

/** Hazır şablon — öğretmen bunu düzenleyip açar */
export const PULSE_TEMPLATE = [
  { id: "q1", text: "Bu hafta sınıfta kendimi güvende hissettim.", scale: 5 },
  { id: "q2", text: "Sınıfta herkes birbirine saygılı davrandı.", scale: 5 },
  { id: "q3", text: "Bir sorun olduğunda bir yetişkine söyleyebileceğimi biliyorum.", scale: 5 },
  { id: "q4", text: "Bu hafta dışlanan ya da üzülen birini gördüm.", scale: 5 },
];

/** Öğrenci kimliği hash'lenir: öğretmen kimin ne dediğini göremez, tekrar cevaplama engellenir */
const hashStudent = (surveyId: string, studentId: string) =>
  createHash("sha256").update(`${env.JWT_ACCESS_SECRET}:${surveyId}:${studentId}`).digest("hex");

const createSchema = z.object({
  classId: z.string().uuid(),
  title: z.string().min(3).max(160),
  questions: z.array(z.object({ id: z.string().min(1), text: z.string().min(3).max(300), scale: z.number().int().min(3).max(7) })).min(1).max(8),
  closesAt: z.string().datetime().optional(),
});

pulseRouter.get("/template", requireRole("teacher"), (_req, res) => res.json(PULSE_TEMPLATE));

pulseRouter.post("/", requireRole("teacher"), async (req, res, next) => {
  try {
    const input = parseBody(req, createSchema);
    const cls = await db.query.classes.findFirst({ where: and(eq(classes.id, input.classId), eq(classes.schoolId, req.user!.schoolId)) });
    if (!cls) throw badRequest("Sınıf bulunamadı");
    const [s] = await db
      .insert(pulseSurveys)
      .values({ classId: cls.id, teacherId: req.user!.id, title: input.title, questions: input.questions, closesAt: input.closesAt ? new Date(input.closesAt) : null })
      .returning();
    res.status(201).json(s);
  } catch (e) {
    next(e);
  }
});

/** Öğretmen: kendi anketleri (+cevap sayısı). Öğrenci: sınıfının açık anketleri (+cevapladı mı). */
pulseRouter.get("/", requireRole("teacher", "student"), async (req, res, next) => {
  try {
    if (req.user!.role === "teacher") {
      const rows = await db.query.pulseSurveys.findMany({
        where: eq(pulseSurveys.teacherId, req.user!.id),
        orderBy: desc(pulseSurveys.createdAt),
        with: { class: { columns: { id: true, name: true } } },
      });
      const out = [];
      for (const s of rows) {
        const answers = await db.query.pulseAnswers.findMany({ where: eq(pulseAnswers.surveyId, s.id), columns: { id: true } });
        out.push({ id: s.id, title: s.title, class: s.class, questionCount: s.questions.length, answerCount: answers.length, closesAt: s.closesAt, createdAt: s.createdAt });
      }
      return res.json(out);
    }
    const st = await db.query.students.findFirst({ where: eq(students.userId, req.user!.id) });
    if (!st) throw badRequest("Öğrenci kaydı bulunamadı");
    const rows = await db.query.pulseSurveys.findMany({
      where: and(eq(pulseSurveys.classId, st.classId), or(isNull(pulseSurveys.closesAt), gt(pulseSurveys.closesAt, new Date()))),
      orderBy: desc(pulseSurveys.createdAt),
    });
    const out = [];
    for (const s of rows) {
      const a = await db.query.pulseAnswers.findFirst({ where: and(eq(pulseAnswers.surveyId, s.id), eq(pulseAnswers.studentHash, hashStudent(s.id, st.userId))) });
      out.push({ id: s.id, title: s.title, questions: s.questions, answered: !!a, createdAt: s.createdAt });
    }
    res.json(out);
  } catch (e) {
    next(e);
  }
});

/** Öğretmen: toplu sonuç (ortalama + dağılım); bireysel cevap yok */
pulseRouter.get("/:id", requireRole("teacher"), async (req, res, next) => {
  try {
    const s = await db.query.pulseSurveys.findFirst({ where: and(eq(pulseSurveys.id, req.params.id), eq(pulseSurveys.teacherId, req.user!.id)), with: { class: { columns: { name: true } } } });
    if (!s) throw notFound("Anket bulunamadı");
    const answers = await db.query.pulseAnswers.findMany({ where: eq(pulseAnswers.surveyId, s.id) });
    const results = s.questions.map((q) => {
      const vals = answers.map((a) => a.answers[q.id]).filter((v): v is number => typeof v === "number");
      const dist = Array.from({ length: q.scale }, (_, i) => vals.filter((v) => v === i + 1).length);
      const avg = vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : null;
      return { id: q.id, text: q.text, scale: q.scale, count: vals.length, avg: avg === null ? null : Math.round(avg * 10) / 10, dist };
    });
    res.json({ id: s.id, title: s.title, className: s.class.name, closesAt: s.closesAt, createdAt: s.createdAt, answerCount: answers.length, results });
  } catch (e) {
    next(e);
  }
});

pulseRouter.post("/:id/answers", requireRole("student"), async (req, res, next) => {
  try {
    const { answers } = parseBody(req, z.object({ answers: z.record(z.number().int().min(1).max(7)) }));
    const st = await db.query.students.findFirst({ where: eq(students.userId, req.user!.id) });
    if (!st) throw badRequest("Öğrenci kaydı bulunamadı");
    const s = await db.query.pulseSurveys.findFirst({ where: and(eq(pulseSurveys.id, req.params.id), eq(pulseSurveys.classId, st.classId)) });
    if (!s) throw notFound("Anket bulunamadı");
    if (s.closesAt && s.closesAt < new Date()) throw badRequest("Anket kapanmış");
    for (const q of s.questions) {
      const v = answers[q.id];
      if (typeof v !== "number" || v < 1 || v > q.scale) throw badRequest(`"${q.text}" için geçerli bir cevap ver`);
    }
    const h = hashStudent(s.id, st.userId);
    const existing = await db.query.pulseAnswers.findFirst({ where: and(eq(pulseAnswers.surveyId, s.id), eq(pulseAnswers.studentHash, h)) });
    if (existing) throw badRequest("Bu anketi zaten cevapladın");
    await db.insert(pulseAnswers).values({ surveyId: s.id, studentHash: h, answers });
    res.status(201).json({ ok: true });
  } catch (e) {
    next(e);
  }
});
