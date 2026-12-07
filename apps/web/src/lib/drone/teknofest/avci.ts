// Savaşan İHA, Avcı Drone: hareket eden hedef uçak, bozuk GNSS beslemesi, FPV kamera izdüşümü (FOV 125°, 25° yukarı eğik),
// kilit kuralları (saf fonksiyon), kilit sayacı, puanlama ve elle uçuş görev durumu. DOM yok.
// Koordinatlar NED (kuzey N, doğu E, aşağı D). Ekran uzayı: normalize (0..1), x sağa, y aşağı.
import { DEG, rng } from '../physics'
import { p, type ParamDef, type V3 } from './common'
import type { ScorePart, ScoreResult } from './lise'

/** Şartnameden. */
export const AVCI_RULES = {
  missionS: 600, droneMassG: 1100, bodyDiameterMm: 311, cells: 6, fovDeg: 125, camTiltDeg: 25, maxAngleDeg: 60, latencyMs: 17,
  targetSpanM: 1.718,
  hitAreaX: 0.5, hitAreaY: 0.8, minCoverage: 0.05, boxContain: 0.9, boxMaxPx: 3, boxColor: '#FF0000',
  lockWindowS: 10, lockNeedS: 5, engageS: 3, frameTol: 0.05,
  altMinM: 10, altMaxM: 120,
  points: { lock: 400, hit: 500, cruise: 50, fastest: 300 }, penalty: { falseLock: 30, bounds: 200 },
} as const

/** Şartnamede olmayan; varsayılan. */
export const AVCI_DEFAULTS = {
  arenaM: 400, targetAltM: 40, targetSpeedMs: 8, routeRadiusM: 60, route: 'circle' as RouteKind,
  targetLengthM: 1.1, targetHeightM: 0.25,
  hitRadiusM: 1.0, frameRateHz: 30, aspect: 16 / 9, cruiseRegionM: 80, refTimeS: 240,
  coverageMetric: 'width' as 'width' | 'area',
  /** Kamera FOV'u yatay kabul edilir. */ fovIsHorizontal: true,
  startN: -170, startE: 0,
  gnss: { rateHz: 5, noiseM: 2, jumpPerMin: 4, jumpMinM: 20, jumpMaxM: 80, jumpHoldS: 2, lossPerMin: 3, lossMinS: 1, lossMaxS: 4 },
}

