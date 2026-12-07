// Olay → durum: tek bir cevabı ustalığa ve tekrar kartına uygular. İstemci (localStorage) ve sunucu (DB izdüşümü) AYNI fonksiyonu kullanır.
import { gradeOf, reviewCard } from './review'
import { updateMastery } from './mastery'
import { emptyState, type AttemptEvent, type LearnerState } from './types'

/** Saf: yeni durum döner, girdiyi değiştirmez. Kazanımsız olay yok sayılır. */
export function applyAttempt(state: LearnerState, ev: AttemptEvent): LearnerState {
  if (!ev.outcomeIds.length) return state
  const mastery = { ...state.mastery }
  for (const o of ev.outcomeIds) mastery[o] = updateMastery(mastery[o], ev.correct, ev.confidence, ev.at)
  const reviews = { ...state.reviews, [ev.itemId]: reviewCard(state.reviews[ev.itemId], ev.itemId, ev.outcomeIds, gradeOf(ev.correct, ev.confidence), ev.at) }
  return { v: 1, mastery, reviews }
}

/** Olayları zamana göre sıralayıp uygular (tekrar kartı sıraya duyarlıdır). */
export function applyAll(state: LearnerState, events: readonly AttemptEvent[]): LearnerState {
  return [...events].sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0)).reduce(applyAttempt, state)
}

/** Günlükten sıfırdan yeniden hesap (izdüşüm bozulursa/formül değişirse). */
export const rebuild = (events: readonly AttemptEvent[]): LearnerState => applyAll(emptyState(), events)
