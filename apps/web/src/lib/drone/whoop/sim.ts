// Whoop oturumu: indirgenmiş whoop dinamiği (200 Hz), denetleyici (100 Hz), uçuş fazları, hakem ve görüntü işleme hattı. DOM yok.
// Dinamik, referanstaki gibi nokta kütle + birinci dereceden eğim/itki gecikmesidir (kapalı oda, ≤3,5 m/s). 500 Hz tam quad
// fiziği (sim/fpv-sim.ts) hız ve ölçek bakımından bu sahne için gereksizdir; kapı geçiş hakemi sim/course.ts'ten gelir.
// Akış: advance(dt) → fizik+kontrol; sense(rgba, dt) → FPV pikselleri → dedektör → kestirici (ana döngü kare başına bir kez çağırır).
import { rng } from '../physics'
import { camAxes, bodyAxes } from './camera'
import { accelToSticks, builtinPlan, cmdToSticks, holdAt, idleCmd, planObs, sanitizePlan, type Cmd, type Obs, type Plan } from './controller'
import { buildPath, defaultLayout, nearestIdx, refereeCross, type Path } from './course'
import { GateDetector, type Quad } from './detector'
import { apInit, estimateState, type ApState } from './estimator'
import { CTRL_DT, DRAG, G, PAD, PHYS_DT, ROOM, clamp, wrap, type WGate } from './params'

export type Phase = 'ready' | 'arm' | 'takeoff' | 'fly' | 'brake' | 'return' | 'wait' | 'land' | 'landed'
export const PHASE_LABEL: Record<Phase, { tr: string; en: string }> = {
  ready: { tr: 'HAZIR', en: 'READY' }, arm: { tr: 'ARM', en: 'ARM' }, takeoff: { tr: 'KALKIŞ', en: 'TAKEOFF' }, fly: { tr: 'UÇUŞ', en: 'FLIGHT' },
  brake: { tr: 'FREN', en: 'BRAKE' }, return: { tr: 'DÖNÜŞ', en: 'RETURN' }, wait: { tr: 'BEKLE', en: 'WAIT' }, land: { tr: 'İNİŞ', en: 'LAND' }, landed: { tr: 'İNDİ', en: 'LANDED' },
}

/** Gerçek durum (simülasyon): konum, hız, itki yönü u, sapma psi, itki T, ivmeölçer kayması. */
export interface Truth { p: number[]; v: number[]; u: number[]; psi: number; T: number; bias: number[] }
export interface Run { phase: Phase; t: number; clock: number; next: number; gates: number; laps: number[]; lapT0: number | null; phaseT: number; hits: number; flash: number; targetLaps: number; vmax: number }
export interface HistEntry { t: number; thr: number; roll: number; pitch: number; yaw: number; fix: boolean }

/** Dışarıdan plan veren denetleyici (ör. Python). null: yerleşik plan kullanılır. */
export type Planner = (obs: Obs) => Plan | null

export interface WhoopOptions { seed?: number; gates?: WGate[]; laps?: number; vmax?: number }

export class WhoopSim {
  gates: WGate[]
  path: Path
  dr!: Truth
  ap: ApState = apInit()
  cmd: Cmd = idleCmd()
  run: Run
  quads: Quad[] = []
  trail: Array<[number, number]> = []
  hist: HistEntry[] = []
  simT = 0
  /** Fizik adımı sayısı (denetleyici her 2 adımda bir). */ steps = 0
  /** Python/dış denetleyici; yalnız UÇUŞ fazında kullanılır. */ planner: Planner | null = null
  /** Son plan kaynağı (HUD): 'builtin' | 'external'. */ planSource: 'builtin' | 'external' = 'builtin'
  resets = 0
  private rand: () => number
  private det = new GateDetector()
  private visT = 0
  private acc = 0

  constructor(o: WhoopOptions = {}) {
    this.rand = rng(o.seed ?? 1).u
    this.gates = o.gates ?? defaultLayout()
    this.path = buildPath(this.gates)
    this.run = { phase: 'ready', t: 0, clock: -1.5, next: 0, gates: 0, laps: [], lapT0: null, phaseT: 0, hits: 0, flash: 0, targetLaps: o.laps ?? 10, vmax: o.vmax ?? 2.4 }
    this.resetRun()
  }