export const AVCI_PARAMS: ParamDef[] = [
  p('fov', 'Kamera görüş açısı', 'Camera FOV', AVCI_RULES.fovDeg, 'sartname', '°'),
  p('tilt', 'Kamera eğimi (yukarı)', 'Camera tilt (up)', AVCI_RULES.camTiltDeg, 'sartname', '°'),
  p('hit', 'Vuruş alanı (yatay × dikey)', 'Hit area (horizontal × vertical)', '%50 × %80', 'sartname'),
  p('cov', 'En az hedef kaplaması', 'Minimum target coverage', '%5', 'sartname'),
  p('contain', 'Kilit kutusunun hedefi içermesi', 'Lock box contains target', '≥ %90', 'sartname'),
  p('box', 'Kutu: kırmızı, en çok 3 piksel', 'Box: red, max 3 px', '#FF0000', 'sartname'),
  p('lockwin', 'Kilit: pencere / toplam süre', 'Lock: window / total time', '10 s / 5 s', 'sartname'),
  p('frameloss', 'Kare kaybı toleransı', 'Frame-loss tolerance', '%5', 'sartname'),
  p('engage', 'Angajman (aktif takip)', 'Engagement (active tracking)', AVCI_RULES.engageS, 'sartname', 's'),
  p('mission', 'Görev süresi', 'Mission time', AVCI_RULES.missionS, 'sartname', 's'),
  p('alt', 'İrtifa aralığı', 'Altitude band', '10–120', 'sartname', 'm'),
  p('points', 'Puan: kilit / vuruş / seyir / en hızlı', 'Points: lock / hit / cruise / fastest', '400 / 500 / 50 / 300', 'sartname'),
  p('pen', 'Ceza: hatalı kilit / sınır dışı', 'Penalty: false lock / out of bounds', '−30 / −200', 'sartname'),
  p('span', 'Hedef kanat açıklığı', 'Target wingspan', AVCI_RULES.targetSpanM, 'sartname', 'm'),
  p('arena', 'Alan (kare kenarı)', 'Arena (square side)', AVCI_DEFAULTS.arenaM, 'varsayilan', 'm'),
  p('tspeed', 'Hedef hızı', 'Target speed', AVCI_DEFAULTS.targetSpeedMs, 'varsayilan', 'm/s'),
  p('talt', 'Hedef irtifası', 'Target altitude', AVCI_DEFAULTS.targetAltM, 'varsayilan', 'm'),
  p('route', 'Hedef rotası (daire / sekiz), yarıçap', 'Target route (circle / eight), radius', `${AVCI_DEFAULTS.routeRadiusM}`, 'varsayilan', 'm'),
  p('tsize', 'Hedef gövde uzunluğu × yüksekliği', 'Target length × height', `${AVCI_DEFAULTS.targetLengthM} × ${AVCI_DEFAULTS.targetHeightM}`, 'varsayilan', 'm'),
  p('hitr', 'Vuruş yarıçapı', 'Hit radius', AVCI_DEFAULTS.hitRadiusM, 'varsayilan', 'm'),
  p('tiltdir', 'Kamera eğim yönü: yukarı (şartnamede belirsiz)', 'Camera tilt direction: up (unclear in the rulebook)', 'yukarı', 'varsayilan'),
  p('fovdir', 'FOV yatay kabul edilir (16:9)', 'FOV taken as horizontal (16:9)', 'yatay', 'varsayilan'),
  p('covmetric', 'Kaplama ölçütü: kutu genişliği / ekran genişliği', 'Coverage metric: box width / screen width', 'genişlik', 'varsayilan'),
  p('hitrule', 'Vuruş alanı: hedef merkezi alanın içinde', 'Hit area: target centre inside the area', 'merkez', 'varsayilan'),
  p('gnss', 'GNSS bozukluğu: sıçrama 20-80 m, kayıp 1-4 s, tohumlu', 'GNSS corruption: 20-80 m jumps, 1-4 s dropouts, seeded', 'bkz. kod', 'varsayilan'),
  p('refT', 'Referans "en hızlı" süre', 'Reference "fastest" time', AVCI_DEFAULTS.refTimeS, 'varsayilan', 's'),
  p('cruise', 'Seyir sayılması için hedef bölgeye yakınlık', 'Distance to the target region counted as cruise', AVCI_DEFAULTS.cruiseRegionM, 'varsayilan', 'm'),
]

// ------------------------------------------------------------------ hedef uçak rotası

export type RouteKind = 'circle' | 'eight'
export interface TargetCfg { route: RouteKind; radiusM: number; speedMs: number; altM: number; center?: [number, number] }
export interface TargetState { pos: V3; vel: V3; heading: number }
export const defaultTarget = (): TargetCfg => ({ route: AVCI_DEFAULTS.route, radiusM: AVCI_DEFAULTS.routeRadiusM, speedMs: AVCI_DEFAULTS.targetSpeedMs, altM: AVCI_DEFAULTS.targetAltM })

function routePoint(a: number, c: TargetCfg): [number, number] {
  const [cn, ce] = c.center ?? [0, 0], R = c.radiusM
  return c.route === 'circle' ? [cn + R * Math.cos(a), ce + R * Math.sin(a)] : [cn + R * Math.cos(a), ce + R * Math.sin(a) * Math.cos(a) * 1.4]
}

/** t anındaki hedef: sabit açısal hızla (v/R) daire ya da Gerono sekizi. */
export function targetState(t: number, c: TargetCfg = defaultTarget()): TargetState {
  const w = c.speedMs / c.radiusM, a = w * t, e = 1e-4
  const [n, e0] = routePoint(a, c), [n2, e2] = routePoint(a + e, c)
  const vn = ((n2 - n) / e) * w, ve = ((e2 - e0) / e) * w
  return { pos: [n, e0, -c.altM], vel: [vn, ve, 0], heading: Math.atan2(ve, vn) }
}

