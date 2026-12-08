// SADECE SUNUCU: madde (quiz sorusu) cevap anahtarı çözümleyici. Doğruluk yalnız buradan hesaplanır; istemcinin "correct"
// beyanı hiçbir yerde esas alınmaz. Madde kimliği: '<ders>.uNN.qK' (K 1'den) = items.ts droneItemId / course-targets courseItemId.
import type { ItemTag } from './items'
import { courseTagOrDefault, droneTagOrDefault } from './items/index'
import { moduleItemKey } from './module-keys'
import { COURSE_UNITS, type QuizLike } from './unit-data'

const ITEM_RE = /^([a-z][a-z0-9-]*)\.u(\d{2})\.q(\d{1,3})$/

export interface ItemKey {
  slug: string
  unit: number
  /** 0 tabanlı soru sırası. */
  index: number
  answer: number
  optionCount: number
  /** Madde etiketi (kazanım + çeldirici); etiket yoksa ünite düzeyi kazanım. */
  tag: ItemTag
  quiz: { tr: QuizLike; en: QuizLike }
  /** Sayısal madde: `answer` doğru sayı, `optionCount` 0; cevap `value` ile gelir ve |value - answer| <= tolerance sayılır. */
  numeric?: { tolerance: number; unit?: string }
}

export type KeyResolver = (itemId: string) => ItemKey | undefined

/** Cevap anahtarı olan (gerçek quiz sorusu) maddeyi çözer; bilinmeyen/tamamlama maddesi için undefined. */
export const resolveItemKey: KeyResolver = (itemId) => {
  const m = ITEM_RE.exec(itemId)
  if (!m) return moduleItemKey(itemId)
  const [, slug, u, q] = m
  const unit = COURSE_UNITS[slug]?.find((x) => x.n === Number(u))
  const index = Number(q) - 1
  const tr = unit?.tr.quiz?.[index]
  if (!unit || !tr) return undefined
  const en = unit.en.quiz?.[index] ?? tr
  const n = unit.n
  const tag = slug === 'drone' ? droneTagOrDefault(itemId, n) : courseTagOrDefault(slug, n, index)
  return { slug, unit: n, index, answer: tr.answer, optionCount: tr.options.length, tag, quiz: { tr, en } }
}
