import { describe, expect, it } from 'vitest'
import { buildCourse, buildTrainingCourse, courseInit, courseStep } from './course'

describe('eğitim parkuru', () => {
  const g = buildTrainingCourse()
  it('3 alçak, geniş kapı pist çevresinde', () => {
    expect(g).toHaveLength(3)
    for (const x of g) { expect(-x.pos[2]).toBeLessThanOrEqual(1.6); expect(x.half).toBeGreaterThan(buildCourse()[0].half); expect(Math.hypot(x.pos[0], x.pos[1])).toBeLessThan(20) }
  })
  it('sırayla geçilince biter', () => {
    const st = courseInit(); let last = ''
    for (const x of g) last = courseStep(g, st, [x.pos[0] - 1, x.pos[1], x.pos[2]], [x.pos[0] + 1, x.pos[1], x.pos[2]])
    expect(last).toBe('finish'); expect(st.passed).toBe(3)
  })
})
