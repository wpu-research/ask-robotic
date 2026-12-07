import { describe, expect, it } from 'vitest'
import { createRegistry, type Outcome } from './outcomes'
import { outcomeRegistry } from './outcomes/index'
import { DRONE_LEVEL_RANGES, droneLevelOf, droneUnitOutcomeId } from './outcomes/drone'
import { LEVELS, DRONE_UNIT_TOTAL } from '@/lib/drone/course'
import { createItemTags, droneItemId } from './items'
import { droneTagOrDefault } from './items/index'
import { levelOf, mean, lowerBound, updateMastery, uncertainty } from './mastery'
import { RELEARN_MS, DAY_MS, gradeOf, reviewCard, retrievability, currentR } from './review'
import { applyAll, applyAttempt, rebuild } from './engine'
import { selectToday } from './selector'
import { explainWrong } from './feedback'
import { emptyState, type AttemptEvent, type ReviewCard } from './types'

const o = (id: string, order: number, prereqs: string[] = [], course = 'x'): Outcome => ({ id, course, level: 1, order, title: { tr: id, en: id }, bloom: 'anla', prereqs })
const T0 = '2026-12-07T10:00:00.000Z'
const at = (days: number) => new Date(Date.parse(T0) + days * DAY_MS).toISOString()
const ev = (n: number, correct: boolean, outcome = 'x.a', extra: Partial<AttemptEvent> = {}): AttemptEvent =>
  ({ id: `ev-${n}-${Math.random()}`, itemId: `${outcome}.q${n}`, outcomeIds: [outcome], correct, source: 'test', at: at(0), ...extra })

describe('outcomes', () => {
  it('doğrular: kopya, bilinmeyen önkoşul, döngü', () => {
    expect(() => createRegistry([o('x.a', 1), o('x.a', 2)])).toThrow(/Tekrar/)
    expect(() => createRegistry([o('x.a', 1, ['x.zz'])])).toThrow(/önkoşul/)
    expect(() => createRegistry([o('x.a', 1, ['x.b']), o('x.b', 2, ['x.a'])])).toThrow(/döngü/)
    expect(() => createRegistry([o('X A', 1)])).toThrow(/Geçersiz/)
  })
  it('ders başına sıralı listeler', () => {
    const r = createRegistry([o('x.b', 2), o('x.a', 1), o('y.a', 1, [], 'y')])
    expect(r.byCourse('x').map((k) => k.id)).toEqual(['x.a', 'x.b'])
  })
  it('drone: 24 ünite, seviye aralıkları course.ts LEVELS ile aynı', () => {
    expect(outcomeRegistry.byCourse('drone').filter((o) => /^drone\.u\d\d$/.test(o.id))).toHaveLength(DRONE_UNIT_TOTAL)
    expect(DRONE_LEVEL_RANGES.map((r) => [...r])).toEqual(LEVELS.map((l) => [...l.units]))
    expect(droneLevelOf(10)).toBe(3)
    expect(outcomeRegistry.get(droneUnitOutcomeId(5))?.level).toBe(2)
  })
  it('madde etiketi: bilinmeyen kazanım ve kopya reddedilir; etiketsiz madde ünite kazanımına düşer', () => {
    const known = (id: string) => id === 'x.a'
    expect(() => createItemTags([{ itemId: 'i1', outcomeIds: ['x.q'] }], known)).toThrow(/Bilinmeyen/)
    expect(() => createItemTags([{ itemId: 'i1', outcomeIds: ['x.a'] }, { itemId: 'i1', outcomeIds: ['x.a'] }], known)).toThrow(/Tekrar/)
    expect(droneItemId(5, 0)).toBe('drone.u05.q1')
    expect(droneTagOrDefault('drone.u05.q99', 5).outcomeIds).toEqual(['drone.u05'])
  })
})

