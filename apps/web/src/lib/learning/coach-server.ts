// AI koç: DB yardımcıları. Yalnız api/learning/coach çağırır.
import { and, consents, eq, sql, type Db } from '@ask/db'

/** 13 yaş altı. Doğum yılı bilinmiyorsa (null) küçük sayılmaz: tutor'daki mevcut kabulle aynı. */
export const isUnder13 = (age: number | null) => age !== null && age < 13

/** En son 'ai_tutor' onayı VERİLMİŞ ve onayı veren başka biri (veli/öğretmen) mi? Kişinin kendi onayı yetmez. */
export async function hasGuardianAiConsent(db: Db, userId: string): Promise<boolean> {
  const [r] = await db.select({ granted: consents.granted, by: consents.grantedBy }).from(consents)
    .where(and(eq(consents.userId, userId), eq(consents.kind, 'ai_tutor'))).orderBy(sql`${consents.at} desc`).limit(1)
  return !!r && r.granted && r.by !== null && r.by !== userId
}
