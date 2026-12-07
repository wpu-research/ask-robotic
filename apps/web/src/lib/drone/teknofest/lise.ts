// Liseler Arası / Uluslararası İHA, Döner Kanat parkuru (İHA Şartnamesi V7): 200×300 m alan, 150 m ara direkler,
// yatay sekiz (∞) kontrolü, 30×100 m tarama alanına tohumlu hedefler, yük bırakma ve puan formülleri. DOM yok.
// Koordinatlar NED (kuzey N, doğu E, aşağı D); pist/başlangıç çizgisi (0, 0) civarında, Direk 1 ve Direk 2 E = 0 doğrusunda.
import { G } from '../physics'
import { rng } from '../physics'
import { p, type ParamDef, type V3 } from './common'

export type Category = 'lise' | 'uluslararasi'

/** Şartnameden birebir (s.22 vb.). */
export const LISE_RULES = {
  fieldWidthE: 200, fieldLengthN: 300, poleSpacing: 150, altMaxAgl: 120, maxTakeoffKg: 4,
  time1S: 300, time2S: 600, laps: 2, insidePenalty: 10, scanWidthE: 30, scanLengthN: 100, farZeroM: 10,
} as const

/** Şartnamede olmayan; simülatör varsayılanı (arayüzde "varsayılan, şartnamede yok"). */
export const LISE_DEFAULTS = {
  poleHeightM: 10, poleDiameterM: 0.3,
  /** Pist (başlangıç çizgisi, N = 0) ile Direk 1 arası. */ pole1North: 40,
  /** Alanın güney kenarı (kuzey koordinatı). */ fieldNorthMin: -40,
  /** Başlangıç/bitiş çizgisinin yarı uzunluğu (E yönünde). */ startLineHalf: 25,
  /** İki direk arası iniş bölgesinin yarı genişliği. */ landHalfWidth: 15,
  /** Direki içeriden alma sayılması için dönüş noktasının direğe yaklaşma payı. */ insideZoneM: 40,
  droneRadiusM: 0.12,
  /** Referans "en iyi takım" süreleri (min değerler yerine). */ refFlight1S: 120, refFlight2S: 240,
  /** Referans en iyi yük bırakma mesafesi. */ refDropDistM: 0.5,
  payloadKg: 0.5, payloadMaxKg: 0.5,
} as const

export const LISE_PARAMS: ParamDef[] = [
  p('field', 'Alan (E × N)', 'Field (E × N)', `${LISE_RULES.fieldWidthE} × ${LISE_RULES.fieldLengthN}`, 'sartname', 'm'),
  p('spacing', 'Direk 1 – Direk 2 mesafesi', 'Pole 1 – Pole 2 distance', LISE_RULES.poleSpacing, 'sartname', 'm'),
  p('alt', 'İrtifa üst sınırı (AGL)', 'Altitude ceiling (AGL)', LISE_RULES.altMaxAgl, 'sartname', 'm'),
  p('t1', 'Görev 1 süre sınırı', 'Task 1 time limit', LISE_RULES.time1S, 'sartname', 's'),
  p('t2', 'Görev 2 süre sınırı', 'Task 2 time limit', LISE_RULES.time2S, 'sartname', 's'),
  p('laps', '∞ tur sayısı', '∞ laps', LISE_RULES.laps, 'sartname'),
  p('inside', 'Direği içeriden alma cezası', 'Inside-pole penalty', LISE_RULES.insidePenalty, 'sartname', 'puan'),
  p('scan', 'Tarama alanı (E × N)', 'Scan area (E × N)', `${LISE_RULES.scanWidthE} × ${LISE_RULES.scanLengthN}`, 'sartname', 'm'),
  p('far', 'Yük mesafesi sıfır puan sınırı', 'Drop distance zero-score limit', LISE_RULES.farZeroM, 'sartname', 'm'),
  p('poleH', 'Direk yüksekliği', 'Pole height', LISE_DEFAULTS.poleHeightM, 'varsayilan', 'm'),
  p('poleD', 'Direk çapı', 'Pole diameter', LISE_DEFAULTS.poleDiameterM, 'varsayilan', 'm'),
  p('pole1', 'Pist – Direk 1 mesafesi', 'Runway – Pole 1 distance', LISE_DEFAULTS.pole1North, 'varsayilan', 'm'),
  p('line', 'Başlangıç çizgisi yarı uzunluğu', 'Start line half length', LISE_DEFAULTS.startLineHalf, 'varsayilan', 'm'),
  p('refT', 'Referans "en iyi takım" uçuş süresi (G1 / G2)', 'Reference "best team" flight time (T1 / T2)', `${LISE_DEFAULTS.refFlight1S} / ${LISE_DEFAULTS.refFlight2S}`, 'varsayilan', 's'),
  p('refD', 'Referans en iyi bırakma mesafesi', 'Reference best drop distance', LISE_DEFAULTS.refDropDistM, 'varsayilan', 'm'),
  p('payload', 'Yük kütlesi (iki yük toplamı = azami)', 'Payload mass (both = maximum)', LISE_DEFAULTS.payloadKg, 'varsayilan', 'kg'),
  p('ballistic', 'Yük düşüşü: sürtünmesiz balistik', 'Payload fall: drag-free ballistic', 'v·√(2h/g)', 'varsayilan'),
  p('inside-rule', '"İçeriden alma" tespiti (direğe yakın dönüş bölgesi)', '"Inside take" detection (turn zone near a pole)', LISE_DEFAULTS.insideZoneM, 'varsayilan', 'm'),
]

