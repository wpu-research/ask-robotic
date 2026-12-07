// Sürü İHA (üniversite, ≥3 multikopter): formasyon modeli (okbaşı / çizgi / V, 5 m aralık), QR graf görevi, 10 m alt sınır, puanlama.
// Bu bir görev simülatörüdür: her drone, formasyon yuvasını izleyen ivme/hız sınırlı bir nokta kütledir (kinematik model);
// dağıtık haberleşme ve rüzgâr modellenmez. Python `macx_swarm` modülü SwarmSim.api() işlevlerini çağırır (öğrencinin kodu yönetir).
// Koordinatlar ENU (x doğu, y kuzey, z yukarı, m) — macx_drone ile aynı. Yönelim ψ: kuzeyden saat yönünde, derece.
import { DroneError } from '../pyodide/bridge'
import { p, type ParamDef } from './common'

export type FormationId = 'arrow' | 'line' | 'v'
export type AreaColor = 'red' | 'blue'

/**
 * Şartname: TEKNOFEST 2026 Sürü İHA Yarışma Şartnamesi V2 (V1.2, 15.06.2026), Bölüm 5.1 ve Tablo 4-5.
 * Aralık (5 m), başlangıç irtifası (15 m) ve 5-30 m irtifa bandı şartnamede ÖRNEK değerdir; QR içeriği belirler.
 */
export const SWARM_RULES = {
  minDrones: 3, spacingM: 5, startAltM: 15, altFloorM: 10, cmdAltMinM: 5, cmdAltMaxM: 30, qrSizeM: 1.5, areaRadiusM: 1,
  /** Renkli alan merkezinden iniş toleransı (şartname 5.1: 2,5 m). */ landTolM: 2.5,
  pointsG1: 250, pointsG2: 150, detachPoints: 30, attachPoints: 20, collisionPenalty: 20, altitudePenalty: 20,
  /** Tablo 5: görev adedi başına puan. */ formationPoints: 15, rotationPoints: 5, navigationPoints: 5, maneuverPoints: 15, altitudePoints: 5,
  /** Tablo 5/6: İHA düşmesi. */ crashPenalty: 20,
  /** Tablo 5: QR mesajı yer istasyonunda en az bir kez görüntülenmedi. */ qrDisplayPenalty: 20,
  /** Tablo 5: yer istasyonu bağlantısı kesilmemesi. */ linkPenalty: 50,
  /** Tablo 5/6: osilasyon ve formasyon bütünlüğü cezası aralığı −(1-15). */ softPenaltyMin: 1, softPenaltyMax: 15,
  /** Tablo 7: görev bazlı en az aktif İHA. */ minActive: { formation: 3, maneuver: 3, rotation: 3, navigation: 2, member: 2, altitude: 2 },
  /** Tablo 6 (Görev 2 toplamları). */ g2: { takeoff: 10, formationChange: 30, movement: 40, maneuver: 60, landing: 10 },
} as const

/** Şartnamede olmayan; varsayılan. */
export const SWARM_DEFAULTS = {
  cruiseMs: 3, vMaxMs: 5, aMaxMs2: 3, kp: 1.5, yawRateDps: 30, climbMs: 2, blendS: 3, dt: 0.05, travelLiftM: 3,
  /** QR'da `w` yoksa görevler arası bekleme (örnek QR'larda 4 s). */ qrWaitS: 4, /** Pitch/roll eğilme hızı. */ tiltRateDps: 10,
  /** Osilasyon sezgisi: |yuva hatası| eşiği, pencere, en az yön değişimi (şartname tanımlamaz). */ oscErrM: 0.4, oscWindowS: 10, oscReversals: 6,
  /** Formasyon bütünlüğü sezgisi: yuva hatası > bu değer (m) bu kadar saniye sürerse (şartname tanımlamaz). */ integrityErrM: 4, integrityHoldS: 3,
  /** Görev 2: 3 İHA'dan 2'ye düştükten sonra alınan puanın çarpanı (şartname 'eksik puanlama' der, oranı vermez). */ g2ReducedFactor: 0.5,
  qrReadRadiusM: 3, qrReadMaxAltM: 30, collisionM: 1, joinTolM: 1, homeTolM: 5, maxSimTimeS: 600,
  /** Okbaşı: kanat açısı (geriye eksenden). */ arrowDeg: 30, /** V: kanat açısı. */ vDeg: 60,
}

export const SWARM_PARAMS: ParamDef[] = [
  p('n', 'İHA sayısı', 'Number of UAVs', '≥ 3', 'sartname'),
  p('spacing', 'Formasyon aralığı (örnek; QR belirler)', 'Formation spacing (example; the QR sets it)', SWARM_RULES.spacingM, 'sartname', 'm'),
  p('start', 'Başlangıç irtifası (örnek)', 'Start altitude (example)', SWARM_RULES.startAltM, 'sartname', 'm'),
  p('floor', 'Alt irtifa sınırı', 'Altitude floor', SWARM_RULES.altFloorM, 'sartname', 'm'),
  p('qr', 'QR boyutu', 'QR size', `${SWARM_RULES.qrSizeM} × ${SWARM_RULES.qrSizeM}`, 'sartname', 'm'),
  p('alt', 'Komutlu irtifa aralığı (örnek)', 'Commanded altitude band (example)', '5–30', 'sartname', 'm'),
  p('area', 'Renkli alan yarıçapı', 'Coloured area radius', SWARM_RULES.areaRadiusM, 'sartname', 'm'),
  p('land', 'İniş toleransı (alan merkezinden)', 'Landing tolerance (from area centre)', SWARM_RULES.landTolM, 'sartname', 'm'),
  p('points', 'Puan: G1 / G2', 'Points: T1 / T2', '250 / 150', 'sartname'),
  p('unit', 'Formasyon / manevra / rotasyon / navigasyon / irtifa (görev adedi başına)', 'Formation / manoeuvre / rotation / navigation / altitude (per task)', '15 / 15 / 5 / 5 / 5', 'sartname', 'puan'),
  p('dd', 'Birey çıkarma / ekleme', 'Detach / attach', '30 / 20', 'sartname', 'puan'),
  p('pen', 'Ceza: çarpışma / İHA düşmesi / irtifa ihlali', 'Penalty: collision / UAV crash / altitude violation', '−20 / −20 / −20', 'sartname'),
  p('pen2', 'Ceza: QR yer istasyonunda görülmedi / yer istasyonu bağlantısı kesilmemesi', 'Penalty: QR never shown at the ground station / ground-station link not cut', '−20 / −50', 'sartname'),
  p('pen3', 'Ceza: osilasyon / formasyon bütünlüğü (şiddete göre)', 'Penalty: oscillation / formation integrity (by severity)', '−(1-15) / −(1-15)', 'sartname'),
  p('tab7', 'Tablo 7: en az aktif İHA (formasyon, manevra, rotasyon / navigasyon, birey ekleme-çıkarma, irtifa)', 'Table 7: minimum active UAVs (formation, manoeuvre, rotation / navigation, detach-attach, altitude)', '3 / 2', 'sartname'),
  p('g2', 'Görev 2 puanı: kalkış / formasyon değişimi / hareket modu / manevra modu / iniş', 'Task 2 points: takeoff / formation change / movement mode / manoeuvre mode / landing', '10 / 30 / 40 / 60 / 10', 'sartname'),
  p('graph', 'QR1…QR5 graf yerleşimi ve komutları', 'QR1…QR5 graph layout and commands', '5 QR', 'varsayilan'),
  p('shape', 'Formasyon geometrisi: okbaşı 30°, V 60° (5 m komşu aralığı)', 'Formation geometry: arrow 30°, V 60° (5 m neighbour spacing)', '30° / 60°', 'varsayilan'),
  p('model', 'İHA modeli: ivme ≤ 3 m/s², hız ≤ 5 m/s (kinematik)', 'UAV model: accel ≤ 3 m/s², speed ≤ 5 m/s (kinematic)', 'kinematik', 'varsayilan'),
  p('cruise', 'Formasyon seyir hızı', 'Formation cruise speed', SWARM_DEFAULTS.cruiseMs, 'varsayilan', 'm/s'),
  p('read', 'QR okuma yarıçapı', 'QR read radius', SWARM_DEFAULTS.qrReadRadiusM, 'varsayilan', 'm'),
  p('coll', 'Çarpışma mesafesi', 'Collision distance', SWARM_DEFAULTS.collisionM, 'varsayilan', 'm'),
  p('tilt', 'Pitch/roll eğilme hızı', 'Pitch/roll tilt rate', SWARM_DEFAULTS.tiltRateDps, 'varsayilan', '°/s'),
  p('osc', 'Osilasyon sezgisi: yuva hatası yön değişimi (şartname ölçüt vermez)', 'Oscillation heuristic: slot-error reversals (the rulebook gives no criterion)', `≥ ${SWARM_DEFAULTS.oscReversals} / ${SWARM_DEFAULTS.oscWindowS} s`, 'varsayilan'),
  p('integ', 'Formasyon bütünlüğü sezgisi: yuva hatası (şartname ölçüt vermez)', 'Formation integrity heuristic: slot error (the rulebook gives no criterion)', `> ${SWARM_DEFAULTS.integrityErrM} m, ${SWARM_DEFAULTS.integrityHoldS} s`, 'varsayilan'),
  p('g2split', 'Görev 2: puanın direktiflere bölünmesi ve 2 İHA\'ya düşünce çarpan', 'Task 2: split of points across directives and the factor after dropping to 2 UAVs', `×${SWARM_DEFAULTS.g2ReducedFactor}`, 'varsayilan'),
  p('home', 'Eve dönüş toleransı', 'Return-home tolerance', SWARM_DEFAULTS.homeTolM, 'varsayilan', 'm'),
]

