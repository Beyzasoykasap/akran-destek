import type { CaseStatus, CaseStudentRole, ReportChannel, ReportStatus, ReportType, RiskLevel } from "@akran/shared";

export type ReportRow = {
  id: string;
  type: ReportType;
  status: ReportStatus;
  channel: ReportChannel;
  isAnonymous: boolean;
  description: string;
  createdAt: string;
  class: { id: string; name: string };
  reporter: { id: string; displayName: string } | null;
};

export type CaseRow = {
  id: string;
  title: string;
  riskLevel: RiskLevel;
  status: CaseStatus;
  openedAt: string;
  closedAt: string | null;
  counselor: { displayName: string };
  studentCount: number;
};

export type CaseDetail = {
  id: string;
  title: string;
  riskLevel: RiskLevel;
  status: CaseStatus;
  openedAt: string;
  closedAt: string | null;
  report: { id: string; type: ReportType; description: string; isAnonymous: boolean; createdAt: string } | null;
  counselor: { id: string; displayName: string };
  students: { studentId: string; role: CaseStudentRole; displayName: string; className: string }[];
  notes: { id: string; note: string; studentId: string | null; createdAt: string; author: { displayName: string } }[];
  followUps: { id: string; dueAt: string; done: boolean; note: string | null }[];
};

export type FollowUpRow = {
  id: string;
  caseId: string;
  caseTitle: string;
  riskLevel: RiskLevel;
  dueAt: string;
  note: string | null;
  done: boolean;
};

export type StudentOption = { id: string; displayName: string; classId: string; className: string };

export type Stats = {
  days: number;
  reports: {
    total: number;
    anonymous: number;
    daily: { date: string; count: number }[];
    byType: Record<string, number>;
    byClass: { classId: string; name: string; count: number }[];
    byChannel: { app: number; web: number };
  };
  cases: { open: number; byRisk: Record<string, number>; byStatus: Record<string, number>; avgCloseDays: number | null; overdueFollowUps: number };
};
