// Sürü İHA Görev 2 (yarı otonom) basit kip: Tablo 6 puanları, modlar, Tablo 7 çarpanı.
import { describe, expect, it } from 'vitest'
import { G2_ITEMS, G2_MAX, SemiSwarmSim } from './semi'
import { SWARM_RULES } from './swarm'

/** Tam görev: şartname örnek senaryosu. */
function fly(s: SemiSwarmSim, opt: { crashAfterTakeoff?: boolean } = {}) {
  s.takeoff(15)
  if (opt.crashAfterTakeoff) s.crash(2)
  s.setFormation('line', 5); s.setFormation('v', 5)
  s.setMode('move')
  s.drive(3, 0, 4); s.drive(0, 3, 4); s.drive(3, 3, 4); s.yawBy(90); s.setAltitude(22)
  s.setFormation('arrow', 5)
  s.setMode('maneuver')
  s.yawBy(-60); s.setManeuver(-15, 0); s.setManeuver(0, -15); s.setManeuver(0, 0); s.setAltitude(16)
  s.setMode('move')
  s.goto(0, 0) // eve dönüş rotası (formasyon korunur)
  s.land()
}

describe('Sürü İHA Görev 2 (Tablo 6)', () => {
  it('toplam 150; kalem sayıları Tablo 6 ile uyumlu', () => {
    expect(G2_MAX).toBe(150)
    const sum = (p: string) => G2_ITEMS.filter((i) => i.id.startsWith(p)).reduce((a, x) => a + x.max, 0)
    expect(sum('g2:takeoff')).toBe(SWARM_RULES.g2.takeoff); expect(sum('g2:formation')).toBe(SWARM_RULES.g2.formationChange)
    expect(sum('g2:move')).toBe(SWARM_RULES.g2.movement); expect(sum('g2:man')).toBe(SWARM_RULES.g2.maneuver); expect(sum('g2:landing')).toBe(SWARM_RULES.g2.landing)
  })
  it('yerden başlar; kalkıştan önce hareket/irtifa komutu reddedilir', () => {
    const s = new SemiSwarmSim()
    expect(s.onGround).toBe(true); expect(s.drones.every((d) => d.pos[2] === 0)).toBe(true)
    expect(() => s.drive(1, 0, 1)).toThrow(); expect(() => s.setAltitude(15)).toThrow()
  })
  it('tam senaryo: 150 puan, ceza yok', () => {
    const s = new SemiSwarmSim(); fly(s)
    const sc = s.score()
    expect(s.collisions).toBe(0); expect(s.altViolations).toBe(0)
    expect(sc.penalty).toBe(0); expect(sc.total).toBe(150)
  })
  it('modlar: hareket modunda manevra, manevra modunda hareket reddedilir', () => {
    const s = new SemiSwarmSim(); s.takeoff(15)
    expect(() => s.setManeuver(10, 0)).toThrow()
    s.setMode('maneuver'); expect(() => s.drive(1, 0, 1)).toThrow()
    expect(() => s.setMode('x')).toThrow()
  })
  it('yanlış sıradaki formasyon puan vermez; kalkış 10 puan', () => {
    const s = new SemiSwarmSim(); s.takeoff(15)
    expect(s.score().total).toBe(10)
    s.setFormation('v', 5)
    expect(s.score().total).toBe(10)
    s.setFormation('line', 5)
    expect(s.score().total).toBe(20)
  })
  it('2 İHA\'ya düşünce sonraki puanlar yarıya iner, düşme −20 (kısmi puan)', () => {
    const s = new SemiSwarmSim(); fly(s, { crashAfterTakeoff: true })
    const sc = s.score()
    expect(sc.parts.find((p) => p.id === 'g2:takeoff')!.points).toBe(10)
    expect(sc.parts.find((p) => p.id === 'g2:formation1')!.points).toBe(5)
    expect(sc.penalties.find((p) => p.id === 'crash')!.points).toBe(20)
    expect(sc.total).toBe(10 + (150 - 10) / 2 - 20)
  })
  it('Python köprüsü Görev 2 işlevlerini sunar', () => {
    const api = new SemiSwarmSim().api()
    for (const k of ['takeoff', 'land', 'drive', 'yaw', 'set_maneuver', 'set_mode', 'set_altitude']) expect(typeof (api as Record<string, unknown>)[k]).toBe('function')
  })
})