  /** Kapı yerleşimi değişti (sürükle, döndür): pist yeniden kurulur. */
  rebuildPath() {
    this.path = buildPath(this.gates)
    this.ap.sIdx = nearestIdx(this.path, this.ap.p[0], this.ap.p[1])
  }

  setGates(g: WGate[]) { this.gates = g; this.resetRun() }

  resetRun() {
    this.path = buildPath(this.gates)
    const g0 = this.gates[0]
    this.dr = { p: [PAD.x, PAD.y, 0.03], v: [0, 0, 0], u: [0, 0, 1], psi: Math.atan2(g0.y - PAD.y, g0.x - PAD.x), T: 0, bias: [0, 0, 0] }
    const a = this.rand() * 6.28
    this.dr.bias = [0.12 * Math.cos(a), 0.12 * Math.sin(a), 0.03]
    this.ap = apInit([PAD.x, PAD.y, 0.03])
    this.ap.sIdx = nearestIdx(this.path, PAD.x, PAD.y)
    this.cmd = idleCmd()
    Object.assign(this.run, { phase: 'arm', t: 0, clock: -1.5, next: 0, gates: 0, laps: [], lapT0: null, phaseT: 0, hits: 0, flash: 0 })
    this.trail = []; this.hist = []; this.quads = []; this.acc = 0; this.visT = 0
    this.planSource = 'builtin'
    this.resets++
  }

  get doneLaps() { return this.run.laps.length }
  /** Parkur bitti mi (hedef tur dolup drone indi). */
  get finished() { return this.run.phase === 'landed' }
  /** Kestirim hatası, m. */
  get estError() { return Math.hypot(this.ap.p[0] - this.dr.p[0], this.ap.p[1] - this.dr.p[1], this.ap.p[2] - this.dr.p[2]) }
  speed() { return Math.hypot(this.dr.v[0], this.dr.v[1], this.dr.v[2]) }

  /** Gerçek süre dt (s) ilerletir (200 Hz fizik alt adımı). */
  advance(dt: number) {
    this.acc += Math.min(0.05, dt)
    this.visT += Math.min(0.05, dt)
    let ran = false
    while (this.acc >= PHYS_DT - 1e-12) {
      this.acc -= PHYS_DT; ran = true
      this.simT += PHYS_DT
      if (this.run.phase !== 'landed') this.run.clock += PHYS_DT
      if (this.steps++ % 2 === 0) this.control(CTRL_DT)
      this.physics(PHYS_DT)
    }
    if (ran) {
      const c = cmdToSticks(this.cmd)
      this.hist.push({ t: this.simT, thr: c.throttle, roll: c.roll, pitch: c.pitch, yaw: c.yaw, fix: this.ap.fix })
      while (this.hist.length && this.simT - this.hist[0].t > 6) this.hist.shift()
      this.trail.push([this.ap.p[0], this.ap.p[1]])
      if (this.trail.length > 150) this.trail.shift()
    }
    this.run.flash = Math.max(0, this.run.flash - dt)
  }

  /** Kameranın şu anki eksenleri (gerçek duruş = IMU). */
  camAxes() { return camAxes(this.dr.u, this.dr.psi) }
  bodyAxes() { return bodyAxes(this.dr.u, this.dr.psi) }

  /** FPV pikselleri → köşe dedektörü → kestirici. flipY: WebGL satır düzeni. Son sense'ten bu yana geçen süre dt olarak kullanılır. */
  sense(px: ArrayLike<number>, flipY = false) {
    const dt = Math.max(this.visT, 1e-3)
    this.visT = 0
    this.quads = this.det.detect(px, flipY)
    estimateState(this.ap, this.quads, this.gates, this.camAxes(), dt, this.simT)
    return this.quads
  }

  private setPhase(p: Phase) { this.run.phase = p; this.run.phaseT = 0 }

