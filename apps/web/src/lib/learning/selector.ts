// "Bugün çalış" seçici (saf). Öncelik sırası (MIMARI §3): 1) vadesi gelen tekrar, 2) belirsiz/zayıf kazanım, 3) sıradaki yeni ünite.
// Oturum kısa tutulur: sınırlar seçeneklerle ayarlanır. Aynı kazanıma ait tekrar maddeleri arka arkaya gelmesin diye karıştırılır (aralıklı çeşitleme).
import { currentR, isDue } from './review'
import { levelOf, mean, uncertainty } from './mastery'
import type { Outcome, OutcomeRegistry } from './outcomes'
import type { LearnerState } from './types'

export type TodayTask =
  | { kind: 'review'; itemId: string; outcomeIds: string[]; due: string; retrievability: number }
  | { kind: 'weak'; outcomeId: string; mean: number; uncertainty: number; href?: string }
  | { kind: 'next'; outcomeId: string; href?: string }

export interface TodayOptions { course?: string; maxReview?: number; maxWeak?: number; /** Ders başına */ maxNext?: number }

const unlocked = (o: Outcome, state: LearnerState) => o.prereqs.every((p) => levelOf(state.mastery[p]) !== 'baslangic')

export function selectToday(state: LearnerState, reg: OutcomeRegistry, now: Date, opts: TodayOptions = {}): TodayTask[] {
  const { course, maxReview = 8, maxWeak = 3, maxNext = 1 } = opts
  const inScope = (id: string) => { const o = reg.get(id); return !!o && (!course || o.course === course) }

  // 1) Vadesi gelen tekrar: hatırlama olasılığı en düşük önce; kayıt defterinde olmayan kazanımın maddesi atlanır
  const due = Object.values(state.reviews)
    .filter((c) => isDue(c, now) && c.outcomeIds.some(inScope))
    .map((c) => ({ c, r: currentR(c, now) }))
    .sort((x, y) => x.r - y.r)
  const reviews: TodayTask[] = interleave(due, (x) => x.c.outcomeIds[0]).slice(0, maxReview)
    .map(({ c, r }) => ({ kind: 'review', itemId: c.itemId, outcomeIds: c.outcomeIds, due: c.due, retrievability: r }))

  // 2) Zayıf ve belirsiz: ustalaşılmamış, en az bir kanıtı olan; (1-ortalama) + belirsizlik büyük önce
  const weak: TodayTask[] = Object.entries(state.mastery)
    .filter(([id, cell]) => inScope(id) && cell.n > 0 && levelOf(cell) !== 'ustalasti')
    .map(([id, cell]) => ({ id, cell, score: 1 - mean(cell) + uncertainty(cell) }))
    .sort((x, y) => y.score - x.score)
    .slice(0, maxWeak)
    .map(({ id, cell }) => ({ kind: 'weak', outcomeId: id, mean: mean(cell), uncertainty: uncertainty(cell), href: reg.get(id)?.href }))

  // 3) Sıradaki ünite: hiç kanıtı olmayan, önkoşulları en az "gelişiyor" olan ilk kazanım (ders sırasıyla)
  const next: TodayTask[] = reg.all()
    .filter((o) => (!course || o.course === course) && !state.mastery[o.id] && unlocked(o, state))
    .filter((o, i, arr) => arr.slice(0, i).filter((x) => x.course === o.course).length < maxNext) // ders başına en çok maxNext
    .map((o) => ({ kind: 'next', outcomeId: o.id, href: o.href }))

  return [...reviews, ...weak, ...next]
}

/** Aynı anahtarlı (kazanım) elemanlar ardışık olmasın diye turlu dağıtım; kendi içindeki sıra korunur. */
function interleave<T>(items: T[], key: (t: T) => string): T[] {
  const groups = new Map<string, T[]>()
  for (const it of items) { const k = key(it); const g = groups.get(k); if (g) g.push(it); else groups.set(k, [it]) }
  const out: T[] = []
  const lists = [...groups.values()]
  for (let i = 0; out.length < items.length; i++) for (const l of lists) if (i < l.length) out.push(l[i])
  return out
}
