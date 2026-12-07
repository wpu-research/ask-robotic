// FPV simülatörü: giriş eşleme, kapı geçiş algılama, mod kontrolcüleri (Angle/Acro), çarpışma/sıfırlama, kuaterniyon tekilliği.
import { describe, expect, it } from 'vitest'
import { eulerFromQuat, quadInit, quadStep, quatFromEuler, type V3 } from '../flight3d'
import { DEG, G } from '../physics'
import { FlightController, climbFromStick, NEUTRAL_STICKS, type Sticks } from './controller'
import { buildCourse, courseInit, courseStep, gateCross, type Gate } from './course'
import { FpvSim } from './fpv-sim'
import { KeyboardSticks, KEYS, deadzone, padToSticks } from './input'
import { FPV_5IN, hoverRel, throttleToRel } from './params'

const gate: Gate = { pos: [10, 0, -2], yaw: 0, half: 1, frame: 0.12 } // kuzeye bakan kapı, merkez 2 m irtifada
const S = (o: Partial<Sticks>): Sticks => ({ ...NEUTRAL_STICKS, ...o })

describe('parametreler', () => {
  it('5" FPV: ~0,65 kg, TWR ≈ 8-9, gaz ortası askıda', () => {
    expect(FPV_5IN.massKg).toBeCloseTo(0.65); expect(FPV_5IN.armM).toBeCloseTo(0.11); expect(FPV_5IN.maxThrustN).toBeCloseTo(14)
    expect(4 * 14 / (0.65 * G)).toBeGreaterThan(8)
    expect(4 * FPV_5IN.maxThrustN * throttleToRel(0.5)).toBeCloseTo(FPV_5IN.massKg * G, 9)
    expect(throttleToRel(0)).toBe(0); expect(throttleToRel(1)).toBe(1); expect(hoverRel()).toBeLessThan(0.15)
  })
})

describe('giriş eşleme', () => {
  it('deadzone: ölü bölge içi 0, uçta ±1', () => {
    expect(deadzone(0.05)).toBe(0); expect(deadzone(1)).toBeCloseTo(1); expect(deadzone(-1)).toBeCloseTo(-1)
  })
  it('klavye: oklar yunuslama/yuvarlanma, A/D sapma, W/S gaz (tutulur), X keser', () => {
    const k = new KeyboardSticks()
    k.press(KEYS.throttleUp)
    for (let i = 0; i < 60; i++) k.read(1 / 60)
    k.release(KEYS.throttleUp)
    const t = k.read(1 / 60).throttle
    expect(t).toBeGreaterThan(0.6); expect(k.read(1 / 60).throttle).toBeCloseTo(t) // bırakınca kalır
    k.press(KEYS.pitchFwd); k.press(KEYS.rollRight); k.press(KEYS.yawLeft)
    let s = k.read(0.1)
    for (let i = 0; i < 20; i++) s = k.read(0.1)
    expect(s.pitch).toBe(1); expect(s.roll).toBe(1); expect(s.yaw).toBe(-1)
    k.clear()
    for (let i = 0; i < 20; i++) s = k.read(0.1)
    expect(s.pitch).toBe(0); expect(s.roll).toBe(0)
    k.press(KEYS.cut)
    expect(k.read(0.01).throttle).toBe(0)
  })
  it('klavye eksenleri anında tam çubuk vermez', () => {
    const k = new KeyboardSticks(); k.press(KEYS.rollRight)
    expect(k.read(1 / 60).roll).toBeLessThan(0.2)
  })
  it('gamepad standard eşleme: yukarı iten sağ çubuk = ileri; sol çubuk Y gaz', () => {
    const pad = { axes: [0.5, -1, 0, -1], buttons: [] }
    const s = padToSticks(pad)
    expect(s.pitch).toBeCloseTo(1); expect(s.throttle).toBe(1); expect(s.yaw).toBeGreaterThan(0.4); expect(s.roll).toBe(0)
    expect(padToSticks({ axes: [0, 0, 0, 0], buttons: [] }).throttle).toBeCloseTo(0.5)
  })
  it('gamepad rc (AETR) eşleme: eksen 2 gaz (−1..1 → 0..1), eksen 3 sapma', () => {
    const s = padToSticks({ axes: [1, 0, -1, -1], buttons: [] }, 'rc')
    expect(s.roll).toBeCloseTo(1); expect(s.throttle).toBe(0); expect(s.yaw).toBeCloseTo(-1)
  })
})

