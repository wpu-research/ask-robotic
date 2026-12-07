// Sınıf × kazanım ısı haritası ve öğrenci kazanım verisi için DB yükleyicileri (saf hesaplar: outcome-insights.ts).
// learning_* tabloları göç 0014 uygulanana kadar yoktur; çağıran sayfalar DATABASE_URL yokken boş durum gösterir.
import { and, eq, inArray, learningEvents, learningMastery, sql, type Db } from '@ask/db'
import { classStudents } from './classroom'
import { outcomeRegistry } from './learning/outcomes/index'
import { lastAttempts, outcomeHeatmap, studentOutcomes, type AttemptRow, type MasteryRow } from './outcome-insights'

const masteryRows = (db: Db, userIds: string[]): Promise<MasteryRow[]> =>
  userIds.length
    ? db.select({ userId: learningMastery.userId, outcomeId: learningMastery.outcomeId, alpha: learningMastery.alpha, beta: learningMastery.beta, attempts: learningMastery.attempts, lastAt: learningMastery.lastAt })
      .from(learningMastery).where(inArray(learningMastery.userId, userIds))
    : Promise.resolve([])

/** Öğrenme tabloları (göç 0014) henüz yoksa ya da sorgu düşerse sayfa boş durumla açılsın. */
async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try { return await p } catch (e) { console.warn('[class-outcomes] öğrenme verisi okunamadı:', (e as Error).message); return fallback }
}

export async function loadOutcomeHeatmap(db: Db, classId: string, lang: 'tr' | 'en' = 'tr') {
  const students = await classStudents(db, classId)
  const rows = await safe(masteryRows(db, students.map((s) => s.id)), [])
  return { students, map: outcomeHeatmap(students.map((s) => s.id), rows, outcomeRegistry, lang) }
}

/** Karne: öğrencinin kazanım listesi (zayıf önce) ve son 10 DOĞRULANMIŞ denemesi (sunucuda cevap anahtarıyla değerlendirilenler). Öğrencinin sınıfta olduğunu çağıran doğrular. */
export async function loadStudentLearning(db: Db, studentId: string, lang: 'tr' | 'en' = 'tr') {
  const [m, ev] = await safe(Promise.all([
    masteryRows(db, [studentId]),
    db.select({ itemId: learningEvents.itemId, outcomeIds: learningEvents.outcomeIds, correct: learningEvents.correct, confidence: learningEvents.confidence, distractor: learningEvents.distractor, source: learningEvents.source, at: learningEvents.at })
      .from(learningEvents).where(and(eq(learningEvents.userId, studentId), eq(learningEvents.verified, true))).orderBy(sql`${learningEvents.at} desc`).limit(10),
  ]), [[], []] as [MasteryRow[], AttemptRow[]])
  return { outcomes: studentOutcomes(m, outcomeRegistry, lang), attempts: lastAttempts(ev satisfies AttemptRow[], 10) }
}
