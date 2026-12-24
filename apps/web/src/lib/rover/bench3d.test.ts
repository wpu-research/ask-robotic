import { describe, expect, it } from 'vitest'
import { SLOTS, STEPS, placeStep, type SlotId } from './assembly'
import { ASSEMBLY_STEPS, type AssemblyState } from './contract'
import { DIM, PART_KINDS, SEATS, SLOT_IDS, bodyLift, nearestSlot, openSlots, slotsOf, supportOf } from './bench3d'

describe('3B montaj tezgâhı verisi', () => {
  it('her yuvanın 3B yeri var ve adımıyla tutarlı', () => {
    expect(SLOT_IDS.sort()).toEqual((Object.keys(SLOTS) as SlotId[]).sort())
    for (const step of ASSEMBLY_STEPS) for (const slot of slotsOf(step)) expect(SEATS[slot].step).toBe(step)
    expect(new Set(SLOT_IDS.map((s) => SEATS[s].kind))).toEqual(new Set(PART_KINDS))
  })

  it('parçalar matın içinde ve birbirinin üstünde değil; kurulum alanına taşmıyor', () => {
    const pts = SLOT_IDS.map((s) => SEATS[s].mat)
    for (const [x, z] of pts) {
      expect(Math.abs(x)).toBeLessThan(DIM.mat.w / 2 - 20)
      expect(Math.abs(z)).toBeLessThan(DIM.mat.d / 2 - 20)
    }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      expect(Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])).toBeGreaterThan(15)
    }
  })

  it('taşıyıcı takılmadan yuva açılmaz; dolu ve bitmiş yuvalar listeden düşer', () => {
    expect(openSlots([], [])).toEqual(['alt-plaka'])
    const afterDeck = openSlots(['alt-kat'], [])
    expect(afterDeck).toContain('motor-sol-on')
    expect(afterDeck).not.toContain('arduino-yuva')
    expect(afterDeck).not.toContain('ust-plaka')
    expect(openSlots(['alt-kat'], ['motor-sol-on'])).not.toContain('motor-sol-on')
    expect(openSlots(['alt-kat', 'motorlar', 'tekerler', 'pil', 'ara-parca'], [])).toContain('ust-plaka')
    expect(supportOf('cizgi-sol')).toBe('alt-kat')
    expect(supportOf('ldr-sag')).toBe('ust-kat')
  })

  it('sırayla doğru yuvaya bırakınca montaj biter; her adımda sıradaki yuva açıktır', () => {
    let state: AssemblyState = { done: [], mistakes: 0 }
    for (const step of ASSEMBLY_STEPS) {
      for (const slot of slotsOf(step)) expect(openSlots(state.done, [])).toContain(slot)
      const r = placeStep(state, step, STEPS[step].slots[0])
      expect(r.ok).toBe(true)
      state = r.state
    }
    expect(state.done).toHaveLength(ASSEMBLY_STEPS.length)
    expect(openSlots(state.done, [])).toEqual([])
  })

  it('en yakın yuva eşik içindeyse seçilir; gövde tekerlerden sonra yükselir', () => {
    const pts = [{ slot: 'alt-plaka' as SlotId, x: 100, y: 100 }, { slot: 'ust-plaka' as SlotId, x: 300, y: 100 }]
    expect(nearestSlot(pts, 110, 105)).toBe('alt-plaka')
    expect(nearestSlot(pts, 290, 95)).toBe('ust-plaka')
    expect(nearestSlot(pts, 200, 400)).toBeNull()
    expect(bodyLift(['alt-kat', 'motorlar', 'tekerler'])).toBeGreaterThan(bodyLift(['alt-kat', 'motorlar']))
  })
})
