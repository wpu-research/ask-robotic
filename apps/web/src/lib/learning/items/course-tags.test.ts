import { describe, expect, it } from 'vitest'
import { COURSE_TARGETS, courseItemId, unitOutcomeId } from '@/lib/course-targets'
import { UNITS as LLM } from '@/lib/llm/course'
import { UNITS as ROBOT_KOLU } from '@/lib/robot-kolu/course'
import { RPI_COURSE } from '@/lib/rpi/course'
import { STM32_COURSE } from '@/lib/stm32/course'
import { IOT_UNITS } from '@/lib/iot/course'
import { SML_UNITS } from '@/lib/sensor-ml/course'
import { CV_UNITS } from '@/lib/opencv/course'
import { PT_UNITS } from '@/lib/pytorch/course'
import { itemTags, courseTagOrDefault, COURSE_ITEM_TAGS } from './index'
import { outcomeRegistry, COURSE_TOPIC_OUTCOMES } from '../outcomes/index'

interface QU { n: number; tr: { quiz: readonly { options: readonly string[]; answer: number }[] }; en: { quiz: readonly { options: readonly string[]; answer: number }[] } }
const COURSES: Record<string, readonly QU[]> = {
  'robot-kolu': ROBOT_KOLU as unknown as QU[], llm: LLM as unknown as QU[], 'sensor-ml': SML_UNITS as unknown as QU[], pytorch: PT_UNITS as unknown as QU[],
  opencv: CV_UNITS as unknown as QU[], 'raspberry-pi': RPI_COURSE.units as unknown as QU[], 'arm-stm32': STM32_COURSE.units as unknown as QU[], iot: IOT_UNITS as unknown as QU[],
}

describe('kod içi dersler: konu kazanımı ve madde etiketleri', () => {
  it('konu kazanımı kimlikleri benzersiz, ders/ünite ile uyumlu, TR/EN dolu; ünite başına 2-4', () => {
    const ids = outcomeRegistry.all().map((o) => o.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const o of COURSE_TOPIC_OUTCOMES) {
      expect(o.id.startsWith(`${o.course}.u${String(o.unit).padStart(2, '0')}.`), o.id).toBe(true)
      expect(o.title.tr.length, o.id).toBeGreaterThan(10)
      expect(o.title.en.length, o.id).toBeGreaterThan(10)
    }
    for (const slug of Object.keys(COURSES)) {
      for (const u of COURSES[slug]) {
        const n = COURSE_TOPIC_OUTCOMES.filter((o) => o.course === slug && o.unit === u.n).length
        expect(n, `${slug} ünite ${u.n}`).toBeGreaterThanOrEqual(2)
        expect(n, `${slug} ünite ${u.n}`).toBeLessThanOrEqual(4)
      }
    }
  })
  for (const [slug, units] of Object.entries(COURSES)) {
    it(`${slug}: ders hedefleriyle eşit; her maddenin kazanımı ve çeldirici etiketi var`, () => {
      const target = COURSE_TARGETS.find((c) => c.slug === slug)!
      expect(units.length).toBe(target.units.length)
      let tagged = 0
      for (const u of units) {
        expect(u.en.quiz.length).toBe(u.tr.quiz.length)
        u.tr.quiz.forEach((q, i) => {
          const itemId = courseItemId(slug, u.n, i)
          const t = itemTags.get(itemId)
          expect(t, itemId).toBeDefined()
          expect(courseTagOrDefault(slug, u.n, i)).toBe(t)
          expect(u.en.quiz[i].answer, `${itemId} TR/EN doğru şık`).toBe(q.answer)
          expect(t!.outcomeIds).toContain(unitOutcomeId(slug, u.n))
          const topics = t!.outcomeIds.filter((x) => x !== unitOutcomeId(slug, u.n))
          expect(topics.length, itemId).toBeGreaterThanOrEqual(1)
          expect(topics.length, itemId).toBeLessThanOrEqual(2)
          for (const o of topics) {
            const oc = outcomeRegistry.get(o)
            expect(oc, `${itemId} -> ${o}`).toBeDefined()
            expect(oc!.course).toBe(slug)
            expect(oc!.unit, `${itemId} ünite dışı kazanım`).toBe(u.n)
          }
          const ds = Object.entries(t!.distractors ?? {})
          expect(ds.length, `${itemId} çeldirici`).toBeGreaterThanOrEqual(1)
          expect(new Set(ds.map(([, v]) => v.id)).size).toBe(ds.length)
          for (const [k, v] of ds) {
            const idx = Number(k)
            expect(idx, itemId).not.toBe(q.answer)
            expect(idx, itemId).toBeLessThan(q.options.length)
            expect(v.id).toMatch(/^[a-z0-9-]+$/)
            for (const s of [v.misconception.tr, v.misconception.en, v.why.tr, v.why.en]) expect(s.length, `${itemId} ${v.id}`).toBeGreaterThan(8)
            tagged++
          }
        })
      }
      expect(tagged).toBeGreaterThan(0)
    })
  }
  it('her konu kazanımına en az bir madde bağlı', () => {
    const used = new Set(COURSE_ITEM_TAGS.flatMap((t) => t.outcomeIds))
    for (const o of COURSE_TOPIC_OUTCOMES) expect(used.has(o.id), `${o.id} hiçbir maddeye bağlı değil`).toBe(true)
  })
})