// ------------------------------------------------------------------ bozuk GNSS beslemesi

export type GnssCfg = typeof AVCI_DEFAULTS.gnss
export interface GnssReading { fix: boolean; pos: V3 | null; /** Gerçek konuma hata, m (fix yoksa null; gösterge/test). */ err: number | null }

/** Tohumlu, zamanın saf fonksiyonu olan bozuk GNSS: Gauss gürültüsü + zaman zaman sıçrama + kayıp pencereleri. */
export class GnssFeed {
  private jumps: Array<{ t0: number; t1: number; off: V3 }> = []
  private losses: Array<{ t0: number; t1: number }> = []
  constructor(readonly seed: number, readonly horizonS = AVCI_RULES.missionS + 60, readonly cfg: GnssCfg = AVCI_DEFAULTS.gnss) {
    const r = rng(seed ^ 0x9e3779b1).u
    const exp = (perMin: number) => -Math.log(1 - r()) * (60 / perMin)
    for (let t = exp(cfg.jumpPerMin); t < horizonS; t += exp(cfg.jumpPerMin)) {
      const m = cfg.jumpMinM + r() * (cfg.jumpMaxM - cfg.jumpMinM), a = r() * 2 * Math.PI
      this.jumps.push({ t0: t, t1: t + cfg.jumpHoldS * (0.5 + r()), off: [m * Math.cos(a), m * Math.sin(a), (r() - 0.5) * 20] })
    }
    for (let t = exp(cfg.lossPerMin); t < horizonS; t += exp(cfg.lossPerMin)) {
      const d = cfg.lossMinS + r() * (cfg.lossMaxS - cfg.lossMinS)
      this.losses.push({ t0: t, t1: t + d })
    }
  }
  private noise(k: number): V3 {
    const r = rng((this.seed * 2654435761 + k * 40503) >>> 0).u
    const g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
    return [g() * this.cfg.noiseM, g() * this.cfg.noiseM, g() * this.cfg.noiseM * 1.5]
  }
  isLost(t: number) { return this.losses.some((l) => t >= l.t0 && t < l.t1) }
  /** t anında son GNSS örneği (cfg.rateHz örnekleme-tutma); truth(t) gerçek hedef konumu. */
  read(t: number, truth: (t: number) => V3): GnssReading {
    const k = Math.floor(t * this.cfg.rateHz), ts = k / this.cfg.rateHz
    if (this.isLost(ts)) return { fix: false, pos: null, err: null }
    const tr = truth(ts), nz = this.noise(k)
    const off: V3 = [0, 0, 0]
    for (const j of this.jumps) if (ts >= j.t0 && ts < j.t1) { off[0] += j.off[0]; off[1] += j.off[1]; off[2] += j.off[2] }
    const pos: V3 = [tr[0] + nz[0] + off[0], tr[1] + nz[1] + off[1], tr[2] + nz[2] + off[2]]
    return { fix: true, pos, err: Math.hypot(pos[0] - tr[0], pos[1] - tr[1], pos[2] - tr[2]) }
  }
}

// ------------------------------------------------------------------ kamera izdüşümü

export interface CamCfg { fovDeg: number; tiltDeg: number; aspect: number }
export const defaultCam = (): CamCfg => ({ fovDeg: AVCI_RULES.fovDeg, tiltDeg: AVCI_RULES.camTiltDeg, aspect: AVCI_DEFAULTS.aspect })
export interface Box { x0: number; y0: number; x1: number; y1: number }

/** Gövde → dünya dönüş matrisi (ZYX Euler, satır sıralı). */
export function bodyToWorld([φ, θ, ψ]: V3): number[][] {
  const cφ = Math.cos(φ), sφ = Math.sin(φ), cθ = Math.cos(θ), sθ = Math.sin(θ), cψ = Math.cos(ψ), sψ = Math.sin(ψ)
  return [
    [cψ * cθ, cψ * sθ * sφ - sψ * cφ, cψ * sθ * cφ + sψ * sφ],
    [sψ * cθ, sψ * sθ * sφ + cψ * cφ, sψ * sθ * cφ - cψ * sφ],
    [-sθ, cθ * sφ, cθ * cφ],
  ]
}

