// DB modüllerinin quiz maddesi etiketleri için yardımcı. Madde kimliği içeriktekidir (QuizQuestion.id, ör. 'm3h2d6-q1'; modüller arası tekil).
// Her madde: ders kazanımı ('slug.hNN.<kisa-ad>') + hafta kazanımı ('slug.hNN'). Çeldirici notu yalnız öğretici yanlış anlamalar için.
import type { ItemTag } from '../items'
import { moduleWeekId } from '../outcomes/course-modules'
import type { Dist } from './course-tags'

/** const tag = moduleTagger('arduino-temelleri'); tag(2, 'digital-read', { 'm3h2d6-q1': { 0: d(...) }, 'm3h2d6-q2': {} }). */
export const moduleTagger = (course: string) => (week: number, lessonShort: string, items: Record<string, Dist>): ItemTag[] =>
  Object.entries(items).map(([itemId, distractors]) => ({
    itemId,
    outcomeIds: [`${moduleWeekId(course, week)}.${lessonShort}`, moduleWeekId(course, week)],
    distractors,
  }))
