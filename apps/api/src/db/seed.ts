import bcrypt from "bcryptjs";
import { FOLLOW_UP_DAYS } from "@akran/shared";
import { db, sql } from "./client";
import {
  caseNotes,
  caseStudents,
  cases,
  classes,
  contentItems,
  followUps,
  messages,
  parentStudent,
  parents,
  pulseAnswers,
  pulseSurveys,
  reports,
  schools,
  students,
  users,
} from "./schema";
import { seedContent } from "./seed-content";
import { PULSE_TEMPLATE } from "../routes/pulse";

/**
 * Tüm seed verileri kurgusaldır. Gerçek kişi veya okul verisi içermez.
 * Tüm hesapların şifresi: 123456
 */
const PASSWORD = "123456";

async function main() {
  const hash = await bcrypt.hash(PASSWORD, 10);

  const [school] = await db
    .insert(schools)
    .values({ name: "Atatürk Ortaokulu ve Anadolu Lisesi (Demo)", code: "DEMO2026", staffCode: "DEMOSTAFF" })
    .returning();

  const [cls7b, cls10a] = await db
    .insert(classes)
    .values([
      { schoolId: school.id, name: "7-B", code: "SINIF7B", gradeLevel: 7, ageGroup: "middle" },
      { schoolId: school.id, name: "10-A", code: "SINIF10A", gradeLevel: 10, ageGroup: "high" },
    ])
    .returning();

  const staff = await db
    .insert(users)
    .values([
      { schoolId: school.id, role: "admin", email: "admin@demo.okul", passwordHash: hash, displayName: "Okul Müdürü" },
      { schoolId: school.id, role: "counselor", email: "pdr@demo.okul", passwordHash: hash, displayName: "PDR Uzmanı Ayşe" },
      { schoolId: school.id, role: "teacher", email: "ogretmen@demo.okul", passwordHash: hash, displayName: "Öğretmen Mehmet" },
    ])
    .returning();
  const counselor = staff.find((u) => u.role === "counselor")!;

  const studentDefs = [
    { email: "ogrenci1@demo.okul", name: "Elif", cls: cls7b, link: "VELI0001" },
    { email: "ogrenci2@demo.okul", name: "Can", cls: cls7b, link: "VELI0002" },
    { email: "ogrenci3@demo.okul", name: "Zeynep", cls: cls7b, link: "VELI0003" },
    { email: "ogrenci4@demo.okul", name: "Mert", cls: cls10a, link: "VELI0004" },
    { email: "ogrenci5@demo.okul", name: "Defne", cls: cls10a, link: "VELI0005" },
  ];

  const studentUsers = await db
    .insert(users)
    .values(
      studentDefs.map((s) => ({
        schoolId: school.id,
        role: "student" as const,
        email: s.email,
        passwordHash: hash,
        displayName: s.name,
      })),
    )
    .returning();

  await db.insert(students).values(
    studentUsers.map((u, i) => ({
      userId: u.id,
      classId: studentDefs[i].cls.id,
      ageGroup: studentDefs[i].cls.ageGroup,
      parentLinkCode: studentDefs[i].link,
    })),
  );

  const parentUsers = await db
    .insert(users)
    .values([
      { schoolId: school.id, role: "parent", email: "veli1@demo.okul", passwordHash: hash, displayName: "Elif'in Velisi" },
      { schoolId: school.id, role: "parent", email: "veli4@demo.okul", passwordHash: hash, displayName: "Mert'in Velisi" },
    ])
    .returning();
  await db.insert(parents).values(parentUsers.map((p) => ({ userId: p.id })));
  await db.insert(parentStudent).values([
    { parentId: parentUsers[0].id, studentId: studentUsers[0].id },
    { parentId: parentUsers[1].id, studentId: studentUsers[3].id },
  ]);

  // Örnek bildirimler: biri anonim (reporterId yok), biri kimlikli
  const [anonReport, namedReport] = await db
    .insert(reports)
    .values([
      {
        schoolId: school.id,
        classId: cls7b.id,
        reporterId: null,
        isAnonymous: true,
        type: "witness",
        description:
          "Teneffüste sınıftan bir arkadaşımıza sürekli lakap takılıyor ve çantası saklanıyor. Birkaç kişi gülüyor, kimse bir şey demiyor.",
        channel: "app",
        status: "new",
      },
      {
        schoolId: school.id,
        classId: cls10a.id,
        reporterId: studentUsers[3].id,
        isAnonymous: false,
        type: "bullying",
        description:
          "Sınıf grubunda hakkımda uydurma mesajlar paylaşılıyor. Son iki haftadır okula gelmek istemiyorum.",
        channel: "web",
        status: "case_opened",
      },
    ])
    .returning();

  // Son 30 güne yayılmış kapatılmış geçmiş bildirimler (trend grafiği için; tamamı anonim ve kurgusal)
  const past = [27, 24, 24, 20, 17, 15, 12, 9, 9, 6, 4, 2].map((daysAgo, i) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(10 + (i % 6), 15, 0, 0);
    const cls = i % 3 === 0 ? cls10a : cls7b;
    return {
      schoolId: school.id,
      classId: cls.id,
      reporterId: null,
      isAnonymous: true,
      type: (["witness", "bullying", "help_request"] as const)[i % 3],
      description: "Geçmiş örnek bildirim (seed).",
      channel: (i % 2 ? "app" : "web") as "app" | "web",
      status: "closed" as const,
      createdAt: d,
    };
  });
  await db.insert(reports).values(past);

  // Kimlikli bildirimden açılmış örnek vaka
  const [demoCase] = await db
    .insert(cases)
    .values({
      schoolId: school.id,
      reportId: namedReport.id,
      counselorId: counselor.id,
      title: "10-A siber zorbalık bildirimi",
      riskLevel: "high",
      status: "open",
    })
    .returning();

  await db.insert(caseStudents).values([{ caseId: demoCase.id, studentId: studentUsers[3].id, role: "victim" }]);

  await db.insert(caseNotes).values({
    caseId: demoCase.id,
    authorId: counselor.id,
    studentId: studentUsers[3].id,
    note: "İlk görüşme yapıldı. Öğrenci mesajların ekran görüntülerini paylaştı. Sınıf öğretmeni bilgilendirilecek.",
  });

  const due = new Date();
  due.setDate(due.getDate() + FOLLOW_UP_DAYS);
  await db.insert(followUps).values({ caseId: demoCase.id, dueAt: due, note: "2 hafta sonra kontrol görüşmesi" });

  await db.insert(contentItems).values(seedContent);

  // Veli ↔ PDR örnek mesajlaşma (Mert'in velisi)
  const teacher = staff.find((u) => u.role === "teacher")!;
  await db.insert(messages).values([
    { schoolId: school.id, fromUserId: parentUsers[1].id, toUserId: counselor.id, body: "Merhaba, Mert son günlerde okula gitmek istemiyor. Görüşebilir miyiz?", readAt: new Date() },
    { schoolId: school.id, fromUserId: counselor.id, toUserId: parentUsers[1].id, body: "Merhaba, Mert ile görüştük ve bir plan oluşturduk. Yarın 10:00'da okulda konuşalım mı?" },
  ]);

  // 7-B için açık nabız anketi (3 cevap)
  const [survey] = await db
    .insert(pulseSurveys)
    .values({ classId: cls7b.id, teacherId: teacher.id, title: "Bu hafta sınıfımız nasıldı?", questions: PULSE_TEMPLATE })
    .returning();
  await db.insert(pulseAnswers).values([
    { surveyId: survey.id, studentHash: "seed-1", answers: { q1: 4, q2: 3, q3: 5, q4: 2 } },
    { surveyId: survey.id, studentHash: "seed-2", answers: { q1: 5, q2: 4, q3: 4, q4: 1 } },
    { surveyId: survey.id, studentHash: "seed-3", answers: { q1: 3, q2: 3, q3: 4, q4: 3 } },
  ]);

  console.log(`
Seed tamamlandı. Tüm şifreler: ${PASSWORD}

Okul kodu (öğrenci kaydı):   DEMO2026
Sınıf kodları:               SINIF7B (ortaokul), SINIF10A (lise)
Personel kodu (PDR/öğretmen): DEMOSTAFF
Veli bağlantı kodları:        VELI0001..VELI0005

Hesaplar:
  admin@demo.okul      (admin)
  pdr@demo.okul        (counselor)
  ogretmen@demo.okul   (teacher)
  ogrenci1..5@demo.okul (student)
  veli1@demo.okul, veli4@demo.okul (parent)

Anonim bildirim id: ${anonReport.id}
`);
  await sql.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
