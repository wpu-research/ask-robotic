import { describe, expect, it } from 'vitest'
import { allModules } from '@ask/db'
import { resolveItemKey } from './answer-key'
import { evaluateEvent } from './verify'
import type { AttemptEvent } from './types'

const all = allModules.flatMap((m) => m.weeks.flatMap((w) => w.lessons.flatMap((l) => l.quiz ?? [])))
const mcq = all.find((q) => q.kind !== 'numeric' && q.options && resolveItemKey(q.id)?.tag.distractors)!
const num = all.find((q) => q.kind === 'numeric' && (q.tolerance ?? 0) > 0) ?? all.find((q) => q.kind === 'numeric')!
const ev = (o: Partial<AttemptEvent>): AttemptEvent => ({ id: 'evt-00000001', itemId: mcq.id, outcomeIds: ['x.sahte'], correct: true, source: 'ders-quiz', at: '2026-12-08T10:00:00.000Z', ...o })

describe('modül maddesi cevap anahtarı', () => {
  it('modül maddeleri çözülür; sayısal soruda numeric alanı vardır', () => {
    const k = resolveItemKey(mcq.id)!
    expect(k.answer).toBe(mcq.answer)
    expect(k.optionCount).toBe(mcq.options!.length)
    expect(k.tag.outcomeIds.length).toBeGreaterThan(0)
    expect(resolveItemKey(num.id)!.numeric?.tolerance).toBe(num.tolerance ?? 0)
  })
  it('çoktan seçmeli: doğru şık true, yanlış şık false + çeldirici; doğrulanır ve ustalığa girer', () => {
    const good = evaluateEvent(ev({ chosen: mcq.answer, correct: false }), resolveItemKey)
    expect(good).toMatchObject({ verified: true, project: true })
    expect(good.event.correct).toBe(true)
    expect(good.event.outcomeIds).not.toContain('x.sahte')
    const wrong = (mcq.answer + 1) % mcq.options!.length
    const bad = evaluateEvent(ev({ chosen: wrong, correct: true }), resolveItemKey)
    expect(bad).toMatchObject({ verified: true, project: true })
    expect(bad.event.correct).toBe(false)
  })
  it('sayısal: tolerans içi doğru, dışı yanlış; value yoksa doğrulanmaz; chosen beyanı yok sayılır', () => {
    const tol = num.tolerance ?? 0
    const base = { itemId: num.id }
    const inside = evaluateEvent(ev({ ...base, value: num.answer + tol, correct: false }), resolveItemKey)
    expect(inside).toMatchObject({ verified: true, project: true })
    expect(inside.event.correct).toBe(true)
    const outside = evaluateEvent(ev({ ...base, value: num.answer + tol + 1, correct: true }), resolveItemKey)
    expect(outside).toMatchObject({ verified: true, project: true })
    expect(outside.event.correct).toBe(false)
    const none = evaluateEvent(ev({ ...base, chosen: 0, correct: true }), resolveItemKey)
    expect(none).toMatchObject({ verified: false, project: false })
    expect(none.event.correct).toBe(false)
  })
  it('bilinmeyen modül maddesi doğrulanmaz', () => {
    expect(resolveItemKey('m99h9d9-q9')).toBeUndefined()
    const r = evaluateEvent(ev({ itemId: 'm99h9d9-q9', chosen: 0 }), resolveItemKey)
    expect(r).toMatchObject({ verified: false, project: false })
    expect(r.event.correct).toBe(false)
  })
  it('tüm modül maddeleri çözülür ve cevabı içerikle aynıdır', () => {
    for (const q of all) {
      const k = resolveItemKey(q.id)
      expect(k, q.id).toBeDefined()
      expect(k!.answer).toBe(q.answer)
    }
  })
})