export interface QrCmd {
  id: number
  formation?: FormationId
  altitude?: number
  detach?: { drone: number; color: AreaColor }
  attach?: { drone: number }
  /** Formasyon komşu aralığı, m (QR'daki ["frm","v",8] üçüncü alanı). */ spacing?: number
  /** Manevra ["mnv", pitch, roll], derece (pitch + burun yukarı, roll + sağa yatış). */ maneuver?: { pitch: number; roll: number }
  /** Görevler arası bekleme, s (QR'daki `w`). */ w: number
  /** Sıradaki QR numarası; 0 = eve dön. */ next: number
}
export interface QrNode { pos: [number, number]; cmd: QrCmd }

/**
 * Varsayılan QR grafı (şartnamede yok; QR içeriği biçimi QR veri formatı PDF'indeki gibidir): 5 QR, 2 birey çıkarma + 2 ekleme,
 * 4 formasyon (komşu aralığı QR'da), 2 pitch/roll manevrası, 3 irtifa değişimi, w = 4 s.
 * Tablo 5 ağırlıklarıyla tavan 250'dir (G1_GRAPH_MAX); yarışmada her takımın grafı farklı olabilir.
 */
export const QR_GRAPH: Record<number, QrNode> = {
  1: { pos: [0, 30], cmd: { id: 1, w: 4, formation: 'v', spacing: 8, maneuver: { pitch: 0, roll: 10 }, altitude: 20, next: 2 } },
  2: { pos: [40, 60], cmd: { id: 2, w: 4, detach: { drone: 3, color: 'red' }, next: 3 } },
  3: { pos: [80, 30], cmd: { id: 3, w: 4, formation: 'line', spacing: 6, maneuver: { pitch: 0, roll: -10 }, altitude: 18, attach: { drone: 3 }, next: 4 } },
  4: { pos: [80, -10], cmd: { id: 4, w: 4, formation: 'arrow', spacing: 6, detach: { drone: 2, color: 'blue' }, next: 5 } },
  5: { pos: [40, -10], cmd: { id: 5, w: 4, formation: 'v', spacing: 7, attach: { drone: 2 }, next: 0 } },
}
/** Bu grafta alınabilecek en çok G1 puanı (Tablo 5 ağırlıklarıyla). */
export const G1_GRAPH_MAX = Object.values(QR_GRAPH).reduce((a, { cmd: c }) => a
  + SWARM_RULES.navigationPoints + SWARM_RULES.rotationPoints
  + (c.formation ? SWARM_RULES.formationPoints : 0) + (c.maneuver ? SWARM_RULES.maneuverPoints : 0) + (c.altitude !== undefined ? SWARM_RULES.altitudePoints : 0)
  + (c.detach ? SWARM_RULES.detachPoints : 0) + (c.attach ? SWARM_RULES.attachPoints : 0), 0)

const FRM_CODE: Record<FormationId, string> = { arrow: 'ok', v: 'v', line: 'l' }
/** QR veri formatındaki ham görev dizisi: ["frm","v",8], ["mnv",pitch,roll], ["alt",z], ["leav",id,"r"|"b"]. Birey ekleme QR'da komut değildir (şartname: sonraki QR'da kendiliğinden katılır). */
export function qrCommands(c: QrCmd): Array<Array<string | number>> {
  const out: Array<Array<string | number>> = []
  if (c.formation) out.push(c.spacing !== undefined ? ['frm', FRM_CODE[c.formation], c.spacing] : ['frm', FRM_CODE[c.formation]])
  if (c.maneuver) out.push(['mnv', c.maneuver.pitch, c.maneuver.roll])
  if (c.altitude !== undefined) out.push(['alt', c.altitude])
  if (c.detach) out.push(['leav', c.detach.drone, c.detach.color === 'red' ? 'r' : 'b'])
  return out
}
export const AREAS: Record<AreaColor, [number, number]> = { red: [40, 82], blue: [102, -10] }
export const HOME: [number, number] = [0, 0]

/** Formasyon yuvası: (ileri f, sağ r) m, sıra k = 0..m-1 (0 = lider/merkez). */
export function slotOffset(f: FormationId, k: number, m: number, spacing: number = SWARM_RULES.spacingM): [number, number] {
  const s = spacing
  if (f === 'line') return [0, (k - (m - 1) / 2) * s]
  const a = (f === 'arrow' ? SWARM_DEFAULTS.arrowDeg : SWARM_DEFAULTS.vDeg) * Math.PI / 180
  if (k === 0) return [0, 0]
  const j = Math.ceil(k / 2), side = k % 2 === 1 ? -1 : 1
  return [-j * s * Math.cos(a), side * j * s * Math.sin(a)]
}

