import bcrypt from "bcryptjs";
import { count } from "drizzle-orm";
import { generateCode } from "../lib/codes";
import { db } from "./client";
import { contentItems, schools, users } from "./schema";
import { seedContent } from "./seed-content";

export type BootstrapInfo = { created: boolean; schoolName?: string; schoolCode?: string; staffCode?: string; adminEmail?: string; adminPassword?: string };

/**
 * Yerel paketin ilk çalıştırması: veritabanı boşsa içerikleri yükler, bir pilot okul ve yönetici hesabı oluşturur.
 * Demo hesaplar (admin@demo.okul / 123456) YÜKLENMEZ: aynı ağdaki herkesin bildiği şifreler olurdu.
 * Yönetici şifresi rastgele üretilir ve yalnızca bu çağrının dönüşünde bulunur.
 */
export async function bootstrapIfEmpty(): Promise<BootstrapInfo> {
  const [{ n: contentCount }] = await db.select({ n: count() }).from(contentItems);
  if (Number(contentCount) === 0) await db.insert(contentItems).values(seedContent);

  const [{ n: schoolCount }] = await db.select({ n: count() }).from(schools);
  if (Number(schoolCount) > 0) return { created: false };

  const schoolName = "Pilot Okulu";
  const [school] = await db.insert(schools).values({ name: schoolName, code: generateCode(8), staffCode: generateCode(8) }).returning();
  const adminEmail = "yonetici@yerel.okul";
  const adminPassword = generateCode(8);
  await db.insert(users).values({
    schoolId: school.id,
    role: "admin",
    email: adminEmail,
    passwordHash: await bcrypt.hash(adminPassword, 10),
    displayName: "Yönetici",
  });
  return { created: true, schoolName, schoolCode: school.code, staffCode: school.staffCode, adminEmail, adminPassword };
}
