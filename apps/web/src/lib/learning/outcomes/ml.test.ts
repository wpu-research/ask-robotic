import { describe, expect, it } from 'vitest'
import { COURSE_TARGETS, courseItemId, unitOutcomeId } from '@/lib/course-targets'
import { LESSONS } from '@/lib/ml/lessons'
import { ML_UNIT_OUTCOMES, ML_UNIT_ROWS } from './ml'
import { outcomeRegistry } from './index'
import { mlCompleteItemId, courseQuizOutcomeIds } from '../items/course-quiz'

describe('makine öğrenmesi ünite kazanımları', () => {
  const target = COURSE_TARGETS.find((c) => c.slug === 'makine-ogrenmesi')!
  it('her ders için bir kazanım; sıra ve kayıt defteri course-targets ile aynı', () => {
    expect(ML_UNIT_OUTCOMES.length).toBe(LESSONS.length)
    expect(ML_UNIT_ROWS.map((r) => r[0])).toEqual(LESSONS.map((l) => l.n))
    expect(target.units.length).toBe(LESSONS.length)
    for (const u of target.units) {
      const o = outcomeRegistry.get(unitOutcomeId('makine-ogrenmesi', u.n))
      expect(o, `u${u.n}`).toBeDefined()
      expect(o!.unit).toBe(u.n)
      expect(o!.title.tr.length).toBeGreaterThan(10)
      expect(o!.title.en.length).toBeGreaterThan(10)
    }
  })
  it('Bitirdim maddesi courseItemId deseniyle aynı; etiket ünite kazanımı; ünite başına 1 madde', () => {
    for (const u of target.units) {
      expect(u.quizItems).toBe(1)
      expect(mlCompleteItemId(u.n)).toBe(courseItemId('makine-ogrenmesi', u.n, 0))
      expect(courseQuizOutcomeIds('makine-ogrenmesi', u.n)).toEqual([unitOutcomeId('makine-ogrenmesi', u.n)])
    }
  })
})