/** Dünya noktası → kamera ekseni (xc sağ, yc aşağı, zc ileri). Kamera gövdeye göre yukarı eğik. */
function toCam(camPos: V3, att: V3, tiltDeg: number, w: V3): V3 {
  const R = bodyToWorld(att)
  const d = [w[0] - camPos[0], w[1] - camPos[1], w[2] - camPos[2]]
  const b: V3 = [R[0][0] * d[0] + R[1][0] * d[1] + R[2][0] * d[2], R[0][1] * d[0] + R[1][1] * d[1] + R[2][1] * d[2], R[0][2] * d[0] + R[1][2] * d[1] + R[2][2] * d[2]]
  const ta = tiltDeg * DEG, c = Math.cos(ta), s = Math.sin(ta)
  // kamera ileri = [cos, 0, -sin] (yukarı), sağ = [0, 1, 0], aşağı = [sin, 0, cos]
  return [b[1], s * b[0] + c * b[2], c * b[0] - s * b[2]]
}

/** Yatay FOV'dan dikey yarı-tanjant. */
export const tanHalf = (cam: CamCfg) => ({ h: Math.tan((cam.fovDeg * DEG) / 2), v: Math.tan((cam.fovDeg * DEG) / 2) / cam.aspect })

/** Dünya noktasının normalize ekran konumu; kameranın arkasındaysa null. */
export function worldToScreen(camPos: V3, att: V3, cam: CamCfg, w: V3): { x: number; y: number } | null {
  const c = toCam(camPos, att, cam.tiltDeg, w), th = tanHalf(cam)
  if (c[2] <= 1e-3) return null
  return { x: 0.5 + 0.5 * (c[0] / (c[2] * th.h)), y: 0.5 + 0.5 * (c[1] / (c[2] * th.v)) }
}

/** Hedef gövde kutusunun (kanat açıklığı × uzunluk × yükseklik) köşeleri, dünya NED. */
export function targetCorners(t: { pos: V3; heading: number }, o: { span?: number; length?: number; height?: number } = {}): V3[] {
  const hs = (o.span ?? AVCI_RULES.targetSpanM) / 2, hl = (o.length ?? AVCI_DEFAULTS.targetLengthM) / 2, hh = (o.height ?? AVCI_DEFAULTS.targetHeightM) / 2
  const fN = Math.cos(t.heading), fE = Math.sin(t.heading), rN = -fE, rE = fN
  const out: V3[] = []
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
    out.push([t.pos[0] + a * hl * fN + b * hs * rN, t.pos[1] + a * hl * fE + b * hs * rE, t.pos[2] + c * hh])
  }
  return out
}

const EDGES: Array<[number, number]> = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]

/**
 * Hedefin ekran uzayı sınır kutusu (0..1'e kırpılmış); görünmüyorsa null. Yakın düzlemin arkasındaki kenarlar kırpılır.
 */
export function targetScreenBox(camPos: V3, att: V3, cam: CamCfg, target: { pos: V3; heading: number }, o: Parameters<typeof targetCorners>[1] = {}): Box | null {
  const cs = targetCorners(target, o).map((w) => toCam(camPos, att, cam.tiltDeg, w)), th = tanHalf(cam), near = 0.05
  const pts: Array<[number, number]> = []
  const proj = (c: V3): [number, number] => [0.5 + 0.5 * (c[0] / (c[2] * th.h)), 0.5 + 0.5 * (c[1] / (c[2] * th.v))]
  for (const [i, j] of EDGES) {
    let a = cs[i], b = cs[j]
    if (a[2] < near && b[2] < near) continue
    if (a[2] < near) { const k = (near - a[2]) / (b[2] - a[2]); a = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, near] }
    else if (b[2] < near) { const k = (near - b[2]) / (a[2] - b[2]); b = [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k, near] }
    pts.push(proj(a), proj(b))
  }
  if (!pts.length) return null
  const x0 = Math.min(...pts.map((q) => q[0])), x1 = Math.max(...pts.map((q) => q[0]))
  const y0 = Math.min(...pts.map((q) => q[1])), y1 = Math.max(...pts.map((q) => q[1]))
  if (x1 < 0 || x0 > 1 || y1 < 0 || y0 > 1) return null
  return { x0: Math.max(0, x0), y0: Math.max(0, y0), x1: Math.min(1, x1), y1: Math.min(1, y1) }
}

