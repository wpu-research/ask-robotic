// Sunucu tarafı değerlendirme (saf; cevap anahtarı çözümleyici enjekte edilir). Güven modeli:
//  - Anahtarı olan madde: doğruluk, SEÇİLEN şıktan sunucuda hesaplanır; istemcinin `correct`, `outcomeIds` ve `distractor` alanları yok sayılır
//    (kazanım/çeldirici sunucu etiketinden gelir). Seçim yoksa/aralık dışıysa değerlendirilemez: doğrulanmamış, ustalığa girmez.
//  - Anahtarı olmayan madde: yalnızca TAMAMLAMA kaynakları ('bitirdim' = ML ünitesi, 'drone-lab' = sahne bitti) kabul edilir; bunlar
//    öz-bildirimdir (değerlendirme değil): verified=false, ama ilerleme/ustalığa girer. Diğerleri günlükte kalır, ustalığa girmez, correct=false.
import type { ItemKey, KeyResolver } from './answer-key'
import type { AttemptEvent } from './types'

/** Öz-bildirimli tamamlama olayı kaynakları (cevap anahtarı yok; öğretmen panelinde "değerlendirme" sayılmaz). */
export const COMPLETION_SOURCES: ReadonlySet<string> = new Set(['bitirdim', 'drone-lab'])

export interface EvaluatedEvent {
  event: AttemptEvent
  /** Cevap anahtarıyla sunucuda doğrulandı: öğretmen panelinde "değerlendirme" yalnız bunlardır. */
  verified: boolean
  /** Ustalık/tekrar izdüşümüne girer mi. */
  project: boolean
}

export function evaluateEvent(e: AttemptEvent, resolve: KeyResolver): EvaluatedEvent {
  const key: ItemKey | undefined = resolve(e.itemId)
  if (key?.numeric) {
    // Sayısal madde: istemcinin `correct`/`chosen` beyanı yok sayılır; yalnız `value` sunucuda toleransla değerlendirilir
    const { distractor: _d, chosen: _c, ...rest } = e
    void _d; void _c
    if (typeof e.value !== 'number' || !Number.isFinite(e.value)) return { event: { ...rest, correct: false }, verified: false, project: false }
    const correct = Math.abs(e.value - key.answer) <= key.numeric.tolerance + 1e-9
    return { event: { ...rest, outcomeIds: key.tag.outcomeIds, correct }, verified: true, project: true }
  }
  if (key) {
    if (e.chosen === undefined || e.chosen < 0 || e.chosen >= key.optionCount) return { event: { ...e, correct: false }, verified: false, project: false }
    const { distractors, outcomeIds } = key.tag
    const correct = e.chosen === key.answer
    const distractor = correct ? undefined : distractors?.[e.chosen]?.id
    const { distractor: _claimed, ...rest } = e
    void _claimed
    return { event: { ...rest, outcomeIds, correct, ...(distractor ? { distractor } : {}) }, verified: true, project: true }
  }
  if (COMPLETION_SOURCES.has(e.source)) return { event: e, verified: false, project: true }
  return { event: { ...e, correct: false }, verified: false, project: false }
}
