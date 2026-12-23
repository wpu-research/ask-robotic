import { describe, expect, it } from 'vitest'
import { SLOTS, STEPS, bom, isComplete, nextStep, placeStep } from './assembly'
import { ASSEMBLY_STEPS, type AssemblyState } from './contract'

const empty: AssemblyState = { done: [], mistakes: 0 }

describe('rover montajı', () => {
  it('sıra dışı adımı reddeder, hata saymaz', () => {
    const r = placeStep(empty, 'motorlar', 'motor-sol-on')
    expect(r.ok).toBe(false)
    expect(r.why?.tr).toContain('Alt kat')
    expect(r.state).toBe(empty)
  })

  it('yanlış yuva hata sayısını artırır ve nedeni söyler', () => {
    const a = placeStep(empty, 'alt-kat', 'ust-plaka')
    const b = placeStep(a.state, 'alt-kat', 'yok-boyle-yuva')
    expect(a).toMatchObject({ ok: false, why: STEPS['alt-kat'].why })
    expect(b.state).toEqual({ done: [], mistakes: 2 })
    expect(empty.mistakes).toBe(0)
  })

  it('takılı parçayı ikinci kez eklemez', () => {
    const a = placeStep(empty, 'alt-kat', 'alt-plaka')
    const b = placeStep(a.state, 'alt-kat', 'alt-plaka')
    expect(b.ok).toBe(false)
    expect(b.state.done).toEqual(['alt-kat'])
  })

  it('tüm adımlar sırayla tamamlanır', () => {
    let s = empty
    for (const id of ASSEMBLY_STEPS) {
      expect(isComplete(s)).toBe(false)
      expect(nextStep(s)).toBe(id)
      const r = placeStep(s, id, STEPS[id].slots[0]!)
      expect(r.ok).toBe(true)
      s = r.state
    }
    expect(isComplete(s)).toBe(true)
    expect(s).toEqual({ done: [...ASSEMBLY_STEPS], mistakes: 0 })
  })

  it('her yuva tam bir adıma aittir', () => {
    const used = ASSEMBLY_STEPS.flatMap((id) => STEPS[id].slots)
    expect([...used].sort()).toEqual(Object.keys(SLOTS).sort())
  })

  it('BOM toplamları', () => {
    const qty = Object.fromEntries(bom().map((p) => [p.id, p.qty]))
    expect(qty).toMatchObject({ 'tt-motor': 4, 'motor-braket': 4, teker: 4, 'ara-parca': 4, pil: 2, 'ir-cizgi': 2, ldr: 2, uno: 1, l298n: 1 })
    expect(new Set(bom().map((p) => p.id)).size).toBe(bom().length)
  })
})
