// TEKNOFEST parkurlarını elle uçma: FpvSim ile aynı fizik (500 Hz quadStep + Angle/Acro kontrolcüsü), parkur kuralları dışarıdan
// takılır (Lise hakemi, Şampiyona tur hakemi, Avcı görevi). Render katmanı yalnız advance(dt, sticks) çağırır. DOM yok.
import { altitude, quadInit, quadStep, type QuadState } from '../flight3d'
import { FlightController, type Sticks } from '../sim/controller'
import type { Gate } from '../sim/course'
import { CRASH_HSPEED_MS, CRASH_SINK_MS, CRASH_TILT_RAD } from '../sim/fpv-sim'
import { FPV_5IN, PHYSICS_DT, type FlightMode } from '../sim/params'
import type { V3 } from './common'
import { AVCI_DEFAULTS, AvciMission, type RouteKind } from './avci'
import {
  LISE_DEFAULTS, LiseReferee, autonomyC, placeTargets, resolveDrop, scoreG1, scoreG2,
  type AutonomyMode, type Category, type DropResult, type ScoreResult, type Target,
} from './lise'
import { CHAMP_COURSES, RaceReferee, type CourseId } from './sampiyona'

export type TkMode = 'lise1' | 'lise2' | 'sampiyona' | 'avci'
export type TkEvent =
  | 'pole2' | 'progress' | 'inside' | 'invalid' | 'finish' | 'timeout' | 'landed' | 'crash-ground-zone' | 'drop'
  | 'start' | 'pass' | 'skip' | 'recover' | 'lap' | 'lap-invalid'
  | 'cruise' | 'lock' | 'hit' | 'bounds'
  | 'crash-gate' | 'crash-pole' | 'crash-ground' | 'crash-bounds' | 'crash-target' | 'reset'

export interface TkConfig { mode: TkMode; course?: CourseId; seed?: number; category?: Category; route?: RouteKind }

const CRASH_EVENTS = new Set<TkEvent>(['crash-gate', 'crash-pole', 'crash-ground', 'crash-bounds', 'crash-target', 'invalid'])
const MAX_SUBSTEPS = 50

export class TkSim {
  readonly mode: TkMode
  readonly category: Category
  readonly seed: number
  ctl = new FlightController(FPV_5IN)
  q: QuadState
  /** Kalkıştan beri süre, s. */ time = 0
  running = false
  /** Görev bitti (bitiş, süre doldu, vuruş). */ over = false
  crashes = 0
  lastCrash: TkEvent | null = null
  sinceCrash = Infinity
  events: TkEvent[] = []
  readonly start: V3
  // kurallar (moda göre biri dolu)
  lise: LiseReferee | null = null
  targets: Target[] = []
  drops: DropResult[] = []
  private payloads: Array<'red' | 'blue'> = ['red', 'blue']
  race: RaceReferee | null = null
  gates: Gate[] = []
  avci: AvciMission | null = null
  private acc = 0
  private airborne = false

  constructor(cfg: TkConfig) {
    this.mode = cfg.mode; this.category = cfg.category ?? 'lise'; this.seed = cfg.seed ?? 1
    if (cfg.mode === 'lise1' || cfg.mode === 'lise2') {
      this.lise = new LiseReferee(cfg.mode === 'lise1' ? 1 : 2)
      if (cfg.mode === 'lise2') this.targets = placeTargets(this.seed, this.category)
      this.start = [0, 0, 0]
    } else if (cfg.mode === 'sampiyona') {
      this.gates = (CHAMP_COURSES.find((c) => c.id === (cfg.course ?? 'kare')) ?? CHAMP_COURSES[0]).gates
      this.race = new RaceReferee(this.gates)
      this.start = [0, 0, 0]
    } else {
      this.avci = new AvciMission(this.seed, cfg.route ? { route: cfg.route } : {})
      this.start = [AVCI_DEFAULTS.startN, AVCI_DEFAULTS.startE, 0]
    }
    this.q = quadInit(FPV_5IN, { quat: true, pos: this.start })
  }

  get flightMode(): FlightMode { return this.ctl.mode }
  setMode(m: FlightMode) { this.ctl.setMode(m) }
  speed() { return Math.hypot(this.q.vel[0], this.q.vel[1], this.q.vel[2]) }
  altitude() { return altitude(this.q) }
  payloadsLeft() { return this.payloads.length }