describe('kapı algılama', () => {
  it('açıklıktan doğru yönde geçiş: pass; ters yön: none', () => {
    expect(gateCross(gate, [8, 0.1, -2.1], [12, 0.1, -2.1])).toBe('pass')
    expect(gateCross(gate, [12, 0, -2], [8, 0, -2])).toBe('none')
  })
  it('çerçeveye çarpma: hit; yandan dolaşma: none', () => {
    expect(gateCross(gate, [8, 1.05, -2], [12, 1.05, -2])).toBe('hit')
    expect(gateCross(gate, [8, 0, -3.05], [12, 0, -3.05])).toBe('hit')
    expect(gateCross(gate, [8, 3, -2], [12, 3, -2])).toBe('none')
  })
  it('kapıya varmadan aynı tarafta kalan parça: none', () => {
    expect(gateCross(gate, [2, 0, -2], [5, 0, -2])).toBe('none')
  })
  it('parkur: ≥ 8 kapı, sıra zorunlu; sıra dışı kapıdan geçiş sayılmaz, hepsi bitince finish', () => {
    const gates = buildCourse()
    expect(gates.length).toBeGreaterThanOrEqual(8)
    const st = courseInit()
    const through = (g: Gate): [V3, V3] => [
      [g.pos[0] - Math.cos(g.yaw), g.pos[1] - Math.sin(g.yaw), g.pos[2]], [g.pos[0] + Math.cos(g.yaw), g.pos[1] + Math.sin(g.yaw), g.pos[2]]]
    expect(courseStep(gates, st, ...through(gates[3]))).toBe('none'); expect(st.passed).toBe(0)
    gates.forEach((g, i) => { const ev = courseStep(gates, st, ...through(g)); expect(ev).toBe(i === gates.length - 1 ? 'finish' : 'pass') })
    expect(st.finished).toBe(true); expect(st.passed).toBe(gates.length)
  })
  it('kapılar birbirinin çerçevesine girmez (en az 8 m aralık)', () => {
    const g = buildCourse()
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) expect(Math.hypot(g[i].pos[0] - g[j].pos[0], g[i].pos[1] - g[j].pos[1])).toBeGreaterThan(8)
  })
})

function fly(mode: 'angle' | 'acro', st: (t: number) => Sticks, T: number, init: Parameters<typeof quadInit>[1] = {}) {
  const c = new FlightController(); c.setMode(mode)
  const s = quadInit(FPV_5IN, { quat: true, ...init })
  const dt = 0.002
  let maxRoll = 0
  for (let k = 0; k * dt < T; k++) {
    quadStep(s, FPV_5IN, c.update(st(k * dt), s, dt), dt)
    maxRoll = Math.max(maxRoll, Math.abs(s.rate[0]))
  }
  return { s, c, maxRoll }
}

describe('kaskad kontrolcü', () => {
  it('Angle: çubuk ortada askıda kalır, eğim ~0', () => {
    const { s } = fly('angle', () => S({ throttle: 0.5 }), 3, { pos: [0, 0, -3], hoverThrust: true })
    expect(Math.abs(s.att[0])).toBeLessThan(0.02); expect(Math.abs(s.att[1])).toBeLessThan(0.02)
    expect(Math.hypot(...s.vel)).toBeLessThan(0.1)
  })
  it('Angle irtifa tutma: gaz ortada ve ileri eğikken irtifa korunur; gaz tamda ~3 m/s tırmanır', () => {
    const h = fly('angle', () => S({ throttle: 0.5, pitch: 0.6 }), 4, { pos: [0, 0, -20], hoverThrust: true })
    expect(Math.abs(h.s.pos[2] + 20)).toBeLessThan(0.5)
    const c = fly('angle', () => S({ throttle: 1 }), 4, { pos: [0, 0, -20], hoverThrust: true })
    expect(-c.s.vel[2]).toBeGreaterThan(2.6); expect(-c.s.vel[2]).toBeLessThan(3.4)
    expect(climbFromStick(0.53)).toBe(0); expect(climbFromStick(0)).toBe(-2)
  })
  it('Angle: sağ yuvarlanma çubuğu ≈ 40° sağa yatar (φ>0), ileri çubuk burun aşağı (θ<0)', () => {
    const r = fly('angle', () => S({ throttle: 0.5, roll: 1 }), 1.2, { pos: [0, 0, -30], hoverThrust: true })
    expect(r.s.att[0] / DEG).toBeGreaterThan(36); expect(r.s.att[0] / DEG).toBeLessThan(44)
    const p = fly('angle', () => S({ throttle: 0.5, pitch: 1 }), 1.2, { pos: [0, 0, -30], hoverThrust: true })
    expect(p.s.att[1] / DEG).toBeLessThan(-36); expect(p.s.vel[0]).toBeGreaterThan(0) // kuzeye (ileri) gider
  })
  it('Acro: tam sağ yuvarlanma ≈ 650°/s hız hedefini izler, bırakınca açı korunur (düzelmez)', () => {
    const sp = (1 - 0.45) * 0 + 1 // expo(1) = 1
    const r = fly('acro', () => S({ throttle: 0.5, roll: sp }), 0.4, { pos: [0, 0, -50], hoverThrust: true })
    expect(r.s.rate[0] / DEG).toBeGreaterThan(560); expect(r.s.rate[0] / DEG).toBeLessThan(720)
    const hold = fly('acro', (t) => S({ throttle: 0.5, roll: t < 0.1 ? 0.5 : 0 }), 1.5, { pos: [0, 0, -50], hoverThrust: true })
    expect(Math.abs(hold.s.att[0])).toBeGreaterThan(0.1) // açı kaldı
    expect(Math.abs(hold.s.rate[0])).toBeLessThan(0.05)
  })
  it('Acro: yunuslamada 90° tekilliğinden geçen takla sayısal olarak sağlam (NaN yok, birim kuaterniyon)', () => {
    const r = fly('acro', (t) => S({ throttle: 0.5, pitch: t < 1.5 ? 1 : 0 }), 2, { pos: [0, 0, -80], hoverThrust: true })
    expect(Number.isFinite(r.s.att[0] + r.s.att[1] + r.s.att[2])).toBe(true)
    expect(r.s.q).toBeDefined()
    expect(Math.hypot(...r.s.q!)).toBeCloseTo(1, 9)
    expect(r.maxRoll).toBeLessThan(30)
    // 1,5 s · 650°/s · expo(1) ≈ 975° dönmüş olmalı: Euler'e inmeden yönelim sürdürülmüş (burun yukarı/aşağı döndü)
  })
  it('kuaterniyon ↔ Euler gidiş-dönüş', () => {
    const a: V3 = [0.4, -0.7, 2.1]
    const b = eulerFromQuat(quatFromEuler(a))
    a.forEach((v, i) => expect(b[i]).toBeCloseTo(v, 9))
  })
  it('gaz kapalıyken motorlar durur', () => {
    const c = new FlightController()
    expect(c.update(S({ throttle: 0 }), quadInit(FPV_5IN, { quat: true, pos: [0, 0, -2] }), 0.002)).toEqual([0, 0, 0, 0])
  })
})