export type DroneState = 'formation' | 'to-area' | 'landed' | 'rejoining' | 'crashed'
export interface SwarmDrone { id: number; pos: [number, number, number]; vel: [number, number, number]; state: DroneState; area?: AreaColor; joined: boolean }
export interface SwarmLogEvent { t: number; type: string; detail?: string }
export interface SwarmPenalty { id: string; label: { tr: string; en: string }; points: number }
export interface SwarmScore { total: number; g1: number; penalty: number; penalties: SwarmPenalty[]; parts: Array<{ id: string; label: { tr: string; en: string }; points: number; max: number }>; credits: string[] }

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`)

export interface SwarmOpts {
  /** Yerde başla (Görev 2). */ onGround?: boolean
  /** Hakemin yer istasyonu bağlantısını keseceği an, s. */ linkCutAt?: number
  /** Planlı arıza: İHA belirtilen anda düşer (Tablo 7 / 2 İHA senaryosu). */ crashes?: Array<{ drone: number; t: number }>
}

export class SwarmSim {
  t = 0
  readonly n: number
  drones: SwarmDrone[]
  /** Formasyon merkezi (lider yuvası), ENU. */ cx = HOME[0]
  cy = HOME[1]
  alt: number = SWARM_RULES.startAltM
  /** Yönelim ψ, rad (kuzeyden saat yönünde). */ psi = 0
  formation: FormationId = 'arrow'
  readonly log: SwarmLogEvent[] = []
  readonly credits = new Set<string>()
  collisions = 0
  altViolations = 0
  /** İHA düşmesi sayısı. */ crashes = 0
  /** Formasyon komşu aralığı, m (QR değiştirebilir). */ spacing: number = SWARM_RULES.spacingM
  /** Sürü eğimi, rad: pitch + burun yukarı, roll + sağa yatış; merkez sabit kalır. */ pitch = 0
  roll = 0
  /** Yerdeyse true (Görev 2 başlangıcı ve inişten sonra). */ onGround = false
  /** QR yer istasyonunda görüntülendi mi. */ qrShown = false
  /** Hakemin yer istasyonu bağlantısını kestiği an, s (yoksa bağlantı hiç kesilmez). */ readonly linkCutAt?: number
  /** Yer istasyonu bağlantısı kesilmedi (hakem/senaryo bildirir). */ linkNotCut = false
  /** Osilasyon / formasyon bütünlüğü cezaları (sezgisel; her biri en çok 15). */ oscPenalty = 0
  integrityPenalty = 0
  protected finished = false
  protected groundOps = false
  private pitchT = 0
  private rollT = 0
  private readWhileLinkUp = false
  private oscSign = new Map<number, [number, number, number]>()
  private oscRev = new Map<number, number[]>()
  private intSince = new Map<number, number>()
  private intHit = new Set<number>()
  private pendingCrashes: Array<{ drone: number; t: number }>
  /** Her 0,5 s'de bir konum örneği: görselleştirme. */ track: Array<{ t: number; p: Array<[number, number, number]> }> = []
  protected cvx = 0
  protected cvy = 0
  private from: Array<[number, number]> = []
  private to: Array<[number, number]> = []
  private blend = 1
  protected latestQr: QrCmd | null = null
  private qrReads = new Set<number>()
  private legFrom: [number, number] = [HOME[0], HOME[1]]
  private pairs = new Set<string>()
  private lowNow = new Set<number>()
  private nextTrack = 0

  constructor(n: number = SWARM_RULES.minDrones, readonly maxSimTime: number = SWARM_DEFAULTS.maxSimTimeS, opts: SwarmOpts = {}) {
    if (n < SWARM_RULES.minDrones) throw new DroneError(`En az ${SWARM_RULES.minDrones} İHA gerekir / at least ${SWARM_RULES.minDrones} UAVs are required`)
    this.n = n
    this.linkCutAt = opts.linkCutAt
    this.pendingCrashes = [...(opts.crashes ?? [])]
    if (opts.onGround) { this.onGround = true; this.alt = 0 }
    this.drones = Array.from({ length: n }, (_, i) => ({ id: i + 1, pos: [0, 0, this.alt] as [number, number, number], vel: [0, 0, 0] as [number, number, number], state: 'formation' as DroneState, joined: true }))
    this.to = this.slots()
    this.from = this.to.map((s) => [...s] as [number, number])
    this.drones.forEach((d, i) => { const w = this.slotWorld(i); d.pos = [w[0], w[1], this.alt] })
    this.record()
  }

  // ------------------------------------------------------------------ yuvalar

  /** Yuvaya atanmış (formasyondaki ve katılan) İHA'lar, numara sırasıyla. */
  private members() { return this.drones.filter((d) => d.state === 'formation' || (d.state === 'rejoining')) }
  /** Yuvalar İHA numarasına bağlıdır: ayrılan bireyin yuvası boş kalır, kalanlar yeniden dizilmez (şartname 5.1: formasyon düzeltmesi yapılmaz). */
  private slots(): Array<[number, number]> {
    return this.drones.map((d, k) => (d.state === 'landed' || d.state === 'to-area' || d.state === 'crashed') ? [0, 0] as [number, number] : slotOffset(this.formation, k, this.n, this.spacing))
  }
  private retarget() {
    this.from = this.drones.map((_, i) => this.offset(i))
    this.to = this.slots(); this.blend = 0
  }
  private offset(i: number): [number, number] {
    const a = this.from[i] ?? [0, 0], b = this.to[i] ?? [0, 0]
    return [a[0] + (b[0] - a[0]) * this.blend, a[1] + (b[1] - a[1]) * this.blend]
  }
  private slotWorld(i: number): [number, number] {
    const [f, r] = this.offset(i), s = Math.sin(this.psi), c = Math.cos(this.psi)
    return [this.cx + f * s + r * c, this.cy + f * c - r * s]
  }
  /** Yuvanın irtifası: formasyon irtifası + eğimden (pitch/roll) gelen fark; merkez sabit. */
  private slotZ(i: number): number {
    const [f, r] = this.offset(i)
    return this.alt + f * Math.tan(this.pitch) - r * Math.tan(this.roll)
  }
  /** Aktif (düşmemiş) İHA sayısı: Tablo 7 bunu sayar; planlı olarak ayrılıp inen birey düşmüş sayılmaz. */
  activeCount() { return this.drones.filter((d) => d.state !== 'crashed').length }
  private enough(task: keyof typeof SWARM_RULES.minActive): boolean { return this.activeCount() >= SWARM_RULES.minActive[task] }
  /** En büyük yuva hatası, m (formasyondaki İHA'lar). */
  slotError(): number {
    let m = 0
    this.drones.forEach((d, i) => { if (d.state === 'formation') { const w = this.slotWorld(i); m = Math.max(m, Math.hypot(d.pos[0] - w[0], d.pos[1] - w[1], d.pos[2] - this.slotZ(i))) } })
    return m
  }

  // ------------------------------------------------------------------ zaman

  private record() {
    if (this.t >= this.nextTrack) { this.track.push({ t: this.t, p: this.drones.map((d) => [...d.pos] as [number, number, number]) }); this.nextTrack += 0.5 }
  }

  /** Bir adım (dt). */
  tick() {
    if (this.t >= this.maxSimTime) throw new DroneError(`Benzetim süresi sınırı (${this.maxSimTime} s) doldu / simulation time limit reached`, 'limit')
    const dt = SWARM_DEFAULTS.dt
    this.t += dt
    if (this.blend < 1) this.blend = Math.min(1, this.blend + dt / SWARM_DEFAULTS.blendS)
    this.stepTilt(dt)
    for (const c of this.pendingCrashes.filter((x) => this.t >= x.t)) { this.pendingCrashes.splice(this.pendingCrashes.indexOf(c), 1); this.crash(c.drone) }
    this.drones.forEach((d, i) => this.moveDrone(d, i, dt))
    this.checks()
    this.record()
  }

  private stepTilt(dt: number) {
    const step = SWARM_DEFAULTS.tiltRateDps * Math.PI / 180 * dt
    this.pitch += clamp(this.pitchT - this.pitch, -step, step)
    this.roll += clamp(this.rollT - this.roll, -step, step)
  }

  /** İHA düşmesi (arıza): sürüden çıkar, −20; kalanlar yeniden dizilmez. */
  crash(id: number) {
    const d = this.drones.find((x) => x.id === id)
    if (!d) throw new DroneError(`İHA ${id} yok / no such UAV`, 'arg')
    if (d.state === 'crashed') return
    d.state = 'crashed'; d.vel = [0, 0, 0]; d.pos[2] = 0; d.joined = false
    this.crashes++; this.log.push({ t: this.t, type: 'crash', detail: String(id) })
    this.to = this.slots(); this.from = this.from.map((f, k) => (k === id - 1 ? [0, 0] as [number, number] : f))
  }

  private moveDrone(d: SwarmDrone, i: number, dt: number) {
    const D = SWARM_DEFAULTS
    if (d.state === 'landed' || d.state === 'crashed') { d.vel = [0, 0, 0]; return }
    let tx: number, ty: number, tz: number, fx = 0, fy = 0
    if (d.state === 'to-area') {
      const a = AREAS[d.area!]
      tx = a[0]; ty = a[1]
      const near = Math.hypot(d.pos[0] - tx, d.pos[1] - ty) < 2
      tz = near ? 0 : this.alt + SWARM_DEFAULTS.travelLiftM // formasyonun 3 m üstünden uç: çarpışmasın
    } else if (d.state === 'rejoining') {
      const w = this.slotWorld(i), h = Math.hypot(d.pos[0] - w[0], d.pos[1] - w[1]), hi = this.alt + SWARM_DEFAULTS.travelLiftM + 1
      if (h > 3 && d.pos[2] < hi - 0.5) { tx = d.pos[0]; ty = d.pos[1]; tz = hi } // önce dikey tırman
      else if (h > 3) { tx = w[0]; ty = w[1]; tz = hi }
      else { tx = w[0]; ty = w[1]; tz = this.slotZ(i); fx = this.cvx; fy = this.cvy }
    } else {
      const w = this.slotWorld(i); tx = w[0]; ty = w[1]; tz = this.slotZ(i); fx = this.cvx; fy = this.cvy
    }
    let vx = fx + D.kp * (tx - d.pos[0]), vy = fy + D.kp * (ty - d.pos[1])
    const vh = Math.hypot(vx, vy)
    if (vh > D.vMaxMs) { vx *= D.vMaxMs / vh; vy *= D.vMaxMs / vh }
    const vz = clamp(D.kp * (tz - d.pos[2]), -D.climbMs, D.climbMs)
    const ax = clamp(vx - d.vel[0], -D.aMaxMs2 * dt, D.aMaxMs2 * dt), ay = clamp(vy - d.vel[1], -D.aMaxMs2 * dt, D.aMaxMs2 * dt), az = clamp(vz - d.vel[2], -D.aMaxMs2 * dt, D.aMaxMs2 * dt)
    d.vel = [d.vel[0] + ax, d.vel[1] + ay, d.vel[2] + az]
    d.pos = [d.pos[0] + d.vel[0] * dt, d.pos[1] + d.vel[1] * dt, Math.max(0, d.pos[2] + d.vel[2] * dt)]
    if (d.state === 'to-area' && d.pos[2] <= 0.02 && Math.hypot(d.pos[0] - tx, d.pos[1] - ty) < 1.2) { d.state = 'landed'; d.vel = [0, 0, 0]; d.pos[2] = 0 }
    if (d.state === 'rejoining' && !d.joined) {
      const w = this.slotWorld(i)
      if (Math.hypot(d.pos[0] - w[0], d.pos[1] - w[1], d.pos[2] - this.slotZ(i)) < SWARM_DEFAULTS.joinTolM) { d.joined = true; d.state = 'formation' }
    }
  }

  /** Çarpışma (< 1 m) ve irtifa ihlali (< 10 m) denetimi; her biri ayrı olay başına −20. */
  private checks() {
    const air = this.drones.filter((d) => d.state !== 'landed' && d.state !== 'crashed')
    for (let a = 0; a < air.length; a++) for (let b = a + 1; b < air.length; b++) {
      const k = key(air[a].id, air[b].id), dist = Math.hypot(air[a].pos[0] - air[b].pos[0], air[a].pos[1] - air[b].pos[1], air[a].pos[2] - air[b].pos[2])
      if (dist < SWARM_DEFAULTS.collisionM) { if (!this.pairs.has(k)) { this.pairs.add(k); this.collisions++; this.log.push({ t: this.t, type: 'collision', detail: k }) } } else this.pairs.delete(k)
    }
    for (const d of this.drones) {
      const exempt = d.state === 'landed' || d.state === 'crashed' || this.onGround || this.groundOps || (d.state === 'to-area' && Math.hypot(d.pos[0] - AREAS[d.area!][0], d.pos[1] - AREAS[d.area!][1]) < 4) || (d.state === 'rejoining' && !d.joined)
      const low = d.pos[2] < SWARM_RULES.altFloorM && !exempt
      if (low && !this.lowNow.has(d.id)) { this.lowNow.add(d.id); this.altViolations++; this.log.push({ t: this.t, type: 'altitude', detail: String(d.id) }) }
      else if (!low) this.lowNow.delete(d.id)
    }
    this.drones.forEach((d, i) => this.trackSoft(i, d))
  }

  /**
   * Osilasyon ve formasyon bütünlüğü (Tablo 5/6, −(1-15)): şartname ölçüt vermez; burada yuva hatasından türetilen sezgidir.
   * Osilasyon: bir İHA'nın yuva hatası penceresi içinde çok kez yön değiştirir (eşik üstü genlikle). Bütünlük: yuva hatası uzun süre büyük kalır.
   */
  private trackSoft(i: number, d: SwarmDrone) {
    const D = SWARM_DEFAULTS, R = SWARM_RULES
    if (d.state !== 'formation' || this.onGround || this.groundOps) { this.intSince.delete(d.id); this.intHit.delete(d.id); return }
    const w = this.slotWorld(i), e = [d.pos[0] - w[0], d.pos[1] - w[1], d.pos[2] - this.slotZ(i)]
    const sg = this.oscSign.get(d.id) ?? [0, 0, 0], rev = this.oscRev.get(d.id) ?? []
    e.forEach((v, k) => { if (Math.abs(v) > D.oscErrM) { const sgn = Math.sign(v); if (sg[k] !== 0 && sgn !== sg[k]) rev.push(this.t); sg[k] = sgn } })
    while (rev.length && rev[0] < this.t - D.oscWindowS) rev.shift()
    this.oscSign.set(d.id, sg as [number, number, number]); this.oscRev.set(d.id, rev)
    if (rev.length >= D.oscReversals) {
      const pen = clamp(Math.ceil(rev.length / 2), R.softPenaltyMin, R.softPenaltyMax)
      this.oscPenalty = Math.min(R.softPenaltyMax, this.oscPenalty + pen); this.log.push({ t: this.t, type: 'oscillation', detail: `${d.id}:${pen}` }); rev.length = 0
    }
    const m = Math.hypot(e[0], e[1], e[2])
    if (this.blend >= 1 && m > D.integrityErrM) {
      const t0 = this.intSince.get(d.id) ?? this.t; this.intSince.set(d.id, t0)
      if (!this.intHit.has(d.id) && this.t - t0 >= D.integrityHoldS) {
        this.intHit.add(d.id)
        const pen = clamp(Math.ceil(m - D.integrityErrM) + 1, R.softPenaltyMin, R.softPenaltyMax)
        this.integrityPenalty = Math.min(R.softPenaltyMax, this.integrityPenalty + pen); this.log.push({ t: this.t, type: 'integrity', detail: `${d.id}:${pen}` })
      }
    } else { this.intSince.delete(d.id); this.intHit.delete(d.id) }
  }

  protected until(cond: () => boolean, limitS: number, what: string): boolean {
    const t0 = this.t
    while (!cond()) { if (this.t - t0 > limitS) { this.log.push({ t: this.t, type: 'timeout', detail: what }); return false }; this.tick() }
    return true
  }

  // ------------------------------------------------------------------ API (blokajlı)

  wait(s: number) { const t1 = this.t + Math.max(0, s); while (this.t < t1) this.tick() }

  /** Formasyon merkezini (x, y)'ye götürür: önce Z ekseninde döner, sonra ilerler; İHA'lar ilerleme yönüne bakar. */
  goto(x: number, y: number): boolean {
    const D = SWARM_DEFAULTS
    const ok = this.until(() => {
      const dx = x - this.cx, dy = y - this.cy, dist = Math.hypot(dx, dy)
      const dt = D.dt
      if (dist < 0.3) { this.cvx = 0; this.cvy = 0; return true }
      const want = Math.atan2(dx, dy), err = wrap(want - this.psi)
      if (Math.abs(err) > 3 * Math.PI / 180) {
        this.psi += clamp(err, -D.yawRateDps * Math.PI / 180 * dt, D.yawRateDps * Math.PI / 180 * dt)
        this.cvx = 0; this.cvy = 0
      } else {
        const sp = Math.min(D.cruiseMs, Math.max(0.3, 0.5 * dist))
        this.cvx = (dx / dist) * sp; this.cvy = (dy / dist) * sp
        this.cx += this.cvx * dt; this.cy += this.cvy * dt
        this.psi = want
      }
      return false
    }, 600, 'goto')
    this.cvx = 0; this.cvy = 0
    this.until(() => this.slotError() < 1, 20, 'settle')
    return ok
  }

  /** Formasyon irtifasını sınırlı hızla z'ye getirir. */
  protected rampAlt(z: number, limitS: number, what: string): boolean {
    const dt = SWARM_DEFAULTS.dt
    return this.until(() => {
      const e = z - this.alt
      if (Math.abs(e) < 0.05) { this.alt = z; return true }
      this.alt += clamp(e, -SWARM_DEFAULTS.climbMs * dt, SWARM_DEFAULTS.climbMs * dt)
      return false
    }, limitS, what)
  }

  /** İrtifa değişimi (5–30 m); 10 m altı komutlar alt sınır ihlali sayılır. */
  setAltitude(z: number): boolean {
    if (!Number.isFinite(z) || z < SWARM_RULES.cmdAltMinM || z > SWARM_RULES.cmdAltMaxM) throw new DroneError(`İrtifa ${SWARM_RULES.cmdAltMinM}–${SWARM_RULES.cmdAltMaxM} m olmalı / altitude must be ${SWARM_RULES.cmdAltMinM}–${SWARM_RULES.cmdAltMaxM} m`, 'arg')
    if (this.onGround) throw new DroneError('Önce kalkış yap / take off first', 'arg')
    const ok = this.rampAlt(z, 60, 'altitude')
    this.until(() => this.slotError() < 1, 20, 'settle')
    if (ok && this.latestQr?.altitude !== undefined && Math.abs(z - this.latestQr.altitude) <= 1) this.credit(`qr${this.latestQr.id}:altitude`, 'altitude')
    this.log.push({ t: this.t, type: 'altitude-set', detail: String(z) })
    return ok
  }

  /** Formasyonu değiştirir; komşu aralığı verilirse onu da (QR: ["frm","v",8]). Eğim sıfırlanır (yeni formasyon değişimi eğimi bitirir). */
  setFormation(f: FormationId, spacing?: number): boolean {
    if (f !== 'arrow' && f !== 'line' && f !== 'v') throw new DroneError(`Bilinmeyen formasyon: ${String(f)} (arrow, line, v) / unknown formation`, 'arg')
    if (spacing !== undefined && (!Number.isFinite(spacing) || spacing <= 0)) throw new DroneError('Aralık > 0 olmalı / spacing must be > 0', 'arg')
    this.formation = f; if (spacing !== undefined) this.spacing = spacing
    this.pitchT = 0; this.rollT = 0
    this.retarget()
    const ok = this.until(() => this.blend >= 1 && Math.abs(this.pitch) + Math.abs(this.roll) < 1e-6 && this.slotError() < 1, 30, 'formation')
    const q = this.latestQr
    if (ok && q?.formation === f && (q.spacing === undefined || Math.abs(this.spacing - q.spacing) < 0.01)) this.credit(`qr${q.id}:formation`, 'formation')
    this.log.push({ t: this.t, type: 'formation', detail: spacing !== undefined ? `${f}:${spacing}` : f })
    return ok
  }

  /** Pitch/roll manevrası (derece): merkez sabit, formasyon topluca eğilir; sonraki formasyon/manevra komutuna dek korunur. */
  setManeuver(pitchDeg: number, rollDeg: number): boolean {
    if (!Number.isFinite(pitchDeg) || !Number.isFinite(rollDeg) || Math.abs(pitchDeg) >= 90 || Math.abs(rollDeg) >= 90) throw new DroneError('Pitch/roll |açı| < 90° olmalı / pitch and roll must be below 90°', 'arg')
    if (this.onGround) throw new DroneError('Önce kalkış yap / take off first', 'arg')
    this.pitchT = pitchDeg * Math.PI / 180; this.rollT = rollDeg * Math.PI / 180
    const ok = this.until(() => Math.abs(this.pitchT - this.pitch) + Math.abs(this.rollT - this.roll) < 1e-6 && this.slotError() < 1, 60, 'maneuver')
    const m = this.latestQr?.maneuver
    if (ok && m && Math.abs(m.pitch - pitchDeg) <= 0.5 && Math.abs(m.roll - rollDeg) <= 0.5) this.credit(`qr${this.latestQr!.id}:maneuver`, 'maneuver')
    this.log.push({ t: this.t, type: 'maneuver', detail: `${pitchDeg}:${rollDeg}` })
    return ok
  }

  /** Sürü hareket modu: formasyon ve yönelim korunarak gövde eksenlerinde (ileri, sağ) m/s hızla `seconds` s gider; hız seyir hızıyla sınırlıdır. */
  drive(fwd: number, right: number, seconds: number): boolean {
    if (![fwd, right, seconds].every(Number.isFinite) || seconds < 0) throw new DroneError('drive(ileri, sağ, süre): sayılar, süre ≥ 0 / numbers, duration ≥ 0', 'arg')
    if (this.onGround) throw new DroneError('Önce kalkış yap / take off first', 'arg')
    const D = SWARM_DEFAULTS, sp = Math.hypot(fwd, right), k = sp > D.cruiseMs ? D.cruiseMs / sp : 1
    const f = fwd * k, r = right * k, s = Math.sin(this.psi), c = Math.cos(this.psi)
    this.cvx = f * s + r * c; this.cvy = f * c - r * s
    const t1 = this.t + seconds
    while (this.t < t1) { this.cx += this.cvx * D.dt; this.cy += this.cvy * D.dt; this.tick() }
    this.cvx = 0; this.cvy = 0
    const ok = this.until(() => this.slotError() < 1, 20, 'settle')
    this.log.push({ t: this.t, type: 'drive', detail: `${f.toFixed(2)}:${r.toFixed(2)}:${seconds}` })
    return ok
  }

  /** Yaw: formasyon merkezi sabit, topluca `deg` derece döner (saat yönü +); her İHA'nın yönelimi komuta göre ayarlanır. */
  yawBy(deg: number): boolean {
    if (!Number.isFinite(deg)) throw new DroneError('yaw(derece): sayı gerekir / a number is required', 'arg')
    if (this.onGround) throw new DroneError('Önce kalkış yap / take off first', 'arg')
    const target = this.psi + deg * Math.PI / 180, step = SWARM_DEFAULTS.yawRateDps * Math.PI / 180 * SWARM_DEFAULTS.dt
    this.cvx = 0; this.cvy = 0
    this.until(() => { const e = target - this.psi; if (Math.abs(e) < 1e-6) return true; this.psi += clamp(e, -step, step); return false }, 120, 'yaw')
    const ok = this.until(() => this.slotError() < 1, 20, 'settle')
    this.log.push({ t: this.t, type: 'yaw', detail: String(deg) })
    return ok
  }

  /** Kalkış: formasyon yerden verilen irtifaya birlikte çıkar. */
  takeoff(z: number = SWARM_RULES.startAltM): boolean {
    if (!this.onGround) throw new DroneError('Sürü zaten havada / the swarm is already airborne', 'arg')
    if (!Number.isFinite(z) || z < SWARM_RULES.altFloorM || z > SWARM_RULES.cmdAltMaxM) throw new DroneError(`Kalkış irtifası ${SWARM_RULES.altFloorM}–${SWARM_RULES.cmdAltMaxM} m olmalı / takeoff altitude must be ${SWARM_RULES.altFloorM}–${SWARM_RULES.cmdAltMaxM} m`, 'arg')
    this.groundOps = true; this.onGround = false
    const ok = this.rampAlt(z, 60, 'takeoff') && this.until(() => this.slotError() < 1, 20, 'settle')
    this.groundOps = false
    this.log.push({ t: this.t, type: 'takeoff', detail: String(z) })
    return ok
  }

  /** İniş: eğim sıfırlanır, formasyon birlikte yere iner. */
  land(): boolean {
    if (this.onGround) throw new DroneError('Sürü zaten yerde / the swarm is already on the ground', 'arg')
    this.pitchT = 0; this.rollT = 0
    this.groundOps = true
    this.until(() => Math.abs(this.pitch) + Math.abs(this.roll) < 1e-6, 30, 'level')
    const ok = this.rampAlt(0, 90, 'land') && this.until(() => this.drones.every((d) => d.state === 'crashed' || d.state === 'landed' || d.pos[2] < 0.1), 20, 'touchdown')
    this.groundOps = false
    if (ok) { this.onGround = true; for (const d of this.drones) if (d.state !== 'crashed') d.vel = [0, 0, 0] }
    this.log.push({ t: this.t, type: 'land' })
    return ok
  }

  /** Okunan QR içeriğini yer istasyonunda gösterir (bağlantı varsa). */
  showQr(): boolean {
    if (!this.latestQr) throw new DroneError('Önce bir QR oku / read a QR first', 'arg')
    if (!this.linkUp()) { this.log.push({ t: this.t, type: 'qr-show-failed', detail: 'link' }); return false }
    this.qrShown = true; this.log.push({ t: this.t, type: 'qr-show', detail: String(this.latestQr.id) })
    return true
  }
  linkUp() { return this.linkCutAt === undefined || this.t < this.linkCutAt }
  /** Hakem/senaryo: yer istasyonu bağlantısı kesilmedi (−50). */
  reportLinkNotCut() { this.linkNotCut = true }

  /** QR'a yeterince yakınsa (≤ 3 m, ≤ 30 m irtifa) komutunu döndürür; değilse null. */
  readQr(): QrCmd | null {
    if (this.alt > SWARM_DEFAULTS.qrReadMaxAltM) return null
    let best: QrNode | null = null, bd = Infinity
    for (const q of Object.values(QR_GRAPH)) { const d = Math.hypot(q.pos[0] - this.cx, q.pos[1] - this.cy); if (d < bd) { bd = d; best = q } }
    if (!best || bd > SWARM_DEFAULTS.qrReadRadiusM) return null
    this.latestQr = best.cmd
    if (this.linkUp()) this.readWhileLinkUp = true
    if (!this.qrReads.has(best.cmd.id)) {
      this.qrReads.add(best.cmd.id); this.credit(`qr${best.cmd.id}:read`, 'navigation')
      // Formasyon rotasyonu: sürü ilerleme yönüne (önceki noktadan bu QR'a) bakmış olmalı, ±10°.
      const bearing = Math.atan2(best.pos[0] - this.legFrom[0], best.pos[1] - this.legFrom[1])
      if (Math.abs(wrap(this.psi - bearing)) <= 10 * Math.PI / 180) this.credit(`qr${best.cmd.id}:rotation`, 'rotation')
      this.legFrom = [best.pos[0], best.pos[1]]
    }
    this.log.push({ t: this.t, type: 'qr', detail: String(best.cmd.id) })
    return best.cmd
  }

  /** Bireyi renkli alana indirir (alan merkezine; formasyon kalan İHA'larla yeniden dizilir). */
  detach(id: number, color: AreaColor): boolean {
    const d = this.drones.find((x) => x.id === id)
    if (!d) throw new DroneError(`İHA ${id} yok / no such UAV`, 'arg')
    if (color !== 'red' && color !== 'blue') throw new DroneError('Renk "red" ya da "blue" olmalı / color must be "red" or "blue"', 'arg')
    if (d.state !== 'formation') throw new DroneError(`İHA ${id} formasyonda değil / UAV ${id} is not in formation`, 'arg')
    if (this.members().length <= 1) throw new DroneError('Formasyonda en az bir İHA kalmalı / at least one UAV must stay in formation', 'arg')
    d.state = 'to-area'; d.area = color; d.joined = false
    this.retarget()
    const ok = this.until(() => d.state === 'landed', 120, 'detach')
    const a = AREAS[color], dist = Math.hypot(d.pos[0] - a[0], d.pos[1] - a[1])
    const good = ok && dist <= SWARM_RULES.landTolM
    this.log.push({ t: this.t, type: 'detach', detail: `${id}:${color}:${dist.toFixed(2)}` })
    const c = this.latestQr?.detach
    if (good && c && c.drone === id && c.color === color) this.credit(`qr${this.latestQr!.id}:detach`, 'member')
    return good
  }

  /** Yerdeki bireyi kaldırıp formasyona katar. */
  attach(id: number): boolean {
    const d = this.drones.find((x) => x.id === id)
    if (!d) throw new DroneError(`İHA ${id} yok / no such UAV`, 'arg')
    if (d.state !== 'landed') throw new DroneError(`İHA ${id} yerde değil / UAV ${id} is not landed`, 'arg')
    d.state = 'rejoining'; d.joined = false
    this.retarget()
    const ok = this.until(() => d.joined && this.blend >= 1 && this.slotError() < 1, 120, 'attach')
    this.log.push({ t: this.t, type: 'attach', detail: String(id) })
    const c = this.latestQr?.attach
    if (ok && c && c.drone === id) this.credit(`qr${this.latestQr!.id}:attach`, 'member')
    return ok
  }

  /** Puan verir; Tablo 7: aktif İHA sayısı görevin en azının altındaysa puan yok. */
  protected credit(k: string, task: keyof typeof SWARM_RULES.minActive) {
    if (!this.enough(task)) { this.log.push({ t: this.t, type: 'no-credit', detail: `${k}:min-active` }); return }
    if (!this.credits.has(k)) { this.credits.add(k); this.log.push({ t: this.t, type: 'credit', detail: k }) }
  }

  // ------------------------------------------------------------------ bitiş ve puan

  /** Eve dönüş değerlendirmesi: tüm İHA'lar formasyonda ve merkez evin 5 m çevresinde. */
  finish() {
    if (this.finished) return
    this.finished = true
    const home = Math.hypot(this.cx - HOME[0], this.cy - HOME[1]) <= SWARM_DEFAULTS.homeTolM
    if (home && this.drones.every((d) => d.state === 'formation') && this.latestQr?.next === 0) this.credit('home', 'navigation')
    this.record()
  }

  score(): SwarmScore {
    const parts: SwarmScore['parts'] = []
    const R = SWARM_RULES
    for (const [id, node] of Object.entries(QR_GRAPH)) {
      const c = node.cmd, k = `qr${id}`
      parts.push({ id: `${k}:read`, label: { tr: `QR${id}: navigasyon (QR okundu)`, en: `QR${id}: navigation (QR read)` }, points: this.credits.has(`${k}:read`) ? R.navigationPoints : 0, max: R.navigationPoints })
      parts.push({ id: `${k}:rotation`, label: { tr: `QR${id}: formasyon rotasyonu`, en: `QR${id}: formation rotation` }, points: this.credits.has(`${k}:rotation`) ? R.rotationPoints : 0, max: R.rotationPoints })
      if (c.maneuver) parts.push({ id: `${k}:maneuver`, label: { tr: `QR${id}: manevra pitch ${c.maneuver.pitch}°, roll ${c.maneuver.roll}°`, en: `QR${id}: manoeuvre pitch ${c.maneuver.pitch}°, roll ${c.maneuver.roll}°` }, points: this.credits.has(`${k}:maneuver`) ? R.maneuverPoints : 0, max: R.maneuverPoints })
      if (c.formation) parts.push({ id: `${k}:formation`, label: { tr: `QR${id}: formasyon ${c.formation}`, en: `QR${id}: formation ${c.formation}` }, points: this.credits.has(`${k}:formation`) ? R.formationPoints : 0, max: R.formationPoints })
      if (c.altitude !== undefined) parts.push({ id: `${k}:altitude`, label: { tr: `QR${id}: irtifa ${c.altitude} m`, en: `QR${id}: altitude ${c.altitude} m` }, points: this.credits.has(`${k}:altitude`) ? R.altitudePoints : 0, max: R.altitudePoints })
      if (c.detach) parts.push({ id: `${k}:detach`, label: { tr: `QR${id}: İHA ${c.detach.drone} ${c.detach.color === 'red' ? 'kırmızı' : 'mavi'} alana`, en: `QR${id}: UAV ${c.detach.drone} to the ${c.detach.color} area` }, points: this.credits.has(`${k}:detach`) ? R.detachPoints : 0, max: R.detachPoints })
      if (c.attach) parts.push({ id: `${k}:attach`, label: { tr: `QR${id}: İHA ${c.attach.drone} sürüye katıldı`, en: `QR${id}: UAV ${c.attach.drone} rejoined` }, points: this.credits.has(`${k}:attach`) ? R.attachPoints : 0, max: R.attachPoints })
    }
    const g1 = parts.reduce((a, x) => a + x.points, 0)
    const penalties = this.penaltyList()
    const penalty = penalties.reduce((a, x) => a + x.points, 0)
    return { total: Math.max(0, g1 - penalty), g1, penalty, penalties, parts, credits: [...this.credits] }
  }

  /** Ceza kalemleri (pozitif sayılar). QR gösterim cezası yalnız görev bitince (finish) hesaplanır. */
  protected penaltyList(): SwarmPenalty[] {
    const R = SWARM_RULES, out: SwarmPenalty[] = []
    const add = (id: string, tr: string, en: string, points: number) => { if (points > 0) out.push({ id, label: { tr, en }, points }) }
    add('collision', `Çarpışma ×${this.collisions}`, `Collision ×${this.collisions}`, this.collisions * R.collisionPenalty)
    add('crash', `İHA düşmesi ×${this.crashes}`, `UAV crash ×${this.crashes}`, this.crashes * R.crashPenalty)
    add('altitude', `10 m altına inme ×${this.altViolations}`, `Below 10 m ×${this.altViolations}`, this.altViolations * R.altitudePenalty)
    add('oscillation', 'Osilasyon', 'Oscillation', this.oscPenalty)
    add('integrity', 'Formasyon bütünlüğü bozuldu', 'Formation integrity broken', this.integrityPenalty)
    if (this.linkNotCut) add('link', 'Yer istasyonu bağlantısı kesilmedi', 'Ground-station link not cut', R.linkPenalty)
    if (this.finished && this.qrDisplayMissing()) add('qr-display', 'QR mesajı yer istasyonunda görüntülenmedi', 'QR never shown at the ground station', R.qrDisplayPenalty)
    return out
  }
  private qrDisplayMissing(): boolean {
    if (this.qrShown) return false
    return this.qrReads.size === 0 ? this.linkCutAt === undefined : this.readWhileLinkUp
  }

  // ------------------------------------------------------------------ Python köprüsü

  /** `_macx_swarm_native` modülü olarak kaydedilen işlevler (Pyodide yalnız dizi/sayı/dize alır-verir). */
  api() {
    return {
      info: () => [this.n, this.spacing, SWARM_RULES.startAltM, SWARM_RULES.altFloorM, SWARM_DEFAULTS.qrReadRadiusM, SWARM_DEFAULTS.qrWaitS],
      qr_map: () => JSON.stringify(Object.entries(QR_GRAPH).map(([id, q]) => ({ id: Number(id), x: q.pos[0], y: q.pos[1] }))),
      areas: () => JSON.stringify({ red: AREAS.red, blue: AREAS.blue }),
      positions: () => this.drones.map((d) => [d.pos[0], d.pos[1], d.pos[2]]),
      states: () => this.drones.map((d) => d.state).join(','),
      center: () => [this.cx, this.cy, this.alt, (((this.psi * 180) / Math.PI) % 360 + 360) % 360],
      goto: (x: number, y: number) => this.goto(x, y),
      set_formation: (f: string, sp?: number) => this.setFormation(f as FormationId, sp && sp > 0 ? sp : undefined),
      set_mode: (_m: string): void => { throw new DroneError('set_mode yalnız Görev 2\'de / set_mode is for Task 2 only', 'arg') },
      drive: (f: number, r: number, s: number) => this.drive(f, r, s),
      yaw: (deg: number) => this.yawBy(deg),
      set_maneuver: (pitch: number, roll: number) => this.setManeuver(pitch, roll),
      takeoff: (z?: number) => this.takeoff(z && z > 0 ? z : undefined),
      land: () => this.land(),
      show_qr: () => this.showQr(),
      set_altitude: (z: number) => this.setAltitude(z),
      read_qr: () => { const c = this.readQr(); return c ? JSON.stringify({ ...c, cmds: qrCommands(c) }) : '' },
      detach: (i: number, c: string) => this.detach(i, c as AreaColor),
      attach: (i: number) => this.attach(i),
      wait: (s: number) => this.wait(s),
      now: () => this.t,
    }
  }
}

/** Python tarafı: `import macx_swarm` bu kaynağı kullanır (worker çalışma dizinine macx_swarm.py olarak yazar). */
export const MACX_SWARM_PY = `"""macx_swarm: sanal İHA sürüsü API'si (Drone Akademisi, Sürü İHA görevi).
Koordinatlar ENU: x doğu, y kuzey (m). Formasyon merkezi liderin yuvasıdır. Tüm hareket işlevleri varış/yerleşme olana dek bekler.
Formasyonlar: "arrow" (okbaşı), "line" (çizgi), "v". Renkler: "red", "blue".
"""
import json
import _macx_swarm_native as _n

