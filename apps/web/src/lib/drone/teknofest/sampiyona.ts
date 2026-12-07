// TEKNOFEST Drone Şampiyonası (FPV yarış): temsili kapı parkurları, tur hakemi, en iyi ardışık 3 tur. DOM yok.
// Şartnamede parkur geometrisi YOK (hakemler belirler); bu üç parkur "temsili"dir, kapı ölçüsü dış standarttan alınır:
// MultiGP kapısı ≈ 1,5 × 1,5 m iç açıklık (varsayılan, şartnamede yok).
import { gateCross, type Gate } from '../sim/course'
import { p, type ParamDef, type V3 } from './common'

export const GATE_OPENING_M = 1.5
export const GATE_FRAME_M = 0.1
export const CHAMP_RULES = { rankingLaps: 3, minMotorToMotorMm: 180, maxMotorToMotorMm: 250, maxPropInch: 5.5, maxCells: 6 } as const

export const CHAMP_PARAMS: ParamDef[] = [
  p('vehicle', 'Araç: motordan motora', 'Vehicle: motor to motor', '180–250', 'sartname', 'mm'),
  p('prop', 'Pervane üst sınırı', 'Propeller limit', CHAMP_RULES.maxPropInch, 'sartname', 'inç'),
  p('cells', 'Batarya üst sınırı', 'Battery limit', `${CHAMP_RULES.maxCells}S`, 'sartname'),
  p('rank', 'Sıralama: en iyi ardışık tur', 'Ranking: best consecutive laps', CHAMP_RULES.rankingLaps, 'sartname'),
  p('skip', 'Atlanan kapıya dönülmezse tur geçersiz', 'Skipped gate not revisited → lap invalid', 'evet', 'sartname'),
  p('course', 'Parkur geometrisi (3 temsili parkur)', 'Course geometry (3 representative courses)', 'temsili', 'varsayilan'),
  p('gate', 'Kapı iç açıklığı (MultiGP)', 'Gate opening (MultiGP)', GATE_OPENING_M, 'varsayilan', 'm'),
  p('frame', 'Kapı çerçeve kalınlığı', 'Gate frame thickness', GATE_FRAME_M, 'varsayilan', 'm'),
]

export type CourseId = 'kare' | 'sekiz' | 'koridor'
export interface ChampCourse { id: CourseId; name: { tr: string; en: string }; blurb: { tr: string; en: string }; gates: Gate[] }

/** (N, E, irtifa) merkezleri → kapılar. Yön = önceki kapıdan sonrakine (ilk kapıda önceki = başlangıç). */
function build(raw: Array<[number, number, number]>, start: [number, number] = [0, 0]): Gate[] {
  return raw.map((w, i) => {
    const prev = i === 0 ? start : raw[i - 1], next = raw[(i + 1) % raw.length]
    return { pos: [w[0], w[1], -w[2]] as V3, yaw: Math.atan2(next[1] - prev[1], next[0] - prev[0]), half: GATE_OPENING_M / 2, frame: GATE_FRAME_M }
  })
}

const KARE: Array<[number, number, number]> = [
  [12, 0, 1.8], [28, 6, 2.4], [40, 20, 2.0], [40, 38, 2.8], [26, 48, 2.0], [8, 44, 1.6], [-6, 30, 2.4], [-8, 12, 1.8], [-6, 0, 2.2],
]
const SEKIZ = (() => {
  // Gerono sekizi: iki halka; merkezdeki kesişimde kapı yok.
  const out: Array<[number, number, number]> = []
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6 + Math.PI / 12
    out.push([32 + 26 * Math.cos(a), 22 * Math.sin(2 * a), k % 2 === 0 ? 1.8 : 2.6])
  }
  return out
})()
const KORIDOR: Array<[number, number, number]> = [
  [12, 0, 1.8], [30, 3, 2.4], [48, -3, 1.8], [66, 3, 2.6], [84, 0, 2.0], [100, 12, 2.4], [92, 26, 1.8],
  [74, 24, 2.4], [56, 28, 1.8], [38, 24, 2.6], [20, 28, 2.0], [4, 20, 1.8], [-8, 8, 2.2],
]

/** SEKIZ ve KORIDOR başlangıca (kapı 0 = (12, 0)) taşınır. */
function shifted(raw: Array<[number, number, number]>): Array<[number, number, number]> {
  const dn = 12 - raw[0][0], de = -raw[0][1]
  return raw.map(([n, e, h]) => [n + dn, e + de, h])
}

export const CHAMP_COURSES: ChampCourse[] = [
  { id: 'kare', name: { tr: 'Temsili parkur 1: halka', en: 'Representative course 1: loop' }, blurb: { tr: '9 kapılı, hızlı dönüşlü halka.', en: 'A 9-gate loop with fast turns.' }, gates: build(KARE) },
  { id: 'sekiz', name: { tr: 'Temsili parkur 2: sekiz', en: 'Representative course 2: figure-eight' }, blurb: { tr: '12 kapılı sekiz; iki halka, yön değiştirme.', en: 'A 12-gate figure-eight with two loops and a direction change.' }, gates: build(shifted(SEKIZ)) },
  { id: 'koridor', name: { tr: 'Temsili parkur 3: koridor', en: 'Representative course 3: corridor' }, blurb: { tr: '13 kapılı uzun düzlük, dönüş ve geri dönüş.', en: 'A 13-gate straight, a turn and a return leg.' }, gates: build(shifted(KORIDOR)) },
]
export const courseById = (id: CourseId) => CHAMP_COURSES.find((c) => c.id === id)!