// ------------------------------------------------------------------ kilit kuralları (saf)

export interface LockBox extends Box { /** Çizgi kalınlığı, piksel. */ borderPx?: number; /** Çizgi rengi. */ color?: string }
const w = (b: Box) => b.x1 - b.x0, h = (b: Box) => b.y1 - b.y0
const area = (b: Box) => Math.max(0, w(b)) * Math.max(0, h(b))
const inter = (a: Box, b: Box) => area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) })

/** Vuruş alanı: ekranın ortadaki %50 (yatay) × %80 (dikey). */
export const HIT_AREA: Box = { x0: 0.5 - AVCI_RULES.hitAreaX / 2, x1: 0.5 + AVCI_RULES.hitAreaX / 2, y0: 0.5 - AVCI_RULES.hitAreaY / 2, y1: 0.5 + AVCI_RULES.hitAreaY / 2 }

/** Hedef kutusundan, kilit kutusu üreticisinin (ideal dedektör) çıkışı: her kenarda %10 pay. */
export function idealLockBox(t: Box, margin = 0.1): LockBox {
  const mx = w(t) * margin, my = h(t) * margin
  return { x0: t.x0 - mx, x1: t.x1 + mx, y0: t.y0 - my, y1: t.y1 + my, borderPx: 2, color: AVCI_RULES.boxColor }
}

export interface FrameCheck { valid: boolean; inHitArea: boolean; coverage: number; coverageOk: boolean; contain: number; containOk: boolean; centerOk: boolean; styleOk: boolean }

/**
 * Bir karenin kilit için geçerli olması: hedef merkezi vuruş alanında; kaplama ≥ %5; kilit kutusu hedefin ≥ %90'ını içerir;
 * kutu merkezi hedef merkezinden yarım kutudan fazla sapmaz; kutu kırmızı ve ≤ 3 piksel. Hepsi ekran uzayı kutusundan.
 */
export function checkFrame(target: Box | null, lock: LockBox | null, metric: 'width' | 'area' = AVCI_DEFAULTS.coverageMetric): FrameCheck {
  const bad: FrameCheck = { valid: false, inHitArea: false, coverage: 0, coverageOk: false, contain: 0, containOk: false, centerOk: false, styleOk: false }
  if (!target || area(target) <= 0) return bad
  const tcx = (target.x0 + target.x1) / 2, tcy = (target.y0 + target.y1) / 2
  const inHitArea = tcx >= HIT_AREA.x0 && tcx <= HIT_AREA.x1 && tcy >= HIT_AREA.y0 && tcy <= HIT_AREA.y1
  const coverage = metric === 'width' ? w(target) : area(target)
  const coverageOk = coverage >= AVCI_RULES.minCoverage
  const res = { ...bad, inHitArea, coverage, coverageOk }
  if (!lock) return res
  const contain = inter(target, lock) / area(target)
  const lcx = (lock.x0 + lock.x1) / 2, lcy = (lock.y0 + lock.y1) / 2
  const centerOk = Math.abs(lcx - tcx) <= w(lock) / 2 && Math.abs(lcy - tcy) <= h(lock) / 2
  const styleOk = (lock.borderPx === undefined || lock.borderPx <= AVCI_RULES.boxMaxPx) && (lock.color === undefined || lock.color.toUpperCase() === AVCI_RULES.boxColor)
  const containOk = contain >= AVCI_RULES.boxContain
  return { ...res, contain, containOk, centerOk, styleOk, valid: inHitArea && coverageOk && containOk && centerOk && styleOk }
}

