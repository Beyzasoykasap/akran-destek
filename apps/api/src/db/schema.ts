import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import {
  AGE_GROUPS,
  CASE_STATUSES,
  CASE_STUDENT_ROLES,
  CONTENT_KINDS,
  REPORT_CHANNELS,
  REPORT_STATUSES,
  REPORT_TYPES,
  RISK_LEVELS,
  ROLES,
} from "@akran/shared";

// ---------- Enums ----------
export const roleEnum = pgEnum("role", ROLES);
export const ageGroupEnum = pgEnum("age_group", AGE_GROUPS);
export const reportTypeEnum = pgEnum("report_type", REPORT_TYPES);
export const reportStatusEnum = pgEnum("report_status", REPORT_STATUSES);
export const reportChannelEnum = pgEnum("report_channel", REPORT_CHANNELS);
export const riskLevelEnum = pgEnum("risk_level", RISK_LEVELS);
export const caseStatusEnum = pgEnum("case_status", CASE_STATUSES);
export const caseStudentRoleEnum = pgEnum("case_student_role", CASE_STUDENT_ROLES);
export const contentKindEnum = pgEnum("content_kind", CONTENT_KINDS);

const ts = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ---------- Okul / sınıf ----------
export const schools = pgTable("schools", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 160 }).notNull(),
  /** Öğrenci kaydında kullanılan okul kodu */
  code: varchar("code", { length: 16 }).notNull().unique(),
  /** PDR/öğretmen kaydında kullanılan personel kodu */
  staffCode: varchar("staff_code", { length: 16 }).notNull().unique(),
  createdAt: ts(),
});

export const classes = pgTable("classes", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolId: uuid("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 32 }).notNull(), // "7-B"
  code: varchar("code", { length: 16 }).notNull().unique(),
  gradeLevel: integer("grade_level").notNull(), // 5..12
  ageGroup: ageGroupEnum("age_group").notNull(),
  createdAt: ts(),
});

// ---------- Kullanıcılar ----------
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolId: uuid("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  role: roleEnum("role").notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  createdAt: ts(),
});

export const students = pgTable("students", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  classId: uuid("class_id").notNull().references(() => classes.id),
  ageGroup: ageGroupEnum("age_group").notNull(),
  /** Velinin kayıt sırasında girdiği bağlantı kodu */
  parentLinkCode: varchar("parent_link_code", { length: 16 }).notNull().unique(),
});

export const parents = pgTable("parents", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
});

export const parentStudent = pgTable(
  "parent_student",
  {
    parentId: uuid("parent_id").notNull().references(() => parents.userId, { onDelete: "cascade" }),
    studentId: uuid("student_id").notNull().references(() => students.userId, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.parentId, t.studentId] })],
);

// ---------- Bildirimler ----------
export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolId: uuid("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  classId: uuid("class_id").notNull().references(() => classes.id),
  /** Anonim bildirimde NULL kalır — kimlik DB'ye hiç yazılmaz */
  reporterId: uuid("reporter_id").references(() => students.userId, { onDelete: "set null" }),
  isAnonymous: boolean("is_anonymous").notNull().default(true),
  type: reportTypeEnum("type").notNull(),
  description: text("description").notNull(),
  channel: reportChannelEnum("channel").notNull().default("web"),
  status: reportStatusEnum("status").notNull().default("new"),
  createdAt: ts(),
});

// ---------- Vakalar ----------
export const cases = pgTable("cases", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolId: uuid("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  reportId: uuid("report_id").references(() => reports.id, { onDelete: "set null" }),
  counselorId: uuid("counselor_id").notNull().references(() => users.id),
  title: varchar("title", { length: 160 }).notNull(),
  riskLevel: riskLevelEnum("risk_level").notNull().default("medium"),
  status: caseStatusEnum("status").notNull().default("open"),
  openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
});

export const caseStudents = pgTable(
  "case_students",
  {
    caseId: uuid("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
    studentId: uuid("student_id").notNull().references(() => students.userId, { onDelete: "cascade" }),
    role: caseStudentRoleEnum("role").notNull(),
  },
  (t) => [primaryKey({ columns: [t.caseId, t.studentId] })],
);

export const caseNotes = pgTable("case_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  caseId: uuid("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").notNull().references(() => users.id),
  /** Görüşme belirli bir öğrenciyle yapıldıysa */
  studentId: uuid("student_id").references(() => students.userId, { onDelete: "set null" }),
  note: text("note").notNull(),
  createdAt: ts(),
});

