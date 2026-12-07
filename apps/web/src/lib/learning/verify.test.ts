import { describe, expect, it } from 'vitest'
import { resolveItemKey, type ItemKey, type KeyResolver } from './answer-key'
import { COURSE_UNITS } from './unit-data'
import type { AttemptEvent } from './types'
import { evaluateEvent } from './verify'

const fakeKey: ItemKey = {
  slug: 'drone', unit: 2, index: 0, answer: 2, optionCount: 4,
  tag: { itemId: 'drone.u02.q1', outcomeIds: ['drone.s1.gercek', 'drone.u02'], distractors: { 1: { id: 'gercek-yanlis', misconception: { tr: 'a', en: 'a' }, why: { tr: 'b', en: 'b' } } } },
  quiz: { tr: { q: 'q', options: ['a', 'b', 'c', 'd'], answer: 2, why: 'w' }, en: { q: 'q', options: ['a', 'b', 'c', 'd'], answer: 2, why: 'w' } },
}
const resolve: KeyResolver = (id) => (id === 'drone.u02.q1' ? fakeKey : undefined)
const ev = (o: Partial<AttemptEvent> = {}): AttemptEvent => ({ id: 'evt-0001-aaaa', itemId: 'drone.u02.q1', outcomeIds: ['drone.u99.sahte'], correct: true, chosen: 1, source: 'bugun', at: '2026-12-08T10:00:00.000Z', ...o })

describe('evaluateEvent', () => {
  it('istemcinin correct beyanını yok sayar: yanlış şık, correct:true → false', () => {
    const r = evaluateEvent(ev({ chosen: 1, correct: true }), resolve)
    expect(r.event.correct).toBe(false)
    expect(r.verified).toBe(true)
    expect(r.project).toBe(true)
  })
  it('doğru şık correct:false beyanında bile true olur', () => {
    expect(evaluateEvent(ev({ chosen: 2, correct: false }), resolve).event.correct).toBe(true)
  })
  it('kazanım ve çeldirici sunucu etiketinden gelir (istemcinin sahte kazanımı atılır)', () => {
    const r = evaluateEvent(ev({ chosen: 1, distractor: 'uydurma' }), resolve)
    expect(r.event.outcomeIds).toEqual(['drone.s1.gercek', 'drone.u02'])
    expect(r.event.distractor).toBe('gercek-yanlis')
    expect(evaluateEvent(ev({ chosen: 3, distractor: 'uydurma' }), resolve).event.distractor).toBeUndefined()
  })
  it('seçim yok ya da aralık dışı: doğrulanmaz, correct false, ustalığa girmez', () => {
    for (const chosen of [undefined, 4, 9]) {
      const r = evaluateEvent(ev({ chosen }), resolve)
      expect(r).toMatchObject({ verified: false, project: false })
      expect(r.event.correct).toBe(false)
    }
  })
  it('bilinmeyen madde + quiz kaynağı: beyan yok sayılır, ustalığa girmez', () => {
    const r = evaluateEvent(ev({ itemId: 'x.u01.q9', source: 'bugun', correct: true }), resolve)
    expect(r).toMatchObject({ verified: false, project: false })
    expect(r.event.correct).toBe(false)
  })
  it('tamamlama kaynakları öz-bildirimdir: ustalığa girer ama doğrulanmış sayılmaz', () => {
    for (const source of ['bitirdim', 'drone-lab']) {
      const r = evaluateEvent(ev({ itemId: 'makine-ogrenmesi.u03.q1', source, chosen: undefined }), resolve)
      expect(r).toMatchObject({ verified: false, project: true })
      expect(r.event.correct).toBe(true)
    }
  })
  it('anahtarlı maddeye tamamlama kaynağıyla sahte doğru gönderilemez', () => {
    const r = evaluateEvent(ev({ source: 'bitirdim', chosen: undefined, correct: true }), resolve)
    expect(r).toMatchObject({ verified: false, project: false })
    expect(r.event.correct).toBe(false)
  })
})

describe('resolveItemKey (gerçek içerik)', () => {
  it('drone ve kurs maddelerinin anahtarı içerikle aynı', () => {
    const k = resolveItemKey('drone.u01.q1')!
    expect(k.answer).toBe(COURSE_UNITS.drone[0].tr.quiz![0].answer)
    expect(k.tag.outcomeIds.length).toBeGreaterThan(0)
    const slug = Object.keys(COURSE_UNITS).find((s) => s !== 'drone' && COURSE_UNITS[s][0].tr.quiz?.length)!
    const u = COURSE_UNITS[slug][0]
    expect(resolveItemKey(`${slug}.u${String(u.n).padStart(2, '0')}.q1`)?.answer).toBe(u.tr.quiz![0].answer)
  })
  it('tr ve en quiz cevap anahtarları tüm maddelerde eşit (check ucu tek anahtar kullanır)', () => {
    for (const [slug, units] of Object.entries(COURSE_UNITS)) for (const u of units) u.tr.quiz?.forEach((q, i) => {
      expect(u.en.quiz?.[i]?.answer, `${slug} u${u.n} q${i + 1}`).toBe(q.answer)
    })
  })
  it('bilinmeyen/biçimsiz kimlik undefined', () => {
    for (const id of ['', 'drone.u01.q99', 'drone.u99.q1', 'makine-ogrenmesi.u01.q1', '../x', 'drone.u1.q1']) expect(resolveItemKey(id)).toBeUndefined()
  })
})