/**
 * Kilit sayacı: son 10 s'lik pencerede (sabit kare hızıyla) toplam 5 s geçerli kare. %5 kare kaybı toleransı: pencerede
 * toplam karenin %5'ine kadar tek karelik kayıplar (iki geçerli kare arası) geçerli sayılır. Bir kez sağlanan kilit kalıcıdır.
 */
export class LockTracker {
  private frames: boolean[] = []
  achievedAt: number | null = null
  falseLocks = 0
  private claimed = false
  private n = 0
  constructor(readonly frameDt = 1 / AVCI_DEFAULTS.frameRateHz, readonly windowS = AVCI_RULES.lockWindowS, readonly needS = AVCI_RULES.lockNeedS, readonly tol = AVCI_RULES.frameTol) {}

  get windowFrames() { return Math.round(this.windowS / this.frameDt) }
  /** Penceredeki etkin geçerli kare süresi, s (tolerans dahil). */
  get validSeconds() {
    const f = this.frames, N = this.windowFrames
    let valid = 0, bridge = 0
    for (let i = 0; i < f.length; i++) {
      if (f[i]) valid++
      else if (i > 0 && i < f.length - 1 && f[i - 1] && f[i + 1]) bridge++
    }
    return (valid + Math.min(bridge, Math.floor(this.tol * N))) * this.frameDt
  }
  reset() { this.frames = []; this.achievedAt = null; this.falseLocks = 0; this.claimed = false; this.n = 0 }

  /** Bir kare ekler; `claim`: algoritma kilit ilan ediyor (geçersiz karede ilan → hatalı kilit). Kilit sağlandıysa true. */
  push(valid: boolean, claim = false): boolean {
    this.n++
    this.frames.push(valid)
    if (this.frames.length > this.windowFrames) this.frames.shift()
    if (claim && !this.claimed && !valid) this.falseLocks++
    this.claimed = claim
    if (this.achievedAt === null && this.validSeconds >= this.needS - 1e-9) this.achievedAt = this.n * this.frameDt
    return this.achievedAt !== null
  }
}

// ------------------------------------------------------------------ puan

export interface AvciScoreIn { lockAchieved: boolean; hit: boolean; cruiseDone: boolean; hitTimeS: number | null; falseLocks: number; boundsViolations: number; refTimeS?: number }
const part = (id: string, tr: string, en: string, points: number, max: number): ScorePart => ({ id, label: { tr, en }, points, max })

/** Otonom kilit 400, vuruş 500 (kilit şartıyla), otonom seyir 50, en hızlı 300 (referans süreye göre); hatalı kilit −30, sınır dışı −200. */
export function scoreAvci(i: AvciScoreIn): ScoreResult {
  const P = AVCI_RULES.points, ref = i.refTimeS ?? AVCI_DEFAULTS.refTimeS
  const hit = i.hit && i.lockAchieved
  const parts = [
    part('cruise', 'Otonom seyir', 'Autonomous cruise', i.cruiseDone ? P.cruise : 0, P.cruise),
    part('lock', 'Otonom kilitlenme', 'Autonomous lock', i.lockAchieved ? P.lock : 0, P.lock),
    part('hit', 'Vuruş', 'Hit', hit ? P.hit : 0, P.hit),
    part('fastest', 'En hızlı (referansa göre)', 'Fastest (vs. reference)', hit && i.hitTimeS ? P.fastest * Math.min(1, ref / i.hitTimeS) : 0, P.fastest),
  ]
  const penalty = i.falseLocks * AVCI_RULES.penalty.falseLock + i.boundsViolations * AVCI_RULES.penalty.bounds
  return { total: Math.max(0, parts.reduce((a, x) => a + x.points, 0) - penalty), parts, c: 1, penalty }
}

// ------------------------------------------------------------------ elle uçuş görevi

