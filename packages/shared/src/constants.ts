export const ROLES = ["admin", "counselor", "teacher", "student", "parent"] as const;
export type Role = (typeof ROLES)[number];

export const AGE_GROUPS = ["middle", "high"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export const REPORT_TYPES = ["bullying", "witness", "help_request"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const REPORT_STATUSES = ["new", "in_review", "case_opened", "closed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_CHANNELS = ["app", "web"] as const;
export type ReportChannel = (typeof REPORT_CHANNELS)[number];

export const RISK_LEVELS = ["low", "medium", "high", "critical"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const CASE_STATUSES = ["open", "monitoring", "closed"] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];

export const CASE_STUDENT_ROLES = ["victim", "perpetrator", "witness"] as const;
export type CaseStudentRole = (typeof CASE_STUDENT_ROLES)[number];

export const CONTENT_KINDS = [
  "story",
  "scenario",
  "game",
  "teacher_guide",
  "lesson_plan",
  "parent_guide",
] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

/** Vaka açıldıktan kaç gün sonra takip hatırlatıcısı düşer */
export const FOLLOW_UP_DAYS = 14;

/** Türkçe etiketler — UI'da ortak kullanım */
export const LABELS = {
  role: {
    admin: "Okul Yöneticisi",
    counselor: "PDR Uzmanı",
    teacher: "Öğretmen",
    student: "Öğrenci",
    parent: "Veli",
  },
  ageGroup: { middle: "Ortaokul", high: "Lise" },
  reportType: {
    bullying: "Zorbalığa maruz kaldım",
    witness: "Zorbalığa tanık oldum",
    help_request: "Yardım istiyorum",
  },
  reportStatus: {
    new: "Yeni",
    in_review: "İnceleniyor",
    case_opened: "Vaka açıldı",
    closed: "Kapatıldı",
  },
  riskLevel: { low: "Düşük", medium: "Orta", high: "Yüksek", critical: "Kritik" },
  caseStatus: { open: "Açık", monitoring: "Takipte", closed: "Kapatıldı" },
  caseStudentRole: { victim: "Mağdur", perpetrator: "Zorbalık yapan", witness: "Tanık" },
  choiceKind: { passive: "Pasif kalma", support: "Doğrudan destek", seek_help: "Yardım isteme" },
  contentKind: {
    story: "Hikâye",
    scenario: "Rol Yapma Senaryosu",
    game: "Empati Oyunu",
    teacher_guide: "Etkinlik Rehberi",
    lesson_plan: "Ders Planı",
    parent_guide: "Veli Rehberi",
  },
} as const;

/** Toplu üretilen öğrenci hesaplarında kullanıcı adının tamamlandığı sahte e-posta alanı (örn. 7b-001 -> 7b-001@yerel.okul) */
export const LOCAL_USER_DOMAIN = "@yerel.okul";

/** Girişte "@" içermeyen girdi kullanıcı adı sayılır ve yerel alanla tamamlanır */
export function loginIdentifierToEmail(identifier: string): string {
  const id = identifier.trim();
  return id.includes("@") ? id : `${id.toLowerCase()}${LOCAL_USER_DOMAIN}`;
}

/**
 * Senaryo seçeneklerinin araştırma etiketi (yalnızca sonuç grafikleri için; öğrenciye gösterilmez).
 * passive: olaya karışmama / sessiz kalma · support: kişinin yanında durma, doğrudan müdahale ·
 * seek_help: yetişkine, PDR'ye ya da platforma başvurma. Etiketler taslaktır; PDR uzmanı/hoca onayı gerekir.
 */
export const CHOICE_KINDS = ["passive", "support", "seek_help"] as const;
export type ChoiceKind = (typeof CHOICE_KINDS)[number];

/** Sonuç grafiklerinde bir sınıf/grup için dağılım göstermek için gereken en az öğrenci sayısı (küçük grupta kimlik tahminini önler) */
export const MIN_GROUP_SIZE = 5;
