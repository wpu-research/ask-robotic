import { describe, expect, it } from 'vitest'
import type { CatalogModule } from './catalog'
import { buildPlan, CODE_PLAN_COURSES, CORE_KADEMELER, CORE_MAX_LESSON_MIN, distribute, moduleCourse, PLAN_WEEKS, resolveCore, splitMinutes } from './ders-planlari'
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

describe('dönem çekirdeği', () => {
  // Katalog yerine paketin kendi içeriğinden (sıra ve süre aynı).
  const fromContent = async (): Promise<CatalogModule[]> => {
    const { allModules } = await import('@ask/db')
    let id = 1
    return allModules.map((m, i) => ({
      id: i + 1, slug: m.slug, title: m.title, position: m.position, track: m.track, kind: 'kod', minAge: m.minAge ?? null, tagline: '', audience: '',
      weeks: m.weeks.map((w, wi) => ({ id: id++, position: wi + 1, title: w.title, project: null, lessons: w.lessons.map((l, li) => ({ id: id++, title: l.title, durationMin: l.durationMin, kind: 'metin', position: li + 1 })) })),
    })) as unknown as CatalogModule[]
  }
  for (const k of CORE_KADEMELER) {
    it(`${k.key}: ≤13 öğe, her ders ≤${CORE_MAX_LESSON_MIN} dk, ev çalışması yok, ödev hedefi var`, async () => {
      const r = resolveCore(k, await fromContent())
      expect(r.missing).toEqual([])
      expect(r.course.units.length).toBeGreaterThan(0)
      expect(r.course.units.length).toBeLessThanOrEqual(PLAN_WEEKS - 1)
      expect(k.rationale.length).toBeGreaterThan(40)
      const cat = await fromContent()
      for (const seg of k.segments) for (const [w, l] of seg.picks) {
        const lesson = cat.find((m) => m.slug === seg.course)!.weeks[w - 1].lessons[l - 1]
        expect(lesson.durationMin, `${seg.course} ${w}.${l}`).toBeLessThanOrEqual(CORE_MAX_LESSON_MIN)
      }
      const plan = buildPlan(r.course, 40)
      expect(plan.weeks).toHaveLength(PLAN_WEEKS)
      expect(plan.weeks.every((w) => w.takeHome.length === 0 && w.lessons.length <= 1)).toBe(true)
      expect(plan.inClassUnits).toBe(r.course.units.length)
      expect(r.enrichment.length).toBe(k.segments.length)
    })
  }
})
