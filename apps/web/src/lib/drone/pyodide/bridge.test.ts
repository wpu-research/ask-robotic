// Köprünün saf TS kısmı: seviye kapıları, zaman koruması, görev çözümleri ve değerlendirici.
import { describe, expect, it } from 'vitest'
import { CTRL_DT, DroneError, DroneSim, MACX_DRONE_PY, type Sample } from './bridge'
import { DRONE_TASKS, holdReport, taskById, type RunResult } from './tasks'

const run = (sim: DroneSim, error?: string): RunResult => { sim.finish(); return { trajectory: sim.trajectory, calls: sim.calls, crashed: sim.crashed, error } }
const mk = (id: string) => { const t = taskById(id)!; return { t, sim: new DroneSim({ maxLevel: t.level, ...t.scenario }) } }

describe('DroneSim köprüsü', () => {
  it('takeoff 1 m, 5 s bekle, in: görev 1 geçer', () => {
    const { t, sim } = mk('hover')
    expect(sim.takeoff(1)).toBe(true)
    sim.wait(5)
    expect(sim.position()[2]).toBeGreaterThan(0.9)
    expect(sim.land()).toBe(true)
    const e = t.evaluate(run(sim))
    expect(e.passed, e.feedback.tr).toBe(true)
    expect(e.score, e.feedback.tr).toBeGreaterThanOrEqual(80)
  })
  it('kare: goto ile dört köşe, görev 2 geçer', () => {
    const { t, sim } = mk('square')
    sim.takeoff(1)
    for (const [x, y] of [[2, 0], [2, 2], [0, 2], [0, 0]]) sim.goto(x, y, 1)
    sim.land()
    const e = t.evaluate(run(sim))
    expect(e.passed, e.feedback.tr).toBe(true)
  })
  it('turn_to: gövde yaw olarak döner, konum korunur, yerdeyken hedef kalkışta uygulanır', () => {
    const { sim } = mk('hover')
    expect(sim.turnTo(90)).toBe(true) // yerde: yalnız hedef
    sim.takeoff(1)
    const [x0, y0] = sim.position()
    expect(sim.turnTo(90)).toBe(true)
    const last = sim.trajectory[sim.trajectory.length - 1]
    expect(Math.abs(last.yaw - 90)).toBeLessThan(5)
    const [x1, y1] = sim.position()
    expect(Math.hypot(x1 - x0, y1 - y0)).toBeLessThan(0.5)
    expect(sim.turnTo(-90)).toBe(true) // en kısa yoldan (180° sapma, 8 s içinde)
    expect(Math.abs(sim.trajectory[sim.trajectory.length - 1].yaw + 90)).toBeLessThan(5)
    expect(sim.calls.turn_to).toBe(3)
  })
  it('kare (blok programının yaw dönüşleriyle): görev 2 yine geçer', () => {
    const { t, sim } = mk('square')
    sim.takeoff(1)
    let yon = 90; sim.turnTo(yon)
    for (let i = 0; i < 4; i++) {
      const [x, y, z] = sim.position(), r = (yon * Math.PI) / 180
      sim.goto(x + 2 * Math.sin(r), y + 2 * Math.cos(r), z)
      yon -= 90; sim.turnTo(yon)
    }
    sim.land()
    const e = t.evaluate(run(sim))
    expect(e.passed, e.feedback.tr).toBe(true)
  })
  it('kare: hiç hareket etmeyen program kalır ve eksik köşeyi söyler', () => {
    const { t, sim } = mk('square')
    sim.takeoff(1); sim.land()
    const e = t.evaluate(run(sim))
    expect(e.passed).toBe(false)
    expect(e.feedback.tr).toContain('köşe')
  })
  it('PID: kendi döngüsüyle irtifa tutar (set_motors + baro), görev 3 geçer', () => {
    const { t, sim } = mk('pid-alt')
    const [dt, , , hover] = sim.info()
    let I = 0, prev = sim.baro(), dF = 0
    const KP = 0.2, KI = 0.1, KD = 0.15
    while (sim.now() < 12) {
      const h = sim.baro(), err = 1.5 - h
      I += err * dt
      dF += 0.1 * (-(h - prev) / dt - dF); const d = dF; prev = h
      const u = Math.max(0, Math.min(1, hover + KP * err + KI * I + KD * d))
      sim.setMotors([u, u, u, u]); sim.step()
    }
    const e = t.evaluate(run(sim))
    expect(e.checks.find((c) => c.id === 'rule')!.ok).toBe(true)
    expect(e.passed, e.feedback.tr).toBe(true)
  })
  it('PID görevinde goto/takeoff kapalı (seviye) ve yüksek seviye kullanımı kuralı bozar', () => {
    const { sim } = mk('pid-alt')
    expect(() => sim.takeoff(1)).toThrow(DroneError)
    const s2 = new DroneSim({ maxLevel: 3 })
    s2.takeoff(1)
    const e = taskById('pid-alt')!.evaluate(run(s2))
    expect(e.passed).toBe(false)
  })
  it('seviye 1 görevinde set_motors kapalı', () => {
    const sim = new DroneSim({ maxLevel: 1 })
    expect(() => sim.setMotors([0.5, 0.5, 0.5, 0.5])).toThrow(/seviye 3/)
    expect(() => sim.imu()).toThrow(DroneError)
  })
  it('sonsuz döngü: benzetim süresi sınırı ve gerçek zaman sınırı hata verir', () => {
    const sim = new DroneSim({ maxSimTime: 3 })
    sim.setMotors([0, 0, 0, 0])
    expect(() => { for (;;) sim.step() }).toThrow(/sınırı/)
    let n = 0
    const s2 = new DroneSim({ expired: () => ++n > 5 })
    expect(() => { for (;;) s2.baro() }).toThrow(/timed out/)
  })
  it('motorlar kapalıyken düşen drone sert çarpar; imu yerde -g okur; iz kaydedilir', () => {
    const sim = new DroneSim({ start: [0, 0, 3] })
    sim.setMotors([0, 0, 0, 0])
    sim.advance(2)
    expect(sim.crashed).toBe(true)
    const [, , , , , az] = sim.imu()
    expect(az).toBeLessThan(-9)
    expect(sim.trajectory.length).toBeGreaterThan(10)
    expect(sim.step()).toBeCloseTo(sim.now(), 9)
    expect(CTRL_DT).toBe(0.01)
  })
  it('set_velocity ve set_attitude çalışır', () => {
    const sim = new DroneSim()
    sim.takeoff(1)
    sim.setVelocity(1, 0, 0)
    sim.advance(2)
    expect(sim.pos()[0]).toBeGreaterThan(1)
    const s2 = new DroneSim({ start: [0, 0, 2] })
    s2.setAttitude(0, 0, 0, 0.5)
    s2.advance(1)
    expect(Math.abs(s2.pos()[2] - 2)).toBeLessThan(0.6)
  })
  it('değerlendirici: hold raporu ve boş iz', () => {
    const s: Sample[] = [0, 1, 2, 3, 4, 5, 6].map((t) => ({ t, x: 0, y: 0, z: 1.02, roll: 0, pitch: 0, yaw: 0, m: [0, 0, 0, 0] }))
    expect(holdReport(s, 1, 0.1, 5).heldFull).toBe(true)
    expect(holdReport([], 1, 0.1, 5).reachedAt).toBeNull()
    for (const t of DRONE_TASKS) {
      const e = t.evaluate({ trajectory: [], calls: {}, crashed: false, error: 'x' })
      expect(e.passed).toBe(false)
      expect(e.feedback.en.length).toBeGreaterThan(10)
    }
  })
  it('Python modülü her API işlevini içerir', () => {
    const names = Object.keys(new DroneSim().api())
    for (const n of names) if (n !== 'info') expect(MACX_DRONE_PY, n).toContain(`_n.${n}(`)
    for (const n of ['takeoff', 'goto', 'land', 'position', 'wait', 'turn_to', 'set_attitude', 'set_velocity', 'set_motors', 'imu', 'baro']) expect(MACX_DRONE_PY).toContain(`def ${n}(`)
  })
})
