import { z } from "zod";
import {
  AGE_GROUPS,
  CASE_STATUSES,
  CASE_STUDENT_ROLES,
  REPORT_CHANNELS,
  REPORT_TYPES,
  RISK_LEVELS,
  ROLES,
} from "./constants";

// ---------- Auth ----------

export const loginSchema = z.object({
  /** E-posta ya da toplu üretilmiş hesapların kullanıcı adı (örn. 7b-001). Alan adı mobil uyumluluk için "email" kalır. */
  email: z.string().trim().min(3).max(160),
  password: z.string().min(6),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** Öğrenci: okul kodu + sınıf kodu ile kayıt */
export const registerStudentSchema = z.object({
  schoolCode: z.string().min(4),
  classCode: z.string().min(4),
  displayName: z.string().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(6),
});
export type RegisterStudentInput = z.infer<typeof registerStudentSchema>;

/** Veli: öğrencinin ürettiği bağlantı kodu ile kayıt */
export const registerParentSchema = z.object({
  parentLinkCode: z.string().min(6),
  displayName: z.string().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(6),
});
export type RegisterParentInput = z.infer<typeof registerParentSchema>;

/** Personel (PDR/öğretmen): okul personel davet kodu ile kayıt */
export const registerStaffSchema = z.object({
  staffCode: z.string().min(6),
  role: z.enum(["counselor", "teacher"]),
  displayName: z.string().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(6),
});
export type RegisterStaffInput = z.infer<typeof registerStaffSchema>;

/** Okul kaydı: yeni okul + ilk yönetici hesabı (onboarding) */
export const registerSchoolSchema = z.object({
  schoolName: z.string().min(3).max(160),
  displayName: z.string().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(6),
});
export type RegisterSchoolInput = z.infer<typeof registerSchoolSchema>;

export const authUserSchema = z.object({
  id: z.string().uuid(),
  schoolId: z.string().uuid(),
  role: z.enum(ROLES),
  displayName: z.string(),
  email: z.string().email(),
});
export type AuthUser = z.infer<typeof authUserSchema>;

export const tokenPairSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: authUserSchema,
});
export type TokenPair = z.infer<typeof tokenPairSchema>;

// ---------- Reports ----------

export const createReportSchema = z.object({
  type: z.enum(REPORT_TYPES),
  description: z.string().min(10).max(2000),
  isAnonymous: z.boolean().default(true),
  channel: z.enum(REPORT_CHANNELS).default("web"),
});
export type CreateReportInput = z.infer<typeof createReportSchema>;

// ---------- Cases ----------

export const createCaseSchema = z.object({
  reportId: z.string().uuid().optional(),
  title: z.string().min(3).max(120),
  riskLevel: z.enum(RISK_LEVELS).default("medium"),
  students: z
    .array(
      z.object({
        studentId: z.string().uuid(),
        role: z.enum(CASE_STUDENT_ROLES),
      }),
    )
    .default([]),
});
export type CreateCaseInput = z.infer<typeof createCaseSchema>;

export const updateCaseSchema = z.object({
  title: z.string().min(3).max(120).optional(),
  riskLevel: z.enum(RISK_LEVELS).optional(),
  status: z.enum(CASE_STATUSES).optional(),
});
export type UpdateCaseInput = z.infer<typeof updateCaseSchema>;

export const createCaseNoteSchema = z.object({
  studentId: z.string().uuid().optional(),
  note: z.string().min(1).max(4000),
});
export type CreateCaseNoteInput = z.infer<typeof createCaseNoteSchema>;

// ---------- Content ----------

export const ageGroupSchema = z.enum(AGE_GROUPS);