  /** Uçuş fazları (100 Hz). */
  private control(dt: number) {
    const run = this.run, ap = this.ap, imu = this.dr
    run.phaseT += dt
    const padLook = this.gates[0]
    switch (run.phase) {
      case 'arm': this.cmd = idleCmd(); if (run.clock >= 0) this.setPhase('takeoff'); break
      case 'takeoff': this.cmd = holdAt(ap, imu, PAD.x, PAD.y, 0.55, padLook); if (ap.p[2] > 0.45) this.setPhase('fly'); break
      case 'fly': this.cmd = this.flyCmd(); break
      case 'brake': this.cmd = accelToSticks(ap, imu, -3 * ap.v[0], -3 * ap.v[1], clamp(6 * (0.6 - ap.p[2]) - 4 * ap.v[2], -5, 5), imu.psi); if (run.phaseT > 0.5) this.setPhase('return'); break
      case 'return':
        this.cmd = holdAt(ap, imu, PAD.x, PAD.y, 0.5, padLook)
        if (Math.hypot(ap.p[0] - PAD.x, ap.p[1] - PAD.y) < 0.15 && Math.hypot(ap.v[0], ap.v[1]) < 0.3) this.setPhase('wait')
        break
      case 'wait': this.cmd = holdAt(ap, imu, PAD.x, PAD.y, 0.5, padLook); if (run.phaseT > 1) this.setPhase('land'); break
      case 'land': this.cmd = holdAt(ap, imu, PAD.x, PAD.y, Math.max(-0.2, 0.5 - 0.3 * run.phaseT), padLook); if (this.dr.p[2] < 0.06) this.setPhase('landed'); break
      default: this.cmd = idleCmd()
    }
  }

  private flyCmd(): Cmd {
    const obs = planObs(this.ap, this.path, this.gates, this.run.vmax, this.run.next, this.simT, this.dr.psi)
    let plan: Plan | null = null
    if (this.planner) {
      try { plan = sanitizePlan(this.planner(obs), obs.target_yaw) } catch { plan = null }
    }
    this.planSource = plan ? 'external' : 'builtin'
    const p = plan ?? builtinPlan(obs)
    return accelToSticks(this.ap, this.dr, p.ax, p.ay, p.az, p.yaw)
  }

  /** Fizik (200 Hz): itki yönü ve itki birinci derece gecikmeli, sürükleme, ivmeölçer (kayma + gürültü), hakem. */
  private physics(h: number) {
    const { dr, ap, cmd, run } = this
    const flying = run.phase !== 'arm' && run.phase !== 'landed' && run.phase !== 'ready'
    const k = Math.min(1, h / 0.06)
    let n = 0
    for (let i = 0; i < 3; i++) { dr.u[i] += (cmd.u[i] - dr.u[i]) * k; n += dr.u[i] * dr.u[i] }
    n = Math.sqrt(n)
    for (let i = 0; i < 3; i++) dr.u[i] /= n
    dr.T += (cmd.T - dr.T) * Math.min(1, h / 0.03)
    dr.psi = wrap(dr.psi + cmd.yawRate * h)
    const p0 = dr.p.slice()
    const a = [dr.T * dr.u[0] - DRAG * dr.v[0], dr.T * dr.u[1] - DRAG * dr.v[1], dr.T * dr.u[2] - G - DRAG * dr.v[2]]
    for (let i = 0; i < 3; i++) { dr.v[i] += a[i] * h; dr.p[i] += dr.v[i] * h }
    if (dr.p[2] < 0.03) { dr.p[2] = 0.03; dr.v = [0, 0, 0]; a[0] = a[1] = a[2] = 0 }
    // ivmeölçer: gerçek ivme + sabit kayma + gürültü → otopilotun tahmin adımı
    if (flying) for (let i = 0; i < 3; i++) { const am = a[i] + dr.bias[i] + (this.rand() - 0.5) * 1.2; ap.v[i] += am * h; ap.p[i] += ap.v[i] * h }
    else ap.v = [0, 0, 0]
    // kapıdan geçiş / çerçeveye temas (hakem, gerçek konumla)
    this.gates.forEach((g, idx) => {
      const r = refereeCross(g, p0, dr.p)
      if (r === 'hit') { run.hits++; run.flash = 1.2 }
      else if (r === 'pass' && idx === run.next && run.phase === 'fly') {
        run.gates++; run.next = (idx + 1) % this.gates.length
        if (idx === 0) {
          if (run.lapT0 !== null) run.laps.push(run.clock - run.lapT0)
          run.lapT0 = run.clock
          if (run.laps.length >= run.targetLaps) this.setPhase('brake')
        }
      }
    })
    if (Math.abs(dr.p[0]) > ROOM.x || Math.abs(dr.p[1]) > ROOM.y || dr.p[2] > ROOM.z || !Number.isFinite(dr.p[0])) this.resetRun()
  }
}