export const followUps = pgTable("follow_ups", {
  id: uuid("id").primaryKey().defaultRandom(),
  caseId: uuid("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  done: boolean("done").notNull().default(false),
  note: text("note"),
  createdAt: ts(),
});

// ---------- İçerik ----------
export const contentItems = pgTable("content_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: contentKindEnum("kind").notNull(),
  /** NULL = tüm yaş grupları (öğretmen/veli rehberleri) */
  ageGroup: ageGroupEnum("age_group"),
  title: varchar("title", { length: 160 }).notNull(),
  summary: text("summary"),
  body: jsonb("body").notNull().$type<Record<string, unknown>>(),
  durationMin: integer("duration_min").notNull().default(5),
  order: integer("order").notNull().default(0),
  createdAt: ts(),
});

export const studentProgress = pgTable(
  "student_progress",
  {
    studentId: uuid("student_id").notNull().references(() => students.userId, { onDelete: "cascade" }),
    contentId: uuid("content_id").notNull().references(() => contentItems.id, { onDelete: "cascade" }),
    /** Hikâyede sayfa, senaryoda düğüm sayısı, oyunda eşleşme sayısı */
    position: integer("position").notNull().default(0),
    /** NULL = devam ediyor */
    completedAt: timestamp("completed_at", { withTimezone: true }),
    choices: jsonb("choices").$type<Record<string, unknown>>(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.contentId] })],
);

// ---------- Nabız anketleri ----------
export const pulseSurveys = pgTable("pulse_surveys", {
  id: uuid("id").primaryKey().defaultRandom(),
  classId: uuid("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  teacherId: uuid("teacher_id").notNull().references(() => users.id),
  title: varchar("title", { length: 160 }).notNull(),
  /** [{ id, text, scale: 5 }] */
  questions: jsonb("questions").notNull().$type<Array<{ id: string; text: string; scale: number }>>(),
  closesAt: timestamp("closes_at", { withTimezone: true }),
  createdAt: ts(),
});

export const pulseAnswers = pgTable("pulse_answers", {
  id: uuid("id").primaryKey().defaultRandom(),
  surveyId: uuid("survey_id").notNull().references(() => pulseSurveys.id, { onDelete: "cascade" }),
  /** Öğrenci kimliği hash'lenir — öğretmen bireysel cevabı göremez, tekrar cevaplama engellenir */
  studentHash: varchar("student_hash", { length: 64 }).notNull(),
  answers: jsonb("answers").notNull().$type<Record<string, number>>(),
  createdAt: ts(),
});

// ---------- Mesajlar (veli ↔ PDR) ----------
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  schoolId: uuid("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  fromUserId: uuid("from_user_id").notNull().references(() => users.id),
  toUserId: uuid("to_user_id").notNull().references(() => users.id),
  body: text("body").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: ts(),
});

// ---------- Relations ----------
export const usersRelations = relations(users, ({ one }) => ({
  school: one(schools, { fields: [users.schoolId], references: [schools.id] }),
  student: one(students, { fields: [users.id], references: [students.userId] }),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  user: one(users, { fields: [students.userId], references: [users.id] }),
  class: one(classes, { fields: [students.classId], references: [classes.id] }),
  parents: many(parentStudent),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  class: one(classes, { fields: [reports.classId], references: [classes.id] }),
  reporter: one(students, { fields: [reports.reporterId], references: [students.userId] }),
}));

export const casesRelations = relations(cases, ({ one, many }) => ({
  report: one(reports, { fields: [cases.reportId], references: [reports.id] }),
  counselor: one(users, { fields: [cases.counselorId], references: [users.id] }),
  students: many(caseStudents),
  notes: many(caseNotes),
  followUps: many(followUps),
}));

export const caseStudentsRelations = relations(caseStudents, ({ one }) => ({
  case: one(cases, { fields: [caseStudents.caseId], references: [cases.id] }),
  student: one(students, { fields: [caseStudents.studentId], references: [students.userId] }),
}));

export const caseNotesRelations = relations(caseNotes, ({ one }) => ({
  case: one(cases, { fields: [caseNotes.caseId], references: [cases.id] }),
  author: one(users, { fields: [caseNotes.authorId], references: [users.id] }),
}));

export const pulseSurveysRelations = relations(pulseSurveys, ({ one }) => ({
  class: one(classes, { fields: [pulseSurveys.classId], references: [classes.id] }),
  teacher: one(users, { fields: [pulseSurveys.teacherId], references: [users.id] }),
}));

export const followUpsRelations = relations(followUps, ({ one }) => ({
  case: one(cases, { fields: [followUps.caseId], references: [cases.id] }),
}));