def _l(x):
    return list(x.to_py()) if hasattr(x, "to_py") else list(x)

_info = _l(_n.info())
N = int(_info[0])            # sürüdeki İHA sayısı
SPACING = _info[1]           # formasyon aralığı, m
START_ALT = _info[2]         # başlangıç irtifası, m
ALT_FLOOR = _info[3]         # alt irtifa sınırı, m (altı: ihlal)
QR_RADIUS = _info[4]         # QR okumak için merkezin QR'a azami uzaklığı, m
QR_WAIT = _info[5]           # QR'da w yoksa görevler arası bekleme, s
HOME = (0.0, 0.0)

_ALIAS = {"okbasi": "arrow", "ok": "arrow", "cizgi": "line", "l": "line", "V": "v"}

def qr_map():
    """{numara: (x, y)} QR konumları (sabit)."""
    return {q["id"]: (q["x"], q["y"]) for q in json.loads(_n.qr_map())}

def areas():
    """{"red": (x, y), "blue": (x, y)} renkli iniş alanları (yarıçap 1 m)."""
    return {k: tuple(v) for k, v in json.loads(_n.areas()).items()}

def positions():
    """Her İHA'nın (x, y, z) konumu."""
    return [tuple(p) for p in (_l(r) for r in _l(_n.positions()))]