export type AvciEvent = 'cruise' | 'lock' | 'hit' | 'crash-target' | 'bounds' | 'timeout'

/** Avcı Drone görev durumu: hedef, GNSS, kilit sayacı ve sınır denetimi. Fizik dışarıda (TkSim); bu sınıf her adımda konumu okur. */
export class AvciMission {
  readonly cfg: TargetCfg
  gnss: GnssFeed
  tracker = new LockTracker()
  cam = defaultCam()
  lockAchieved = false
  hit = false
  hitTime: number | null = null
  cruiseDone = false
  boundsViolations = 0
  timedOut = false
  /** Son karenin değerlendirmesi (HUD). */ lastBox: Box | null = null
  lastLock: LockBox | null = null
  lastCheck: FrameCheck | null = null
  private acc = 0
  private armed = false
  private oob = false

  constructor(readonly seed = 1, cfg: Partial<TargetCfg> = {}) {
    this.cfg = { ...defaultTarget(), ...cfg }
    this.gnss = new GnssFeed(seed)
  }

  reset() {
    this.tracker.reset(); this.lockAchieved = false; this.hit = false; this.hitTime = null; this.cruiseDone = false; this.boundsViolations = 0
    this.timedOut = false; this.lastBox = null; this.lastLock = null; this.lastCheck = null; this.acc = 0; this.armed = false; this.oob = false
  }
  target(t: number) { return targetState(t, this.cfg) }
  gnssAt(t: number) { return this.gnss.read(t, (s) => targetState(s, this.cfg).pos) }
  /** Kilit için gereken kalan geçerli süre, s. */
  get lockSeconds() { return this.tracker.validSeconds }
  score(): ScoreResult {
    return scoreAvci({ lockAchieved: this.lockAchieved, hit: this.hit, cruiseDone: this.cruiseDone, hitTimeS: this.hitTime, falseLocks: this.tracker.falseLocks, boundsViolations: this.boundsViolations })
  }

  step(c: { pos: V3; att: V3; time: number; dt: number }): AvciEvent[] {
    const ev: AvciEvent[] = []
    if (this.hit || this.timedOut) return ev
    if (c.time > AVCI_RULES.missionS) { this.timedOut = true; return ['timeout'] }
    const alt = -c.pos[2], half = AVCI_DEFAULTS.arenaM / 2
    if (alt >= AVCI_RULES.altMinM) this.armed = true
    const out = Math.abs(c.pos[0]) > half || Math.abs(c.pos[1]) > half || alt > AVCI_RULES.altMaxM || (this.armed && alt > 0.3 && alt < AVCI_RULES.altMinM)
    if (out && !this.oob) { this.boundsViolations++; ev.push('bounds') }
    this.oob = out

    const tg = this.target(c.time)
    const [cn, ce] = this.cfg.center ?? [0, 0]
    if (!this.cruiseDone && alt >= AVCI_RULES.altMinM && Math.hypot(c.pos[0] - cn, c.pos[1] - ce) <= this.cfg.radiusM + AVCI_DEFAULTS.cruiseRegionM) { this.cruiseDone = true; ev.push('cruise') }

    const dist = Math.hypot(c.pos[0] - tg.pos[0], c.pos[1] - tg.pos[1], c.pos[2] - tg.pos[2])
    if (dist <= AVCI_DEFAULTS.hitRadiusM) {
      if (this.lockAchieved) { this.hit = true; this.hitTime = c.time; ev.push('hit') } else ev.push('crash-target')
      return ev
    }

    this.acc += c.dt
    const fdt = this.tracker.frameDt
    while (this.acc >= fdt) {
      this.acc -= fdt
      const box = targetScreenBox(c.pos, c.att, this.cam, tg)
      const lock = box ? idealLockBox(box) : null
      const chk = checkFrame(box, lock)
      this.lastBox = box; this.lastLock = lock; this.lastCheck = chk
      const was = this.lockAchieved
      this.lockAchieved = this.tracker.push(chk.valid)
      if (!was && this.lockAchieved) ev.push('lock')
    }
    return ev
  }
}