export const POLE1: [number, number] = [LISE_DEFAULTS.pole1North, 0]
export const POLE2: [number, number] = [LISE_DEFAULTS.pole1North + LISE_RULES.poleSpacing, 0]
export const FIELD_N: [number, number] = [LISE_DEFAULTS.fieldNorthMin, LISE_DEFAULTS.fieldNorthMin + LISE_RULES.fieldLengthN]
export const FIELD_E: [number, number] = [-LISE_RULES.fieldWidthE / 2, LISE_RULES.fieldWidthE / 2]
export const SCAN_N: [number, number] = [(POLE1[0] + POLE2[0]) / 2 - LISE_RULES.scanLengthN / 2, (POLE1[0] + POLE2[0]) / 2 + LISE_RULES.scanLengthN / 2]
export const SCAN_E: [number, number] = [-LISE_RULES.scanWidthE / 2, LISE_RULES.scanWidthE / 2]

// ------------------------------------------------------------------ rota hakemi

/** E = 0 doğrusu geçişinin türü: Direk 1'in güneyi, iki direk arası, Direk 2'nin kuzeyi. */
export type Crossing = 'OUT1' | 'X' | 'OUT2'
export const classifyCrossing = (n: number): Crossing => (n < POLE1[0] ? 'OUT1' : n > POLE2[0] ? 'OUT2' : 'X')

/**
 * Beklenen geçiş dizisi: Direk 2'yi dışarıdan dön, sonra her ∞ turunda Direk 1'i ve Direk 2'yi dışarıdan al (araya iki direk arası
 * geçiş girer); en sonda başlangıç çizgisi. İki tur için: OUT2, [X, OUT1, X, OUT2] × 2.
 */
export function expectedSequence(laps: number = LISE_RULES.laps): Crossing[] {
  const s: Crossing[] = ['OUT2']
  for (let i = 0; i < laps; i++) s.push('X', 'OUT1', 'X', 'OUT2')
  return s
}

export type LiseEvent = 'pole2' | 'progress' | 'inside' | 'invalid' | 'finish' | 'timeout' | 'crash-pole' | 'crash-bounds' | 'landed' | 'crash-ground-zone'

const segDist2 = (a: [number, number], b: [number, number], c: [number, number]) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / l2))
  return Math.hypot(a[0] + t * dx - c[0], a[1] + t * dy - c[1])
}

export class LiseReferee {
  readonly seq: Crossing[]
  idx = 0
  insideCount = 0
  penalty = 0
  finished = false
  finishTime: number | null = null
  invalid = false
  timedOut = false
  landed = false
  /** Direk 2'nin dışarıdan alındığı an (Görev 2: hedef arama ve yük bırakma bundan sonra). */ pole2Done = false
  private legMin = Infinity
  private legMax = -Infinity
  private lastSide = 1

  constructor(readonly task: 1 | 2 = 1, readonly laps: number = LISE_RULES.laps) { this.seq = expectedSequence(laps) }

  get timeLimit() { return this.task === 1 ? LISE_RULES.time1S : LISE_RULES.time2S }
  /** Tamamlanan tam ∞ turu sayısı. */
  get lapsDone() { return this.idx <= 1 ? 0 : Math.floor((this.idx - 1) / 4) }
  reset() {
    this.idx = 0; this.insideCount = 0; this.penalty = 0; this.finished = false; this.finishTime = null; this.invalid = false
    this.timedOut = false; this.landed = false; this.pole2Done = false; this.legMin = Infinity; this.legMax = -Infinity; this.lastSide = 1
  }