def states():
    """Her İHA'nın durumu: formation, to-area, landed, rejoining."""
    return str(_n.states()).split(",")

def center():
    """(x, y, irtifa, yönelim derece) formasyon merkezi."""
    return tuple(_l(_n.center()))

def goto(x, y):
    """Formasyonu (x, y)'ye götürür: Z ekseninde döner, ilerleme yönüne bakar. True: vardı."""
    return bool(_n.goto(x, y))

def set_formation(name, spacing=None):
    """Formasyonu değiştirir ("arrow"/"ok", "line"/"l", "v"); spacing: komşu aralığı, m (QR: ["frm","v",8]). Eğimi sıfırlar."""
    return bool(_n.set_formation(_ALIAS.get(name, name), 0 if spacing is None else spacing))

def set_mode(mode):
    """Görev 2: "move" (sürü hareket modu) ya da "maneuver" (manevra modu)."""
    _n.set_mode(mode)

def move(forward, right, seconds):
    """Sürü hareket modu: formasyon korunarak gövde eksenlerinde (ileri, sağ) m/s hızla seconds s gider (hız 3 m/s ile sınırlı)."""
    return bool(_n.drive(forward, right, seconds))

def yaw(degrees):
    """Merkez sabit, sürü topluca degrees derece döner (formasyon rotasyonu; saat yönü +)."""
    return bool(_n.yaw(degrees))