describe('mastery', () => {
  it('Beta güncellemesi ve güven ağırlığı', () => {
    const a = updateMastery(undefined, true, undefined, T0)
    expect([a.a, a.b, a.n]).toEqual([2, 1, 1])
    expect(updateMastery(undefined, true, 3, T0).a).toBeGreaterThan(updateMastery(undefined, true, 1, T0).a)
    expect(updateMastery(undefined, false, 3, T0).b).toBeGreaterThan(updateMastery(undefined, false, 1, T0).b)
  })
  it('eşikler: tek doğru yetmez, ardışık güvenli doğrular ustalık', () => {
    let c = updateMastery(undefined, true, 2, T0)
    expect(levelOf(c)).toBe('baslangic')
    c = updateMastery(c, true, 2, T0)
    expect(levelOf(c)).toBe('gelisiyor')
    for (let i = 0; i < 6; i++) c = updateMastery(c, true, 2, T0)
    expect(levelOf(c)).toBe('ustalasti')
    expect(lowerBound(c)).toBeGreaterThanOrEqual(0.6)
    expect(levelOf(undefined)).toBe('baslangic')
  })
  it('belirsizlik kanıtla düşer; karışık sonuç ustalık sayılmaz', () => {
    let c = updateMastery(undefined, true, 2, T0)
    const u1 = uncertainty(c)
    for (let i = 0; i < 8; i++) c = updateMastery(c, i % 2 === 0, 2, T0)
    expect(uncertainty(c)).toBeLessThan(u1)
    expect(levelOf(c)).not.toBe('ustalasti')
    expect(mean(c)).toBeGreaterThan(0.4)
  })
})

describe('review (FSRS-lite)', () => {
  it('derecelendirme', () => {
    expect(gradeOf(false, 3)).toBe('again')
    expect(gradeOf(true, 1)).toBe('hard')
    expect(gradeOf(true, undefined)).toBe('good')
    expect(gradeOf(true, 3)).toBe('easy')
  })
  it('hatırlama: t=S iken %90', () => { expect(retrievability(5, 5)).toBeCloseTo(0.9, 5) })
  it('ilk yanlış: 10 dk sonra; ilk doğru: gün cinsinden', () => {
    const w = reviewCard(undefined, 'i', ['x.a'], 'again', T0)
    expect(Date.parse(w.due) - Date.parse(T0)).toBe(RELEARN_MS)
    expect(w.lapses).toBe(1)
    const g = reviewCard(undefined, 'i', ['x.a'], 'good', T0)
    expect(Date.parse(g.due) - Date.parse(T0)).toBe(2 * DAY_MS)
  })
  it('doğru tekrarlar aralığı büyütür, yanlış küçültür ve zorluğu artırır', () => {
    let c: ReviewCard = reviewCard(undefined, 'i', ['x.a'], 'good', T0)
    let t = 0
    const intervals: number[] = []
    for (let k = 0; k < 4; k++) {
      t += (Date.parse(c.due) - Date.parse(c.last)) / DAY_MS
      const before = c.s
      c = reviewCard(c, 'i', ['x.a'], 'good', at(t))
      expect(c.s).toBeGreaterThan(before)
      intervals.push(c.s)
    }
    expect(intervals[3]).toBeGreaterThan(intervals[0])
    const lapsed = reviewCard(c, 'i', ['x.a'], 'again', at(t + 1))
    expect(lapsed.s).toBeLessThan(c.s)
    expect(lapsed.d).toBeGreaterThan(c.d)
    expect(lapsed.lapses).toBe(1)
  })
  it('eski zamanlı olay kartı geriye götürmez', () => {
    const c = reviewCard(undefined, 'i', ['x.a'], 'good', at(5))
    expect(reviewCard(c, 'i', ['x.a'], 'good', at(1)).last).toBe(at(5))
  })
})

describe('engine', () => {
  it('uygular, girdiyi değiştirmez, çoklu kazanımı işler, sıra bağımsız toplu uygular', () => {
    const s0 = emptyState()
    const s1 = applyAttempt(s0, { ...ev(1, true), outcomeIds: ['x.a', 'x.b'] })
    expect(s0.mastery).toEqual({})
    expect(Object.keys(s1.mastery)).toEqual(['x.a', 'x.b'])
    const evs = [ev(1, true, 'x.a', { at: at(1) }), ev(2, false, 'x.a', { at: at(0) })]
    expect(applyAll(emptyState(), evs)).toEqual(applyAll(emptyState(), [...evs].reverse()))
    expect(rebuild(evs)).toEqual(applyAll(emptyState(), evs))
    expect(applyAttempt(s0, { ...ev(1, true), outcomeIds: [] })).toBe(s0)
  })
})

