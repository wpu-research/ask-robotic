// FPV uçuş oturumu: sabit 500 Hz fizik alt adımı (gerçek süre biriktirilir), mod kontrolcüsü, kapı parkuru, çarpışma ve
// sıfırlama. Render katmanı yalnız advance(dt, sticks) çağırır ve durumu okur. DOM yok.
import { altitude, quadInit, quadStep, type QuadParams, type QuadState, type V3 } from '../flight3d'
import { FlightController, type Sticks } from './controller'
import { buildCourse, courseInit, courseStep, type CourseState, type Gate } from './course'
import { FPV_5IN, PHYSICS_DT, type FlightMode } from './params'

export type SimEvent = 'pass' | 'finish' | 'crash-gate' | 'crash-ground' | 'crash-bounds' | 'reset'

export const CRASH_SINK_MS = 3.5      // bu dikey hızdan sert iniş = çarpma
export const CRASH_TILT_RAD = 1.0     // bu eğimle temas = çarpma
export const CRASH_HSPEED_MS = 6      // bu yatay hızla temas = çarpma
export const MAX_ALT_M = 100
export const MAX_RANGE_M = 150
const MAX_SUBSTEPS = 50               // kare başına (gerçek süre ≤ 0,1 s)

export class FpvSim {
  gates: Gate[] = buildCourse()
  ctl: FlightController
  q: QuadState
  course: CourseState = courseInit()
  /** Tur süresi, s (ilk kalkıştan itibaren). */ time = 0
  running = false
  bestTime: number | null = null
  crashes = 0
  /** Son çarpma nedeni (gösterge için) ve ondan beri geçen süre. */ lastCrash: SimEvent | null = null
  sinceCrash = Infinity
  private acc = 0
  private airborne = false
  events: SimEvent[] = []

  /** Garajdan gelen drone ya da varsayılan 5" FPV. */
  constructor(public p: QuadParams = FPV_5IN) {
    this.ctl = new FlightController(p)
    this.q = quadInit(p, { quat: true })
  }

  get mode(): FlightMode { return this.ctl.mode }
  setMode(m: FlightMode) { this.ctl.setMode(m) }
  speed() { return Math.hypot(this.q.vel[0], this.q.vel[1], this.q.vel[2]) }
  altitude() { return altitude(this.q) }

  /** Drone'u başlangıca koyar, parkuru ve süreyi sıfırlar. */
  reset() {
    this.q = quadInit(this.p, { quat: true })
    this.ctl.reset()
    this.course = courseInit()
    this.time = 0; this.running = false; this.airborne = false; this.acc = 0
  }

  private crash(why: SimEvent) {
    this.crashes++; this.lastCrash = why; this.sinceCrash = 0
    this.events.push(why)
    this.reset()
    this.events.push('reset')
  }

  /** Gerçek süre dt (s) kadar ilerletir; olayları (this.events) biriktirir ve döndürür. */
  advance(dt: number, sticks: Sticks): SimEvent[] {
    this.events = []
    this.sinceCrash += dt
    this.acc += Math.min(dt, MAX_SUBSTEPS * PHYSICS_DT)
    while (this.acc >= PHYSICS_DT) {
      this.acc -= PHYSICS_DT
      this.stepOnce(sticks)
    }
    return this.events
  }

  private stepOnce(sticks: Sticks) {
    const q = this.q
    const p0: V3 = [q.pos[0], q.pos[1], q.pos[2]]
    const prevAtt: V3 = [q.att[0], q.att[1], q.att[2]]
    const hSpeed = Math.hypot(q.vel[0], q.vel[1])
    const rel = this.ctl.update(sticks, q, PHYSICS_DT)
    quadStep(q, this.p, rel, PHYSICS_DT)
    if (!this.airborne && altitude(q) > 0.05) { this.airborne = true; this.running = true }
    if (this.running) this.time += PHYSICS_DT

    // yere temas: sert iniş, yüksek yatay hız ya da devrik temas çarpmadır
    if (this.airborne && q.onGround) {
      const tilt = Math.acos(Math.max(-1, Math.min(1, Math.cos(prevAtt[0]) * Math.cos(prevAtt[1]))))
      if ((q.touchdownSpeed ?? 0) > CRASH_SINK_MS || hSpeed > CRASH_HSPEED_MS || tilt > CRASH_TILT_RAD) { this.crash('crash-ground'); return }
      this.airborne = false // yumuşak iniş: tekrar kalkabilir (süre durmaz)
    }
    const range = Math.hypot(q.pos[0], q.pos[1])
    if (altitude(q) > MAX_ALT_M || range > MAX_RANGE_M || !Number.isFinite(q.pos[0] + q.pos[1] + q.pos[2])) { this.crash('crash-bounds'); return }

    const ev = courseStep(this.gates, this.course, p0, q.pos)
    if (ev === 'hit') { this.crash('crash-gate'); return }
    if (ev === 'pass') this.events.push('pass')
    if (ev === 'finish') {
      this.events.push('finish')
      if (this.bestTime === null || this.time < this.bestTime) this.bestTime = this.time
      this.running = false
    }
  }
}
