// Python görevleri: Avcı (DroneSim + macx_hunter) ve Sürü (SwarmSim) değerlendiricileri; tek test düzeneği "öğrenci çözümü" yerine TS pilotu.
import { describe, expect, it } from 'vitest'
import { DroneSim } from '../pyodide/bridge'
import { AVCI_DEFAULTS } from './avci'
import { HUNTER_SEED, HUNTER_START_ENU, MACX_HUNTER_PY, evaluateHunter, hunterExtra } from './hunter'
import { TK_PY_TASKS, pyTaskById } from './py-tasks'
import { QR_GRAPH, SwarmSim } from './swarm'
import { SemiSwarmSim } from './semi'
import { targetState } from './avci'

const hunter = pyTaskById('hunter')!, swarm = pyTaskById('swarm')!

describe('Avcı Python görevi', () => {
  it('görev tanımı: ölçekler ve senaryo', () => {
    expect(TK_PY_TASKS.map((t) => t.id)).toEqual(['hunter', 'swarm', 'swarm2'])
    expect(hunter.max).toBe(1250); expect(hunter.passScore).toBe(450); expect(hunter.scenario.hunter?.seed).toBe(HUNTER_SEED)
    for (const t of TK_PY_TASKS) { expect(t.starter.tr.length).toBeGreaterThan(50); expect(t.brief.en.length).toBeGreaterThan(50) }
    for (const fn of ['target_gnss', 'detect']) expect(MACX_HUNTER_PY).toContain(`def ${fn}(`)
  })
  it('hunterExtra: target_gnss ve detect sayı dizisi döner; mevcut API bozulmaz', () => {
    const sim = new DroneSim({ maxLevel: 3, start: HUNTER_START_ENU, maxSimTime: 100, extra: hunterExtra() })
    const api = sim.api() as Record<string, (...a: never[]) => unknown>
    expect(Object.keys(api)).toEqual(expect.arrayContaining(['takeoff', 'goto', 'step', 'target_gnss', 'detect']))
    expect((api.target_gnss() as number[]).length).toBe(4)
    expect((api.detect() as number[]).length).toBe(5)
    expect(Object.keys(new DroneSim({ maxLevel: 3 }).api())).not.toContain('detect')
  })
  it('hiçbir şey yapmayan program: 0 puan, geçmez', () => {
    const ev = hunter.evaluate({ trajectory: [{ t: 0, x: 0, y: -170, z: 0, roll: 0, pitch: 0, yaw: 0, m: [0, 0, 0, 0] }], calls: {}, crashed: false })
    expect(ev.score).toBe(0); expect(ev.passed).toBe(false)
  })
  it('hedef bölgeye giden ama kilitlenmeyen program: yalnız seyir 50', () => {
    const sim = new DroneSim({ maxLevel: 3, start: HUNTER_START_ENU, maxSimTime: 200, extra: hunterExtra() })
    sim.takeoff(40)
    sim.goto(0, -100, 40); sim.goto(0, 150 - 100, 40)
    sim.finish()
    const ev = hunter.evaluate({ trajectory: sim.trajectory, calls: sim.calls, crashed: sim.crashed })
    expect(ev.parts.find((p) => p.id === 'cruise')!.points).toBe(50)
    expect(ev.parts.find((p) => p.id === 'lock')!.points).toBe(0)
    expect(ev.score).toBe(50 - ev.penalty); expect(ev.passed).toBe(false)
  })
  it('kamera kareleri 20 Hz: iz üzerinden kilit hesaplanır (hedefi 6 m geriden izleyen sentetik iz)', () => {
    const traj = []
    for (let t = 0; t < 40; t += 0.05) {
      const tg = targetState(t)
      const back = 6, x = tg.pos[1] - back * Math.sin(tg.heading), y = tg.pos[0] - back * Math.cos(tg.heading), z = -tg.pos[2] + 0.5
      traj.push({ t, x, y, z, roll: 0, pitch: -25, yaw: (tg.heading * 180) / Math.PI, m: [0, 0, 0, 0] as [number, number, number, number] })
    }
    const rep = evaluateHunter(traj)
    expect(rep.lockAt).not.toBeNull(); expect(rep.lockAt!).toBeGreaterThan(4.9); expect(rep.lockAt!).toBeLessThan(6)
    expect(rep.hitAt).toBeNull()
    expect(rep.cruiseDone).toBe(true)
    expect(rep.total).toBe(450)
  })
  it('alan dışı −200; iniş alçalması ihlal sayılmaz', () => {
    const base = { t: 0, roll: 0, pitch: 0, yaw: 0, m: [0, 0, 0, 0] as [number, number, number, number] }
    const out = evaluateHunter([{ ...base, x: 0, y: 0, z: 40 }, { ...base, t: 1, x: 250, y: 0, z: 40 }, { ...base, t: 2, x: 0, y: 0, z: 40 }, { ...base, t: 3, x: 250, y: 0, z: 40 }])
    expect(out.boundsViolations).toBe(2)
    const land = evaluateHunter([{ ...base, x: 0, y: 0, z: 40 }, { ...base, t: 1, x: 0, y: 0, z: 20 }, { ...base, t: 2, x: 0, y: 0, z: 5 }, { ...base, t: 3, x: 0, y: 0, z: 0 }])
    expect(land.boundsViolations).toBe(0)
    const low = evaluateHunter([{ ...base, x: 0, y: 0, z: 40 }, { ...base, t: 1, x: 0, y: 0, z: 5 }, { ...base, t: 2, x: 0, y: 0, z: 40 }, { ...base, t: 3, x: 0, y: 0, z: 40 }])
    expect(low.boundsViolations).toBe(1)
  })
  it('çözülebilir: DroneSim\'i GNSS ile yaklaştırıp hedefi izleyen ve vuran TS pilotu kilit + vuruş alır', () => {
    const cfg = { route: 'circle' as const, radiusM: AVCI_DEFAULTS.routeRadiusM, speedMs: AVCI_DEFAULTS.targetSpeedMs, altM: AVCI_DEFAULTS.targetAltM }
    const sim = new DroneSim({ maxLevel: 3, start: HUNTER_START_ENU, maxSimTime: 280, extra: hunterExtra() })
    const api = sim.api() as unknown as { target_gnss(): number[]; detect(): number[] }
    sim.takeoff(40)
    let est: [number, number, number] | null = null
    let phase: 'gnss' | 'trail' | 'ram' = 'gnss', trailSince = 0
    for (let i = 0; i < 24000 && sim.time < 270; i++) {
      const [x, y, z] = sim.pos(), tg = targetState(sim.time, cfg), tE = tg.pos[1], tN = tg.pos[0]
      let vx: number, vy: number, vz: number, yawRate = 0
      if (phase === 'gnss') {
        const g = api.target_gnss()
        if (g[0] && (!est || Math.hypot(g[1] - est[0], g[2] - est[1]) < 40)) est = [g[1], g[2], g[3]]
        const dx = (est ? est[0] : 0) - x, dy = (est ? est[1] : 60) - y, d = Math.hypot(dx, dy) + 1e-6
        const v = Math.min(11, 0.6 * d); vx = (v * dx) / d; vy = (v * dy) / d; vz = 0.5 * (40 - z)
        if (Math.hypot(tE - x, tN - y) < 45) { phase = 'trail'; trailSince = sim.time }
      } else {
        // hedefin 5 m gerisine geç (hedef hızı + oransal düzeltme); sonra çarp
        const back = phase === 'trail' ? 5 : 0
        const px = tE - back * Math.sin(tg.heading), py = tN - back * Math.cos(tg.heading)
        vx = tg.vel[1] + 1.5 * (px - x); vy = tg.vel[0] + 1.5 * (py - y); vz = 1.0 * ((-tg.pos[2] + 0.5) - z)
        const hv = Math.hypot(vx, vy); if (hv > 11) { vx *= 11 / hv; vy *= 11 / hv }
        const yawErr = Math.atan2(Math.sin(tg.heading - sim.q.att[2]), Math.cos(tg.heading - sim.q.att[2]))
        yawRate = (180 / Math.PI) * 2.5 * yawErr
        if (phase === 'trail' && sim.time - trailSince > 14) phase = 'ram'
      }
      sim.setVelocity(vx, vy, vz, yawRate)
      sim.step()
      const rep = i % 100 === 0 ? evaluateHunter(sim.trajectory) : null
      if (rep?.hitAt !== null && rep) break
    }
    sim.finish()
    const rep = evaluateHunter(sim.trajectory)
    expect(rep.cruiseDone).toBe(true)
    expect(rep.lockAt).not.toBeNull()
    expect(rep.hitAt).not.toBeNull()
    const ev = hunter.evaluate({ trajectory: sim.trajectory, calls: sim.calls, crashed: sim.crashed })
    expect(ev.score).toBeGreaterThanOrEqual(950); expect(ev.passed).toBe(true)
    expect(ev.feedback.tr).toContain('Geçtin'); expect(ev.feedback.en).toContain('Passed')
  })
})

