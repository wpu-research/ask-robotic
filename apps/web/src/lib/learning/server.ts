// Sunucu izdüşümü: olayları kaydeder (tekilleştirir), ustalık ve tekrar tablolarını AYNI saf motorla günceller.
// Yalnız api/learning/* çağırır. Test: saf kısım engine.test.ts'te; bu dosya ince DB yapıştırıcısıdır.
import { and, eq, inArray, learningEvents, learningMastery, learningReviews, sql, type Db } from '@ask/db'
import { resolveItemKey, type KeyResolver } from './answer-key'
import { applyAttempt } from './engine'
import { outcomeRegistry } from './outcomes/index'
import type { OutcomeRegistry } from './outcomes'
import { emptyState, type AttemptEvent, type LearnerState } from './types'
import { evaluateEvent } from './verify'

const FUTURE_SKEW_MS = 5 * 60_000
const MAX_AGE_MS = 400 * 86_400_000

/** Sahte zaman damgalarını sınırlar: gelecekteki olay şimdiye çekilir, 400 günden eski olay atılır. */
export function normalizeEvents(events: readonly AttemptEvent[], now: Date): AttemptEvent[] {
  const out: AttemptEvent[] = []
  for (const e of events) {
    const t = Date.parse(e.at)
    if (Number.isNaN(t) || now.getTime() - t > MAX_AGE_MS) continue
    out.push(t - now.getTime() > FUTURE_SKEW_MS ? { ...e, at: now.toISOString() } : { ...e, at: new Date(t).toISOString() })
  }
  return out
}

export async function loadState(db: Db, userId: string): Promise<LearnerState> {
  const [m, r] = await Promise.all([
    db.select().from(learningMastery).where(eq(learningMastery.userId, userId)),
    db.select().from(learningReviews).where(eq(learningReviews.userId, userId)),
  ])
  const st = emptyState()
  for (const x of m) st.mastery[x.outcomeId] = { a: x.alpha, b: x.beta, n: x.attempts, at: x.lastAt.toISOString() }
  for (const x of r) st.reviews[x.itemId] = { itemId: x.itemId, outcomeIds: x.outcomeIds, s: x.stability, d: x.difficulty, reps: x.reps, lapses: x.lapses, last: x.lastAt.toISOString(), due: x.dueAt.toISOString() }
  return st
}

export async function syncEvents(db: Db, userId: string, input: readonly AttemptEvent[], now = new Date(), reg: OutcomeRegistry = outcomeRegistry, resolve: KeyResolver = resolveItemKey) {
  // Doğruluk SUNUCUDA hesaplanır (verify.ts): istemcinin correct/outcomeIds/distractor beyanı anahtarlı maddelerde yok sayılır
  const evaluated = normalizeEvents(input, now).map((e) => evaluateEvent(e, resolve))
  const events = evaluated.map((x) => x.event)
  const meta = new Map(evaluated.map((x) => [x.event.id, x]))
  let accepted = 0
  if (events.length) {
    await db.transaction(async (tx) => {
      const inserted = await tx.insert(learningEvents).values(events.map((e) => ({
        userId, clientId: e.id, itemId: e.itemId, outcomeIds: e.outcomeIds, correct: e.correct, verified: meta.get(e.id)!.verified, confidence: e.confidence ?? null,
        chosen: e.chosen ?? null, distractor: e.distractor ?? null, ms: e.ms ?? null, source: e.source, at: new Date(e.at),
      }))).onConflictDoNothing({ target: [learningEvents.userId, learningEvents.clientId] }).returning({ clientId: learningEvents.clientId })
      const fresh = new Set(inserted.map((r) => r.clientId))
      accepted = fresh.size
      // Yalnız bu istekte yeni kaydedilenler izdüşüme girer (doğrulanmamış quiz beyanları günlükte kalır, ustalığa girmez); bilinmeyen kazanımlar günlükte kalır, ustalığa girmez
      const apply = events
        .filter((e) => fresh.has(e.id) && meta.get(e.id)!.project)
        .map((e) => ({ ...e, outcomeIds: e.outcomeIds.filter((o) => reg.get(o)) }))
        .filter((e) => e.outcomeIds.length)
        .sort((x, y) => (x.at < y.at ? -1 : 1))
      if (!apply.length) return
      const oIds = [...new Set(apply.flatMap((e) => e.outcomeIds))]
      const iIds = [...new Set(apply.map((e) => e.itemId))]
      const [m, r] = await Promise.all([
        tx.select().from(learningMastery).where(and(eq(learningMastery.userId, userId), inArray(learningMastery.outcomeId, oIds))),
        tx.select().from(learningReviews).where(and(eq(learningReviews.userId, userId), inArray(learningReviews.itemId, iIds))),
      ])
      let st = emptyState()
      for (const x of m) st.mastery[x.outcomeId] = { a: x.alpha, b: x.beta, n: x.attempts, at: x.lastAt.toISOString() }
      for (const x of r) st.reviews[x.itemId] = { itemId: x.itemId, outcomeIds: x.outcomeIds, s: x.stability, d: x.difficulty, reps: x.reps, lapses: x.lapses, last: x.lastAt.toISOString(), due: x.dueAt.toISOString() }
      for (const e of apply) st = applyAttempt(st, e)
      const mRows = oIds.map((o) => ({ userId, outcomeId: o, alpha: st.mastery[o].a, beta: st.mastery[o].b, attempts: st.mastery[o].n, lastAt: new Date(st.mastery[o].at) }))
      await tx.insert(learningMastery).values(mRows).onConflictDoUpdate({
        target: [learningMastery.userId, learningMastery.outcomeId],
        set: { alpha: sql`excluded.alpha`, beta: sql`excluded.beta`, attempts: sql`excluded.attempts`, lastAt: sql`excluded.last_at` },
      })
      const rRows = iIds.map((i) => { const c = st.reviews[i]; return { userId, itemId: i, outcomeIds: c.outcomeIds, stability: c.s, difficulty: c.d, reps: c.reps, lapses: c.lapses, lastAt: new Date(c.last), dueAt: new Date(c.due) } })
      await tx.insert(learningReviews).values(rRows).onConflictDoUpdate({
        target: [learningReviews.userId, learningReviews.itemId],
        set: { outcomeIds: sql`excluded.outcome_ids`, stability: sql`excluded.stability`, difficulty: sql`excluded.difficulty`, reps: sql`excluded.reps`, lapses: sql`excluded.lapses`, lastAt: sql`excluded.last_at`, dueAt: sql`excluded.due_at` },
      })
    })
  }
  return { accepted, duplicates: events.length - accepted, state: await loadState(db, userId) }
}
