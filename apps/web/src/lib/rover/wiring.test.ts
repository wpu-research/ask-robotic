import { describe, expect, it } from 'vitest'
import { removeWire } from '@/lib/lab/ops'
import { evaluateMission } from '../mikro/robot-missions'
import { roverMission } from './missions'
import { analyzeRoverWiring, referenceRoverCircuit, roverProfile, starterRoverCircuit } from './wiring'
import type { Circuit } from '@/lib/lab/contract'

const without = (c: Circuit, a: string, b: string): Circuit => {
  const w = c.wires.find((x) => [`${x.a.part}.${x.a.pin}`, `${x.b.part}.${x.b.pin}`].sort().join('|') === [a, b].sort().join('|'))
  if (!w) throw new Error(`kablo yok: ${a}-${b}`)
  return removeWire(c, w.id)
}
const swapMotor = (c: Circuit, m: string): Circuit => ({
  ...c, wires: c.wires.map((w) => {
    const f = (r: { part: string; pin: string }) => (r.part === m ? { ...r, pin: r.pin === 'M1' ? 'M2' : 'M1' } : r)
    return { ...w, a: f(w.a), b: f(w.b) }
  }),
})

describe('rover kablolaması', () => {
  it('kablosuz devrede hiçbir şey çalışmaz', () => {
    const w = analyzeRoverWiring(starterRoverCircuit())
    expect(w.driveOk).toBe(false)
    expect(w.sensors).toEqual([])
    expect(w.checks.some((c) => c.ok && c.id === 'guc')).toBe(false)
  })

  it('önerilen kablolama: bütün denetimler geçer, pin haritası doğru', () => {
    const w = analyzeRoverWiring(referenceRoverCircuit())
    expect(w.checks.filter((c) => !c.ok)).toEqual([])
    expect(w.driveOk).toBe(true)
    expect(w.pins).toMatchObject({ ENA: 'D5', IN1: 'D7', TRIG: 'D12', SERVO: 'D9', LDR_L: 'A2', SDA: 'A4', LED: 'D13' })
    expect(new Set(w.sensors)).toEqual(new Set(['distance', 'servo', 'line', 'force', 'ldr', 'gyro', 'color', 'buzzer']))
  })

  it('iki sol motor ters bağlanınca sol taraf ters döner; tek biri terse uyarı', () => {
    const both = analyzeRoverWiring(swapMotor(swapMotor(referenceRoverCircuit(), 'motorSolOn'), 'motorSolArka'))
    expect(both.invertL).toBe(true)
    expect(both.driveOk).toBe(true)
    const one = analyzeRoverWiring(swapMotor(referenceRoverCircuit(), 'motorSolOn'))
    expect(one.checks.find((c) => c.id === 'motor-sol')?.ok).toBe(false)
    expect(roverProfile(one).deadL).toBe(true)
  })

  it('TRIG çıkarılınca mesafe sensörü yok; ortak toprak yoksa sürüş yok', () => {
    const w = analyzeRoverWiring(without(referenceRoverCircuit(), 'mesafe.TRIG', 'uno.D12'))
    expect(w.sensors).not.toContain('distance')
    const g = analyzeRoverWiring(without(referenceRoverCircuit(), 'surucu.GND', 'uno.GND'))
    expect(g.driveOk).toBe(false)
  })

  it('kablolama hatası simülasyona yansır: ters motorla park görevi başarısız, doğru kablolamayla başarılı', () => {
    const m = roverMission({ kind: 'park', seed: 4242, level: 'orta' })
    expect(evaluateMission(m, m.solution(), roverProfile(analyzeRoverWiring(referenceRoverCircuit()))).done).toBe(true)
    const bad = roverProfile(analyzeRoverWiring(swapMotor(swapMotor(referenceRoverCircuit(), 'motorSagOn'), 'motorSagArka')))
    expect(evaluateMission(m, m.solution(), bad).done).toBe(false)
  })
})