  /** p0 → p1 (NED) bir adım; time = kalkıştan beri süre. */
  step(p0: V3, p1: V3, time: number): LiseEvent[] {
    const ev: LiseEvent[] = []
    if (this.finished || this.invalid || this.timedOut) return ev
    const alt = -p1[2]
    // direk çarpışması: silindir
    const rr = LISE_DEFAULTS.poleDiameterM / 2 + LISE_DEFAULTS.droneRadiusM
    for (const pole of [POLE1, POLE2]) {
      if (alt <= LISE_DEFAULTS.poleHeightM && segDist2([p0[0], p0[1]], [p1[0], p1[1]], pole) <= rr) return ['crash-pole']
    }
    if (alt > LISE_RULES.altMaxAgl || p1[0] < FIELD_N[0] || p1[0] > FIELD_N[1] || p1[1] < FIELD_E[0] || p1[1] > FIELD_E[1]) return ['crash-bounds']
    if (time > this.timeLimit) { this.timedOut = true; return ['timeout'] }

    this.legMin = Math.min(this.legMin, p1[0]); this.legMax = Math.max(this.legMax, p1[0])
    const side = p1[1] >= 0 ? 1 : -1
    if (side !== this.lastSide) {
      const k = (0 - p0[1]) / (p1[1] - p0[1])
      const n = p0[0] + (p1[0] - p0[0]) * (Number.isFinite(k) ? Math.max(0, Math.min(1, k)) : 0)
      this.cross(classifyCrossing(n), ev)
      this.lastSide = side
    }
    // başlangıç çizgisi: dizi tamamlandıktan sonra N = 0 doğrusunu güneye geçmek
    if (this.idx >= this.seq.length && p0[0] > 0 && p1[0] <= 0) {
      const k = p0[0] / (p0[0] - p1[0]), e = p0[1] + (p1[1] - p0[1]) * k
      if (Math.abs(e) <= LISE_DEFAULTS.startLineHalf) { this.finished = true; this.finishTime = time; ev.push('finish') }
    }
    return ev
  }

  private cross(k: Crossing, ev: LiseEvent[]) {
    const e = this.seq[this.idx]
    if (e === undefined) return
    if (k === e) {
      this.idx++; this.legMin = Infinity; this.legMax = -Infinity
      if (k === 'OUT2' && !this.pole2Done) { this.pole2Done = true; ev.push('pole2') } else ev.push('progress')
      return
    }
    const prevWasX = this.idx > 0 && this.seq[this.idx - 1] === 'X'
    if (k === 'X' && e !== 'X' && prevWasX) {
      // iki direk arası art arda iki geçiş: bir direk dışarıdan değil içeriden alındı (dönüş direğe yakınsa)
      const near2 = this.legMax >= POLE2[0] - LISE_DEFAULTS.insideZoneM, near1 = this.legMin <= POLE1[0] + LISE_DEFAULTS.insideZoneM
      if (near1 || near2) {
        this.insideCount++; this.penalty += LISE_RULES.insidePenalty
        ev.push(this.insideCount >= 2 ? 'invalid' : 'inside')
        if (this.insideCount >= 2) this.invalid = true
      }
      this.legMin = Infinity; this.legMax = -Infinity
    }
  }

  /** Bitişten sonra yumuşak iniş: iki direk arasındaysa iniş sayılır. */
  touchdown(pos: V3): LiseEvent | null {
    if (!this.finished || this.landed) return null
    const ok = pos[0] >= POLE1[0] && pos[0] <= POLE2[0] && Math.abs(pos[1]) <= LISE_DEFAULTS.landHalfWidth
    if (ok) { this.landed = true; return 'landed' }
    return 'crash-ground-zone'
  }
}

// ------------------------------------------------------------------ Görev 2: hedefler ve yük

export type TargetKind = 'blue-square' | 'red-square' | 'blue-hex' | 'red-tri' | 'decoy-4' | 'decoy-2'
export interface Target {
  id: string
  kind: TargetKind
  color: 'blue' | 'red' | 'gray'
  /** Merkez (N, E), m. */ center: [number, number]
  /** Şekil ölçüsü (kenar), m. */ size: number
  /** Yerleştirme için çevrel yarıçap, m. */ radius: number
  /** Bu hedefe bırakılacak yükün rengi. */ payload: 'red' | 'blue' | null
}