describe('Sürü Python görevi', () => {
  it('çözüm yok: 0 puan; tam çözüm: grafın tavanı (250) ve geçer', () => {
    const none = swarm.evaluate({ trajectory: [], calls: {}, crashed: false })
    expect(none.score).toBe(0); expect(none.passed).toBe(false)
    const s = new SwarmSim()
    let id = 1
    while (id !== 0) {
      const q = QR_GRAPH[id]; s.goto(q.pos[0], q.pos[1]); const c = s.readQr()!
      s.showQr()
      if (c.formation) s.setFormation(c.formation, c.spacing)
      if (c.maneuver) s.setManeuver(c.maneuver.pitch, c.maneuver.roll)
      if (c.altitude !== undefined) s.setAltitude(c.altitude)
      if (c.detach) s.detach(c.detach.drone, c.detach.color)
      if (c.attach) s.attach(c.attach.drone)
      id = c.next
    }
    s.goto(0, 0); s.finish()
    const ev = swarm.evaluate({ trajectory: [], calls: {}, crashed: false, extra: { score: s.score() } })
    expect(ev.score).toBe(250); expect(ev.passed).toBe(true); expect(ev.penalty).toBe(0)
    expect(ev.feedback.tr).toContain('Geçtin')
  })
  it('yalnız QR okuyup dolaşan başlangıç kodu: geçmez ama puan alır', () => {
    const s = new SwarmSim()
    let id = 1
    while (id !== 0) { const q = QR_GRAPH[id]; s.goto(q.pos[0], q.pos[1]); const c = s.readQr()!; s.showQr(); id = c.next }
    s.goto(0, 0); s.finish()
    const ev = swarm.evaluate({ trajectory: [], calls: {}, crashed: false, extra: { score: s.score() } })
    expect(ev.score).toBe(50); expect(ev.passed).toBe(false)
  })
  it('Görev 2: kalkış + iniş sonrası kısmi puan; çözüm yok 0', () => {
    const g2 = pyTaskById('swarm2')!
    expect(g2.max).toBe(150); expect(g2.scenario?.swarm?.mode).toBe('semi')
    expect(g2.evaluate({ trajectory: [], calls: {}, crashed: false }).score).toBe(0)
    const s = new SemiSwarmSim(); s.takeoff(15); s.land(); s.finish()
    const ev = g2.evaluate({ trajectory: [], calls: {}, crashed: false, extra: { score: s.score() } })
    expect(ev.score).toBe(20); expect(ev.passed).toBe(false)
  })
})