describe('selector', () => {
  const reg = createRegistry([o('x.a', 1), o('x.b', 2, ['x.a']), o('x.c', 3, ['x.b'])])
  it('boş durumda yalnız ilk kazanım (sıradaki)', () => {
    expect(selectToday(emptyState(), reg, new Date(T0))).toEqual([{ kind: 'next', outcomeId: 'x.a', href: undefined }])
  })
  it('önce vadesi gelen tekrar, sonra zayıf, sonra sıradaki; önkoşul açılınca ilerler', () => {
    let s = emptyState()
    s = applyAttempt(s, ev(1, true, 'x.a', { at: at(0) }))
    s = applyAttempt(s, ev(2, true, 'x.a', { at: at(0) }))
    s = applyAttempt(s, ev(3, false, 'x.b', { at: at(0) }))
    const now = new Date(at(3)) // x.a maddeleri (2 gün) vadesi geldi; x.b maddesi 10 dk sonra vadeliydi
    const tasks = selectToday(s, reg, now)
    expect(tasks.slice(0, 3).every((t) => t.kind === 'review')).toBe(true)
    expect(tasks.some((t) => t.kind === 'weak' && t.outcomeId === 'x.b')).toBe(true)
    const next = tasks.filter((t) => t.kind === 'next')
    expect(next).toHaveLength(0) // x.b başladı, x.c'nin önkoşulu (x.b) hâlâ başlangıç düzeyinde → kilitli
  })
  it('vadesi gelmemiş tekrar listelenmez; sınırlar uygulanır; hatırlama en düşük önce', () => {
    let s = emptyState()
    for (let i = 0; i < 12; i++) s = applyAttempt(s, ev(i, true, 'x.a', { at: at(0) }))
    expect(selectToday(s, reg, new Date(at(0.5))).filter((t) => t.kind === 'review')).toHaveLength(0)
    const r = selectToday(s, reg, new Date(at(30)), { maxReview: 5 }).filter((t) => t.kind === 'review')
    expect(r).toHaveLength(5)
  })
  it('ders filtresi', () => {
    const r2 = createRegistry([o('x.a', 1), o('y.a', 1, [], 'y')])
    expect(selectToday(emptyState(), r2, new Date(T0), { course: 'y' })).toEqual([{ kind: 'next', outcomeId: 'y.a', href: undefined }])
    expect(selectToday(emptyState(), r2, new Date(T0)).map((t) => (t as { outcomeId: string }).outcomeId)).toEqual(['x.a', 'y.a'])
  })
  it('currentR kullanılabilir', () => {
    const c = reviewCard(undefined, 'i', ['x.a'], 'good', T0)
    expect(currentR(c, new Date(at(2)))).toBeCloseTo(0.9, 5)
  })
})

describe('feedback', () => {
  const reg = createRegistry([{ ...o('x.a', 1), href: '/ders/1' }])
  const tag = { itemId: 'i', outcomeIds: ['x.a'], distractors: { 1: { id: 'itki-agirlik', misconception: { tr: 'İtki ağırlığa eşit sanıyor.', en: 'Thinks thrust equals weight.' }, why: { tr: 'Havada asılı kalmada eşittir.', en: 'Equal only in hover.' }, href: '/ders/1#itki' } } }
  it('etiketli çeldirici: özel not ve bölüm bağlantısı', () => {
    const f = explainWrong({ tag, chosen: 1, fallbackWhy: 'genel', lang: 'tr', registry: reg })
    expect(f).toMatchObject({ tagged: true, distractorId: 'itki-agirlik', href: '/ders/1#itki' })
    expect(f.misconception).toBe('İtki ağırlığa eşit sanıyor.')
  })
  it('etiketsiz: maddenin açıklaması + kazanım bağlantısı; EN dili', () => {
    expect(explainWrong({ tag, chosen: 2, fallbackWhy: 'genel', lang: 'tr', registry: reg })).toEqual({ tagged: false, why: 'genel', href: '/ders/1' })
    expect(explainWrong({ tag, chosen: 1, fallbackWhy: 'g', lang: 'en', registry: reg }).why).toBe('Equal only in hover.')
    expect(explainWrong({ chosen: 0, fallbackWhy: 'g', lang: 'tr', registry: reg })).toEqual({ tagged: false, why: 'g', href: undefined })
  })
})
