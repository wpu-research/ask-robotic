// Aralıklı tekrar: FSRS'ten esinlenen sade (lite) bir model. Kod FSRS projesinden kopyalanmadı; fikirler (kararlılık S, zorluk D,
// hatırlama olasılığı R, hedef tutma %90) kavramsal olarak aynıdır, formüller ve sabitler bu dosyaya özgüdür ve ölçümle ayarlanacaktır
// (sabitler bu yüzden dışa açık). Unutma eğrisi: R(t) = 0.9^(t/S) (S gün, t geçen gün): t = S iken R = %90.
import type { Confidence, ReviewCard } from './types'

export const DAY_MS = 86_400_000
export const TARGET_R = 0.9
export const MAX_INTERVAL_DAYS = 365
/** Yanlıştan sonra aynı oturumda yeniden sorulma gecikmesi. */
export const RELEARN_MS = 10 * 60_000

export type Grade = 'again' | 'hard' | 'good' | 'easy'

/** İlk kararlılık (gün) ve ilk zorluk. */
export const INIT_S: Record<Grade, number> = { again: 0.007, hard: 1, good: 2, easy: 4 }
export const INIT_D: Record<Grade, number> = { again: 7, hard: 6, good: 5, easy: 3.5 }
/** Başarılı tekrarda kararlılık çarpanı (R düşükken, yani gerçekten unutmaya yakınken yapılan tekrar daha çok kazandırır). */
export const GROWTH: Record<'hard' | 'good' | 'easy', number> = { hard: 1.4, good: 2.3, easy: 3.4 }

/** Doğru cevabın derecesi: güven 1 → zor, 2 → iyi, 3 → kolay. Yanlış → again. */
export function gradeOf(correct: boolean, confidence: Confidence | undefined): Grade {
  if (!correct) return 'again'
  return confidence === 1 ? 'hard' : confidence === 3 ? 'easy' : 'good'
}

export const retrievability = (s: number, elapsedDays: number) => Math.pow(TARGET_R, Math.max(0, elapsedDays) / Math.max(s, 1e-3))

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

export function reviewCard(card: ReviewCard | undefined, itemId: string, outcomeIds: string[], grade: Grade, nowIso: string): ReviewCard {
  const now = Date.parse(nowIso)
  if (!card) {
    const s = INIT_S[grade]
    return {
      itemId, outcomeIds, s, d: INIT_D[grade], reps: 1, lapses: grade === 'again' ? 1 : 0, last: nowIso,
      due: new Date(now + (grade === 'again' ? RELEARN_MS : s * DAY_MS)).toISOString(),
    }
  }
  // Olaylar sırasız gelirse (eski olay) kartı geriye götürme
  const elapsedDays = Math.max(0, (now - Date.parse(card.last)) / DAY_MS)
  const r = retrievability(card.s, elapsedDays)
  let s: number
  let d = card.d
  if (grade === 'again') {
    s = Math.max(0.007, Math.min(card.s * 0.3, 2))
    d = clamp(d + 0.8, 1, 10)
  } else {
    // Zor maddede (D yüksek) büyüme azalır; R düşükken yapılan tekrar daha çok kazandırır (0.7..1.3 aralığında).
    const difficultyScale = 1.15 - d * 0.05
    const retrievalBonus = clamp(1.3 - r * 0.6, 0.7, 1.3)
    s = card.s * (1 + (GROWTH[grade] - 1) * difficultyScale * retrievalBonus)
    d = clamp(d + (grade === 'hard' ? 0.2 : grade === 'good' ? -0.15 : -0.35), 1, 10)
  }
  s = clamp(s, 0.007, MAX_INTERVAL_DAYS)
  const intervalMs = grade === 'again' ? RELEARN_MS : Math.min(s, MAX_INTERVAL_DAYS) * DAY_MS
  return {
    itemId, outcomeIds: card.outcomeIds.length ? card.outcomeIds : outcomeIds, s, d,
    reps: card.reps + 1, lapses: card.lapses + (grade === 'again' ? 1 : 0),
    last: nowIso > card.last ? nowIso : card.last,
    due: new Date(now + intervalMs).toISOString(),
  }
}

export const isDue = (card: ReviewCard, now: Date) => Date.parse(card.due) <= now.getTime()

/** Şu anki hatırlama olasılığı (0-1). */
export const currentR = (card: ReviewCard, now: Date) => retrievability(card.s, (now.getTime() - Date.parse(card.last)) / DAY_MS)