/** Kategoriye göre hedef şablonları (şartname): lise 2×2 mavi kare + 1×1 kırmızı kare; uluslararası mavi altıgen (a=2) + kırmızı üçgen (a=1). */
function templates(cat: Category): Omit<Target, 'center'>[] {
  const sq = (s: number) => (s * Math.SQRT2) / 2
  if (cat === 'lise') {
    return [
      { id: 'A', kind: 'blue-square', color: 'blue', size: 2, radius: sq(2), payload: 'red' },
      { id: 'B', kind: 'red-square', color: 'red', size: 1, radius: sq(1), payload: 'blue' },
    ]
  }
  return [
    { id: 'A', kind: 'blue-hex', color: 'blue', size: 2, radius: 2, payload: 'red' },
    { id: 'B', kind: 'red-tri', color: 'red', size: 1, radius: 1 / Math.sqrt(3), payload: 'blue' },
    { id: 'D1', kind: 'decoy-4', color: 'gray', size: 4, radius: sq(4), payload: null },
    { id: 'D2', kind: 'decoy-2', color: 'gray', size: 2, radius: sq(2), payload: null },
  ]
}

/** Aynı tohum → aynı yerleşim. Hedefler 30×100 m alana sığar, birbirine en az 3 m boşlukla yerleşir. */
export function placeTargets(seed: number, cat: Category = 'lise'): Target[] {
  const r = rng(seed).u
  const out: Target[] = []
  for (const t of templates(cat)) {
    let placed = false
    for (let k = 0; k < 500 && !placed; k++) {
      const n = SCAN_N[0] + t.radius + 0.5 + r() * (SCAN_N[1] - SCAN_N[0] - 2 * t.radius - 1)
      const e = SCAN_E[0] + t.radius + 0.5 + r() * (SCAN_E[1] - SCAN_E[0] - 2 * t.radius - 1)
      if (out.every((o) => Math.hypot(o.center[0] - n, o.center[1] - e) >= o.radius + t.radius + 3)) { out.push({ ...t, center: [n, e] }); placed = true }
    }
    if (!placed) throw new Error('hedef yerleştirilemedi')
  }
  return out
}

/** Yük serbest kalınca balistik düşüş (sürtünmesiz, rüzgârsız): yatay hız korunur. */
export function payloadLanding(release: V3, vel: V3): { n: number; e: number; fallS: number } {
  const h = Math.max(0, -release[2])
  const fallS = Math.sqrt((2 * h) / G)
  return { n: release[0] + vel[0] * fallS, e: release[1] + vel[1] * fallS, fallS }
}

export const dropDistance = (land: { n: number; e: number }, t: Target) => Math.hypot(land.n - t.center[0], land.e - t.center[1])

export interface DropResult { payload: 'red' | 'blue'; target: Target; land: { n: number; e: number }; distance: number }

/** Yük rengine uygun hedefe (kırmızı yük → mavi hedef) olan mesafeyi hesaplar. */
export function resolveDrop(targets: readonly Target[], payload: 'red' | 'blue', release: V3, vel: V3): DropResult | null {
  const tg = targets.find((t) => t.payload === payload)
  if (!tg) return null
  const land = payloadLanding(release, vel)
  return { payload, target: tg, land, distance: dropDistance(land, tg) }
}

// ------------------------------------------------------------------ puan

export type AutonomyMode = 'full' | 'manual-takeoff-landing' | 'manual'
/** Otonomi katsayısı c: tam otonom 1, manuel kalkış/iniş 0,7, tam manuel 0,5 (yalnız Liseler Arası). Uluslararası'nda tam manuel yok → 0. */
export function autonomyC(mode: AutonomyMode, cat: Category): number {
  if (mode === 'full') return 1
  if (mode === 'manual-takeoff-landing') return 0.7
  return cat === 'lise' ? 0.5 : 0
}

/** Referans / değer oranı (≤ 1). Değer ≤ 0 ise tam puan. */
const ratio = (ref: number, v: number) => (v > 0 ? Math.min(1, ref / v) : 1)