describe('FpvSim: oturum', () => {
  const run = (sim: FpvSim, sec: number, st: (t: number) => Sticks) => { for (let i = 0; i < sec * 100; i++) sim.advance(0.01, st(i * 0.01)) }
  it('Angle\'da gazı yükseltince kalkar ve süre işler', () => {
    const sim = new FpvSim()
    run(sim, 1.5, () => S({ throttle: 0.8 }))
    expect(sim.altitude()).toBeGreaterThan(1); expect(sim.running).toBe(true); expect(sim.time).toBeGreaterThan(0.5)
  })
  it('sert düşüş: çarpma sayılır, drone başlangıca ve süre sıfıra döner', () => {
    const sim = new FpvSim()
    sim.setMode('acro')                            // Angle'daki irtifa tutma inişi yumuşatır; çakılma Acro'da
    run(sim, 0.5, () => S({ throttle: 1 }))      // yüksel
    run(sim, 10, () => S({ throttle: 0.05 }))     // motor neredeyse kapalı: yere çakılır
    expect(sim.crashes).toBeGreaterThanOrEqual(1)
    expect(sim.lastCrash).toBe('crash-ground')
    expect(sim.altitude()).toBeCloseTo(0, 1); expect(sim.q.pos[0]).toBeCloseTo(0, 1); expect(sim.time).toBeLessThan(2)
  })
  it('Angle: gaz kısılınca en çok 2 m/s ile iner, çarpma sayılmaz', () => {
    const sim = new FpvSim()
    run(sim, 2, () => S({ throttle: 1 }))
    run(sim, 6, () => S({ throttle: 0.1 }))
    expect(sim.crashes).toBe(0)
  })
  it('kapı çerçevesine çarpınca sıfırlanır', () => {
    const sim = new FpvSim()
    const g = sim.gates[0], n = [Math.cos(g.yaw), Math.sin(g.yaw)] // kapı normali; sağ = (−sin, cos)
    sim.q.pos = [g.pos[0] - n[0] * 0.5 - n[1] * 1.06, g.pos[1] - n[1] * 0.5 + n[0] * 1.06, g.pos[2]]
    sim.q.vel = [n[0] * 8, n[1] * 8, 0]; sim.q.onGround = false
    const ev = sim.advance(0.3, S({ throttle: 0.5 }))
    expect(ev).toContain('crash-gate'); expect(sim.q.pos[0]).toBeCloseTo(0, 0)
  })
  it('açıklıktan geçince kapı sayısı artar', () => {
    const sim = new FpvSim(), g = sim.gates[0]
    sim.q.pos = [g.pos[0] - Math.cos(g.yaw) * 0.5, g.pos[1] - Math.sin(g.yaw) * 0.5, g.pos[2]]
    sim.q.vel = [Math.cos(g.yaw) * 6, Math.sin(g.yaw) * 6, 0]; sim.q.onGround = false
    const ev = sim.advance(0.3, S({ throttle: 0.5 }))
    expect(ev).toContain('pass'); expect(sim.course.passed).toBe(1)
  })
  it('sabit 500 Hz: farklı kare süreleri aynı fizik sonucunu verir (deterministik)', () => {
    const a = new FpvSim(), b = new FpvSim()
    for (let i = 0; i < 100; i++) a.advance(0.01, S({ throttle: 0.6, roll: 0.3 }))
    for (let i = 0; i < 50; i++) b.advance(0.02, S({ throttle: 0.6, roll: 0.3 }))
    expect(a.q.pos[2]).toBeCloseTo(b.q.pos[2], 6); expect(a.q.t).toBeCloseTo(b.q.t, 9)
  })
})