def climb(dz):
    """Throttle: sürü topluca dz m yükselir (+) ya da alçalır (−); 5-30 m aralığı dışına çıkılamaz."""
    return bool(_n.set_altitude(center()[2] + dz))

def set_maneuver(pitch, roll):
    """Pitch/roll manevrası (derece; pitch + burun yukarı, roll + sağa yatış). Merkez sabit kalır; sonraki formasyon/manevraya dek korunur."""
    return bool(_n.set_maneuver(pitch, roll))

def takeoff(z=None):
    """Yerdeki sürüyü kaldırır (Görev 2 başlangıcı); z: irtifa, varsayılan 15 m."""
    return bool(_n.takeoff(0 if z is None else z))

def land():
    """Sürüyü birlikte indirir (Görev 2)."""
    return bool(_n.land())

def show_qr():
    """Okunan QR içeriğini yer istasyonunda gösterir. Şartname: en az bir kez gösterilmezse ceza (−20)."""
    return bool(_n.show_qr())

def set_altitude(z):
    """Formasyon irtifasını değiştirir (5-30 m). 10 m altı alt sınır ihlalidir."""
    return bool(_n.set_altitude(z))

def read_qr():
    """Merkez bir QR'ın 3 m çevresindeyse komutunu döndürür, değilse None.
    Anahtarlar: id, w (bekleme, s), next, formation, spacing, maneuver ({pitch, roll}), altitude, detach ({drone, color}), attach ({drone});
    cmds: QR'daki ham görev dizisi, ör. [["frm","v",8],["mnv",0,10],["alt",25]]."""
    s = _n.read_qr()
    return json.loads(s) if s else None

def detach(i, color):
    """i numaralı İHA'yı (1..N) renkli alana indirir; kalanlar yeniden dizilir. True: alanın içine indi."""
    return bool(_n.detach(i, color))

def attach(i):
    """Yerdeki i numaralı İHA'yı kaldırıp sürüye katar."""
    return bool(_n.attach(i))

def wait(s):
    """s saniye bekler."""
    _n.wait(s)

def now():
    """Benzetim zamanı, s."""
    return _n.now()
`
