import { describe, expect, it } from 'vitest'
import { COURSE_TARGETS, courseItemId, unitOutcomeId } from '@/lib/course-targets'
import { COURSE_UNIT_OUTCOMES, COURSE_UNIT_ROWS } from './courses'
import { outcomeRegistry } from './index'
import { courseQuizItemId, courseQuizOutcomeIds } from '../items/course-quiz'

const SLUGS = ['llm', 'robot-kolu', 'sensor-ml', 'pytorch', 'opencv', 'raspberry-pi', 'arm-stm32', 'iot']

describe('kod içi ders ünite kazanımları', () => {
  for (const slug of SLUGS) {
    const target = COURSE_TARGETS.find((c) => c.slug === slug)!
    it(`${slug}: ünite sayısı = kazanım sayısı; kimlik ve başlıklar course-targets ile aynı`, () => {
      expect(target).toBeDefined()
      const outs = COURSE_UNIT_OUTCOMES.filter((o) => o.course === slug)
      expect(outs.length).toBe(target.units.length)
      expect(COURSE_UNIT_ROWS[slug].length).toBe(target.units.length)
      for (const u of target.units) {
        const o = outcomeRegistry.get(unitOutcomeId(slug, u.n))
        expect(o, `${slug} ${u.n}`).toBeDefined()
        expect(o!.title).toEqual(u.title)
        expect(o!.unit).toBe(u.n)
      }
    })
    it(`${slug}: madde kimliği courseItemId deseniyle aynı; etiket ünite kazanımı`, () => {
      for (const u of target.units) {
        expect(u.quizItems).toBeGreaterThan(0)
        for (let i = 0; i < u.quizItems; i++) {
          expect(courseQuizItemId(slug, u.n, i)).toBe(courseItemId(slug, u.n, i))
          expect(courseQuizItemId(slug, u.n, i)).toMatch(new RegExp(`^${slug}\\.u\\d\\d\\.q\\d+$`))
        }
        expect(courseQuizOutcomeIds(slug, u.n)).toEqual([unitOutcomeId(slug, u.n)])
      }
    })
  }
})