export interface Lap { time: number; valid: boolean }

/** En iyi ardışık n geçerli tur toplamı (hepsi geçerli ve peş peşe olmalı); yoksa null. */
export function bestConsecutive(laps: readonly Lap[], n: number = CHAMP_RULES.rankingLaps): number | null {
  let best: number | null = null
  for (let i = 0; i + n <= laps.length; i++) {
    const w = laps.slice(i, i + n)
    if (!w.every((l) => l.valid)) continue
    const s = w.reduce((a, l) => a + l.time, 0)
    if (best === null || s < best) best = s
  }
  return best
}

export interface RunSummary { best3: number | null; laps: number; gates: number; nextGateDist: number }
/** Sıralama: küçük en iyi 3 tur süresi; eşitlikte çok tur, sonra çok kapı, sonra sıradaki kapıya yakınlık. Negatif: a önde. */
export function compareRuns(a: RunSummary, b: RunSummary): number {
  const ta = a.best3 ?? Infinity, tb = b.best3 ?? Infinity
  if (ta !== tb) return ta < tb ? -1 : 1
  if (a.laps !== b.laps) return a.laps > b.laps ? -1 : 1
  if (a.gates !== b.gates) return a.gates > b.gates ? -1 : 1
  if (a.nextGateDist !== b.nextGateDist) return a.nextGateDist < b.nextGateDist ? -1 : 1
  return 0
}

export type RaceEvent = 'start' | 'pass' | 'skip' | 'recover' | 'lap' | 'lap-invalid' | 'hit'

export class RaceReferee {
  /** Sıradaki kapı (1..n; n = kapı 0'a dönüş). */ next = 0
  started = false
  lapStart = 0
  skipped = new Set<number>()
  laps: Lap[] = []
  /** Geçerli sırayla geçilen kapı sayısı (toplam). */ gatesPassed = 0
  constructor(readonly gates: readonly Gate[]) {}

  reset() { this.next = 0; this.started = false; this.lapStart = 0; this.skipped.clear(); this.laps = []; this.gatesPassed = 0 }

  /** Sıradaki kapının merkezine uzaklık, m (eşitlik kırıcı). */
  nextGateDistance(pos: V3): number {
    const g = this.gates[this.next >= this.gates.length ? 0 : this.next]
    return Math.hypot(pos[0] - g.pos[0], pos[1] - g.pos[1], pos[2] - g.pos[2])
  }
  summary(pos: V3): RunSummary { return { best3: bestConsecutive(this.laps), laps: this.laps.filter((l) => l.valid).length, gates: this.gatesPassed, nextGateDist: this.nextGateDistance(pos) } }

  step(p0: V3, p1: V3, t: number): RaceEvent[] {
    const n = this.gates.length, ev: RaceEvent[] = []
    for (let i = 0; i < n; i++) {
      const r = gateCross(this.gates[i], p0, p1)
      if (r === 'hit') return ['hit']
      if (r !== 'pass') continue
      if (!this.started) { if (i === 0) { this.started = true; this.lapStart = t; this.next = 1; ev.push('start') } continue }
      if (i === 0 && this.next === n) {
        const valid = this.skipped.size === 0
        this.laps.push({ time: t - this.lapStart, valid })
        this.lapStart = t; this.next = 1; this.skipped.clear()
        ev.push(valid ? 'lap' : 'lap-invalid')
      } else if (i === this.next && i > 0) { this.next++; this.gatesPassed++; ev.push('pass') }
      else if (this.skipped.has(i)) { this.skipped.delete(i); ev.push('recover') }
      else if (i > this.next) {
        for (let k = this.next; k < i; k++) this.skipped.add(k)
        this.next = i + 1; this.gatesPassed++; ev.push('skip')
      }
    }
    return ev
  }
}

// ------------------------------------------------------------------ araç uygunluğu (garaj kuralı için)

export interface ChampEligibility { ok: boolean; wheelbaseOk: boolean; propOk: boolean; cellsOk: boolean }
/** 180–250 mm (motordan motora), pervane ≤ 5,5", batarya ≤ 6S. */
export function champEligibility(v: { wheelbaseMm: number; propInch: number; cells: number }): ChampEligibility {
  const wheelbaseOk = v.wheelbaseMm >= CHAMP_RULES.minMotorToMotorMm && v.wheelbaseMm <= CHAMP_RULES.maxMotorToMotorMm
  const propOk = v.propInch <= CHAMP_RULES.maxPropInch + 1e-9
  const cellsOk = v.cells <= CHAMP_RULES.maxCells
  return { ok: wheelbaseOk && propOk && cellsOk, wheelbaseOk, propOk, cellsOk }
}
