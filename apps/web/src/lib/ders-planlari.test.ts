import { describe, expect, it } from 'vitest'
import type { CatalogModule } from './catalog'
import { buildPlan, CODE_PLAN_COURSES, distribute, moduleCourse, PLAN_WEEKS, splitMinutes } from './ders-planlari'
import { assignmentTarget } from './assignments'
import { unitTarget } from './course-targets'

describe('dağıtım ve süre bölme', () => {
  it('birimleri eşit dağıtır ve toplamı korur', () => {
    expect(distribute(24, 13).reduce((a, b) => a + b, 0)).toBe(24)
    expect(distribute(10, 13).reduce((a, b) => a + b, 0)).toBe(10)
    expect(Math.max(...distribute(24, 13))).toBeLessThanOrEqual(2)
  })
  it('süre blokları toplamı verir', () => {
    for (const t of [20, 40, 80]) {
      const m = splitMinutes(t)
      expect(m.warmup + m.activity + m.assessment + m.closing).toBe(t)
      expect(m.activity).toBeGreaterThan(0)
    }
  })
})

describe('kod içi ders planları', () => {
  for (const course of CODE_PLAN_COURSES()) {
    for (const minutes of [40, 80] as const) {
      it(`${course.slug} ${minutes} dk: 14 hafta, her ünite bir kez, ödev hedefi geçerli`, () => {
        const plan = buildPlan(course, minutes)
        expect(plan.weeks).toHaveLength(PLAN_WEEKS)
        const seen = plan.weeks.flatMap((w) => [...w.lessons.map((l) => l.unit), ...w.takeHome.map((h) => h.unit)])
        expect(seen).toEqual(course.units.map((u) => u.n))
        for (const w of plan.weeks) for (const l of w.lessons) {
          expect(l.warmup.minutes + l.activity.minutes + l.assessment.minutes + (l.closing?.minutes ?? 0)).toBeCloseTo(minutes / w.lessons.length, 5)
          expect(l.activity.href).toMatch(/^\//)
          expect(l.goals.length).toBeGreaterThan(0)
          const a = l.homework.assign
          expect(assignmentTarget(a as { courseSlug: string; unitNo: number })).not.toBeNull()
          if ('courseSlug' in a) expect(unitTarget(a.courseSlug, a.unitNo)).toBeTruthy()
        }
      })
    }
  }
  it('80 dk planı derse daha çok ünite sığdırır', () => {
    const c = CODE_PLAN_COURSES()[0]
    expect(buildPlan(c, 80).inClassUnits).toBeGreaterThan(buildPlan(c, 40).inClassUnits)
  })
})

describe('DB modül planı', () => {
  const m: CatalogModule = {
    id: 1, slug: 'robotik', title: 'Robotik', position: 1, track: 'maker', kind: 'robot', minAge: null, tagline: '', audience: '',
    weeks: [1, 2, 3].map((p) => ({ id: 10 + p, position: p, title: `H${p}`, project: p === 2 ? 'Robot' : null, lessons: [{ id: p, title: `D${p}`, durationMin: 20, kind: 'metin' as const, position: 1 }] })),
  }
  it('haftalar weekId ile atanır; 3 hafta 13 haftaya yayılır, kalanlar tekrar', () => {
    const plan = buildPlan(moduleCourse(m), 40)
    expect(plan.weeks.filter((w) => w.kind === 'ders')).toHaveLength(3)
    expect(plan.weeks.filter((w) => w.kind === 'tekrar')).toHaveLength(PLAN_WEEKS - 3)
    const l = plan.weeks.flatMap((w) => w.lessons)[1]
    expect(l.homework.assign).toEqual({ weekId: 12 })
    expect(l.activity.text).toContain('Hafta projesi: Robot')
  })
})