  reset() {
    this.q = quadInit(FPV_5IN, { quat: true, pos: this.start })
    this.ctl.reset()
    this.time = 0; this.running = false; this.airborne = false; this.acc = 0; this.over = false
    this.lise?.reset(); this.race?.reset(); this.avci?.reset()
    this.drops = []; this.payloads = ['red', 'blue']
  }

  private crash(why: TkEvent) {
    this.crashes++; this.lastCrash = why; this.sinceCrash = 0
    this.events.push(why)
    this.reset()
    this.events.push('reset')
  }

  advance(dt: number, sticks: Sticks): TkEvent[] {
    this.events = []
    this.sinceCrash += dt
    this.acc += Math.min(dt, MAX_SUBSTEPS * PHYSICS_DT)
    while (this.acc >= PHYSICS_DT) { this.acc -= PHYSICS_DT; this.stepOnce(sticks) }
    return this.events
  }

  /** Yükü bırak (yalnız Görev 2; Direk 2 dışarıdan alındıktan sonra). */
  drop(): TkEvent[] {
    if (this.mode !== 'lise2' || !this.lise || !this.lise.pole2Done || !this.payloads.length || this.over) return []
    const color = this.payloads.shift()!
    const r = resolveDrop(this.targets, color, this.q.pos, this.q.vel)
    if (r) this.drops.push(r)
    return ['drop']
  }

  /** Bitişte (Lise) puan: otonomi katsayısı verilen kipe göre. Elle uçuşta tam manuel (c = 0,5; uluslararasında 0). */
  score(autonomy: AutonomyMode = 'manual'): ScoreResult | null {
    if (this.lise && this.lise.finishTime !== null) {
      const c = autonomyC(autonomy, this.category)
      if (this.mode === 'lise1') return scoreG1({ c, flightS: this.lise.finishTime, penalty: this.lise.penalty })
      return scoreG2({ c, flightS: this.lise.finishTime, penalty: this.lise.penalty, d1: this.drops[0]?.distance ?? null, d2: this.drops[1]?.distance ?? null, payloadKg: LISE_DEFAULTS.payloadKg })
    }
    if (this.avci) return this.avci.score()
    return null
  }

  private stepOnce(sticks: Sticks) {
    const q = this.q
    const p0: V3 = [q.pos[0], q.pos[1], q.pos[2]]
    const prevAtt: V3 = [q.att[0], q.att[1], q.att[2]]
    const hSpeed = Math.hypot(q.vel[0], q.vel[1])
    const rel = this.ctl.update(sticks, q, PHYSICS_DT)
    quadStep(q, FPV_5IN, rel, PHYSICS_DT)
    if (!this.airborne && altitude(q) > 0.05) { this.airborne = true; this.running = !this.over }
    if (this.running) this.time += PHYSICS_DT
    if (!Number.isFinite(q.pos[0] + q.pos[1] + q.pos[2])) { this.crash('crash-bounds'); return }

    if (this.airborne && q.onGround) {
      const tilt = Math.acos(Math.max(-1, Math.min(1, Math.cos(prevAtt[0]) * Math.cos(prevAtt[1]))))
      const hard = (q.touchdownSpeed ?? 0) > CRASH_SINK_MS || hSpeed > CRASH_HSPEED_MS || tilt > CRASH_TILT_RAD
      if (hard && !this.over) { this.crash('crash-ground'); return }
      this.airborne = false
      if (this.lise && !hard) { const e = this.lise.touchdown(q.pos); if (e) this.events.push(e) }
    }
    if (this.over) return

    let ev: TkEvent[] = []
    if (this.lise) ev = this.lise.step(p0, q.pos, this.time)
    else if (this.race) {
      const dist = Math.hypot(q.pos[0], q.pos[1])
      if (altitude(q) > 100 || dist > 220) ev = ['crash-bounds']
      else ev = this.race.step(p0, q.pos, this.time).map((e) => (e === 'hit' ? 'crash-gate' : e) as TkEvent)
    } else if (this.avci) ev = this.avci.step({ pos: q.pos, att: q.att, time: this.time, dt: PHYSICS_DT })

    for (const e of ev) {
      if (CRASH_EVENTS.has(e)) { this.crash(e); return }
      this.events.push(e)
      if (e === 'finish' || e === 'timeout' || e === 'hit') { this.running = false; this.over = true }
    }
  }
}
