import { describe, expect, it } from 'vitest'
import { createBuild } from './engine'
import { FLIGHT_BUILD_KEY, loadForFlight, saveForFlight } from './handoff'
import { FpvSim } from '../sim/fpv-sim'
import { altitude } from '../flight3d'

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } }
const FS = { frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143', battery: 'bat-6s-1300', fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800' }
const LR = { frame: 'frame-7in-315', motor: 'motor-2806-1300', esc: 'esc-45a-305', prop: 'prop-7040', battery: 'bat-6s-2200', fc: 'fc-f7-305', rx: 'rx-elrs-900', vtx: 'vtx-walksnail' }
const X5 = { frame: 'frame-x500', motor: 'motor-2216-920', esc: 'esc-30a-305-4s', prop: 'prop-1045', battery: 'bat-4s-5000', fc: 'fc-h7-305', rx: 'rx-elrs-900', vtx: 'vtx-dji-o3' }

describe('garaj → uçuş aktarımı', () => {
  it('kaydedilen yapı aynı fizik parametreleriyle geri gelir', () => {
    const s = mem(); const b = createBuild(FS, 'Benim')
    saveForFlight(b, s)
    const got = loadForFlight(s)!
    expect(got.build.name).toBe('Benim')
    expect(got.params.massKg).toBeCloseTo(b.metrics!.auwG / 1000, 6)
  })
  it('bozuk, eski ya da hatalı kayıt yok sayılır', () => {
    const s = mem()
    expect(loadForFlight(s)).toBeNull()
    s.setItem(FLIGHT_BUILD_KEY, '{bozuk'); expect(loadForFlight(s)).toBeNull()
    s.setItem(FLIGHT_BUILD_KEY, JSON.stringify({ v: 2, parts: FS })); expect(loadForFlight(s)).toBeNull()
    s.setItem(FLIGHT_BUILD_KEY, JSON.stringify({ v: 1, parts: { ...FS, prop: 'prop-7040' } })); expect(loadForFlight(s)).toBeNull()
  })
  it.each([['5" freestyle', FS], ['7" uzun menzil', LR], ['X500', X5]])('%s simde kalkar, düz durur ve devrilmez', (_n, sel) => {
    const s = mem(); saveForFlight(createBuild(sel), s)
    const sim = new FpvSim(loadForFlight(s)!.params)
    const zero = { roll: 0, pitch: 0, yaw: 0 }
    for (let i = 0; i < 40; i++) sim.advance(1 / 60, { ...zero, throttle: 0.8 })
    expect(altitude(sim.q)).toBeGreaterThan(0.3)
    for (let i = 0; i < 60; i++) sim.advance(1 / 60, { ...zero, throttle: 0.5 })
    expect(sim.crashes).toBe(0)
    expect(Math.abs(sim.q.att[0]) + Math.abs(sim.q.att[1])).toBeLessThan(0.1)
    // yuvarlanma komutuna tepki verir
    for (let i = 0; i < 20; i++) sim.advance(1 / 60, { ...zero, throttle: 0.5, roll: 0.5 })
    expect(Math.abs(sim.q.att[0])).toBeGreaterThan(0.1)
  })
})
