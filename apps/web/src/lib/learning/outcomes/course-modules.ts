// DB modüllerinin (ScratchJr, Scratch, Arduino, Sensörler, Robotik, AI, Mikro Kart, Oyun) kazanımları: hafta düzeyi 'slug.hNN'
// (üst kazanım) + ders düzeyi 'slug.hNN.<kisa-ad>' (haftada ders başına bir). Kısa ad haftanın derslerinin SIRASIYLA eşleşir
// (satır i = haftanın i. dersi); eşleşme course-modules.test.ts'te içerik (@ask/db) ile doğrulanır.
// Metinler packages/db içeriğinden istemciye çekilmez; burada elle tutulur. Veri: outcomes/modules/<kısa>-N.ts.
import type { Bloom } from '../types'
import type { Outcome } from '../outcomes'

/** Satır: [kısa ad, TR ifade (ölçülebilir fiil, yaşa uygun), EN ifade, Bloom]. */
export type ModLesson = readonly [string, string, string, Bloom]
export interface ModWeek { tr: string; en: string; bloom: Bloom; lessons: readonly ModLesson[] }
export type ModWeeks = Record<number, ModWeek>

export const moduleWeekId = (course: string, w: number) => `${course}.h${String(w).padStart(2, '0')}`

export const moduleOutcomes = (course: string, weeks: ModWeeks): Outcome[] =>
  Object.entries(weeks).flatMap(([wStr, wk]) => {
    const w = Number(wStr)
    const weekId = moduleWeekId(course, w)
    const parent: Outcome = { id: weekId, course, level: 1, order: w, unit: w, title: { tr: wk.tr, en: wk.en }, bloom: wk.bloom, prereqs: [] }
    const lessons = wk.lessons.map(([short, tr, en, bloom], i): Outcome => ({
      id: `${weekId}.${short}`, course, level: 1, order: w + (i + 1) / 10, unit: w, title: { tr, en }, bloom, prereqs: [],
    }))
    return [parent, ...lessons]
  })
