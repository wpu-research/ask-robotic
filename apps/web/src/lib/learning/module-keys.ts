// SADECE SUNUCU: DB modül quiz maddelerinin cevap anahtarı (içerik paketi packages/db; kimlik içeriktekidir, ör. 'm3h2d6-q1').
// İstemci paketine ASLA alınmaz (answer-key.ts yalnız api/* ve server.ts içinden gelir). Dizin ilk çağrıda tembel kurulur.
import { allModules, type QuizQuestion } from '@ask/db'
import type { ItemKey } from './answer-key'
import { itemTags } from './items/index'
import { moduleWeekId } from './outcomes/course-modules'
import { outcomeRegistry } from './outcomes/index'
import type { QuizLike } from './unit-data'

interface Entry { slug: string; week: number; index: number; tr: QuizQuestion; en: QuizQuestion }

let index: Map<string, Entry> | undefined
function build(): Map<string, Entry> {
  const map = new Map<string, Entry>()
  for (const m of allModules) {
    m.weeks.forEach((w, wi) => {
      for (const l of w.lessons) {
        l.quiz?.forEach((q, i) => {
          if (map.has(q.id)) return // kimlik modüller arası tekil olmalı; çakışmada ilk kayıt esas
          map.set(q.id, { slug: m.slug, week: wi + 1, index: i, tr: q, en: l.contentEn?.quiz?.[i] ?? q })
        })
      }
    })
  }
  return map
}

const like = (q: QuizQuestion): QuizLike => ({ q: q.prompt, options: q.options ?? [], answer: q.answer, why: q.explanation })

/** DB modül maddesinin anahtarı; bilinmeyen kimlik için undefined. Etiket yoksa hafta düzeyi kazanıma düşer (kazanım kayıtlıysa). */
export function moduleItemKey(itemId: string): ItemKey | undefined {
  const e = (index ??= build()).get(itemId)
  if (!e) return undefined
  const weekId = moduleWeekId(e.slug, e.week)
  const tag = itemTags.get(itemId) ?? { itemId, outcomeIds: outcomeRegistry.get(weekId) ? [weekId] : [] }
  const numeric = e.tr.kind === 'numeric'
  return {
    slug: e.slug, unit: e.week, index: e.index,
    answer: e.tr.answer, optionCount: numeric ? 0 : e.tr.options?.length ?? 0,
    tag, quiz: { tr: like(e.tr), en: like(e.en) },
    ...(numeric ? { numeric: { tolerance: e.tr.tolerance ?? 0, ...(e.tr.unit ? { unit: e.tr.unit } : {}) } } : {}),
  }
}