export interface ScorePart { id: string; label: { tr: string; en: string }; points: number; max: number }
export interface ScoreResult { total: number; parts: ScorePart[]; c: number; penalty: number }
export interface TeamRef { vol: number; tHaz: number; w0: number }
/** Takım ve referans değerler eşit alınır (oran 1): simülatörde hacim, hazırlık süresi, ağırlık ölçülmez. */
export const NEUTRAL_TEAM: { team: TeamRef; ref: TeamRef } = { team: { vol: 1, tHaz: 1, w0: 1 }, ref: { vol: 1, tHaz: 1, w0: 1 } }

const part = (id: string, tr: string, en: string, points: number, max: number): ScorePart => ({ id, label: { tr, en }, points, max })

/** G1 = c·[6·Vol_min/Vol + 6·t_haz,min/t_haz + 6·W0,min/W0 + 12·t_uçuş,min/t_uçuş] − ceza. */
export function scoreG1(i: { c: number; flightS: number; penalty?: number; team?: TeamRef; ref?: TeamRef; refFlightS?: number }): ScoreResult {
  const team = i.team ?? NEUTRAL_TEAM.team, ref = i.ref ?? NEUTRAL_TEAM.ref, rf = i.refFlightS ?? LISE_DEFAULTS.refFlight1S
  const parts = [
    part('vol', 'Hacim', 'Volume', i.c * 6 * ratio(ref.vol, team.vol), i.c * 6),
    part('haz', 'Hazırlık süresi', 'Preparation time', i.c * 6 * ratio(ref.tHaz, team.tHaz), i.c * 6),
    part('w0', 'Ağırlık W0', 'Weight W0', i.c * 6 * ratio(ref.w0, team.w0), i.c * 6),
    part('flight', 'Uçuş süresi', 'Flight time', i.c * 12 * ratio(rf, i.flightS), i.c * 12),
  ]
  const penalty = i.penalty ?? 0
  return { total: Math.max(0, parts.reduce((a, x) => a + x.points, 0) - penalty), parts, c: i.c, penalty }
}

/**
 * G2 (döner kanat) = c·[4·Vol + 4·t_haz + 4·W0 + 20·Wyük/Wyük,max + 10·d1,min/d1 + 10·d2,min/d2 + 8·t_uçuş] (+10·(AY+BY) Uluslararası) − ceza.
 * d > 10 m ise o terim 0.
 */
export function scoreG2(i: {
  c: number; flightS: number; d1: number | null; d2: number | null; penalty?: number; team?: TeamRef; ref?: TeamRef
  payloadKg?: number; payloadMaxKg?: number; refFlightS?: number; refDistM?: number; pickPlace?: number
}): ScoreResult {
  const team = i.team ?? NEUTRAL_TEAM.team, ref = i.ref ?? NEUTRAL_TEAM.ref
  const rf = i.refFlightS ?? LISE_DEFAULTS.refFlight2S, rd = i.refDistM ?? LISE_DEFAULTS.refDropDistM
  const w = Math.min(1, (i.payloadKg ?? LISE_DEFAULTS.payloadKg) / (i.payloadMaxKg ?? LISE_DEFAULTS.payloadMaxKg))
  const dTerm = (d: number | null) => (d === null || d > LISE_RULES.farZeroM ? 0 : ratio(rd, d))
  const parts = [
    part('vol', 'Hacim', 'Volume', i.c * 4 * ratio(ref.vol, team.vol), i.c * 4),
    part('haz', 'Hazırlık süresi', 'Preparation time', i.c * 4 * ratio(ref.tHaz, team.tHaz), i.c * 4),
    part('w0', 'Ağırlık W0', 'Weight W0', i.c * 4 * ratio(ref.w0, team.w0), i.c * 4),
    part('payload', 'Yük kütlesi', 'Payload mass', i.c * 20 * w, i.c * 20),
    part('d1', 'Yük 1 mesafesi', 'Drop 1 distance', i.c * 10 * dTerm(i.d1), i.c * 10),
    part('d2', 'Yük 2 mesafesi', 'Drop 2 distance', i.c * 10 * dTerm(i.d2), i.c * 10),
    part('flight', 'Uçuş süresi', 'Flight time', i.c * 8 * ratio(rf, i.flightS), i.c * 8),
  ]
  if (i.pickPlace !== undefined) parts.push(part('pickplace', 'Yükü alıp diğer hedefe bırakma (Görev 3)', 'Pick up and re-drop (Task 3)', 10 * Math.min(2, i.pickPlace), 20))
  const penalty = i.penalty ?? 0
  return { total: Math.max(0, parts.reduce((a, x) => a + x.points, 0) - penalty), parts, c: i.c, penalty }
}
