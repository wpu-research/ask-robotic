// Sürü İHA Görev 2 (Yarı Otonom Sürü Kontrolü), basit kip: Şartname V2 Bölüm 5.2 ve Tablo 6-7.
// Pilot tek kumandayla sürüyü yönetir: kalkış, formasyon değişimi, sürü hareket modu, manevra modu, iniş.
// Şartname yalnız toplamları verir (kalkış 10, formasyon değişimi 30, hareket modu 40, manevra modu 60, iniş 10);
// bunların hakem direktiflerine bölünmesi ve "başarı" eşikleri (G2_SPLIT, G2_CRITERIA) bu simülatörün seçimidir.
import { DroneError } from '../pyodide/bridge'
import { SWARM_DEFAULTS, SWARM_RULES, SwarmSim, HOME, type FormationId, type SwarmOpts, type SwarmPenalty, type SwarmScore } from './swarm'

export type SemiMode = 'move' | 'maneuver'

/** Hakemin formasyon direktifleri sırası (şartname örneği: çizgi, V, okbaşı); her doğru geçiş 10 puan. */
export const G2_FORMATIONS: FormationId[] = ['line', 'v', 'arrow']
export const G2_CRITERIA = { moveM: 10, diagonalM: 7, lateralMaxM: 3, yawDeg: 60, throttleM: 5, tiltDeg: 10, maneuverYawDeg: 45, centerMaxM: 1 } as const
/** Görev 2 kalemleri (toplam 150): şartname toplamları, bölünme simülatörün seçimidir. */
export const G2_ITEMS: Array<{ id: string; label: { tr: string; en: string }; max: number }> = [
  { id: 'g2:takeoff', label: { tr: 'Kalkış (sürü birlikte, formasyon korunarak)', en: 'Takeoff (together, formation kept)' }, max: SWARM_RULES.g2.takeoff },
  ...G2_FORMATIONS.map((f, i) => ({ id: `g2:formation${i + 1}`, label: { tr: `Formasyon değişimi ${i + 1}: ${f}`, en: `Formation change ${i + 1}: ${f}` }, max: SWARM_RULES.g2.formationChange / G2_FORMATIONS.length })),
  { id: 'g2:move-forward', label: { tr: 'Hareket modu: ileri (pitch hareketi)', en: 'Movement mode: forward (pitch movement)' }, max: 8 },
  { id: 'g2:move-right', label: { tr: 'Hareket modu: sağa (roll hareketi)', en: 'Movement mode: right (roll movement)' }, max: 8 },
  { id: 'g2:move-diagonal', label: { tr: 'Hareket modu: sağ ön çapraz', en: 'Movement mode: front-right diagonal' }, max: 8 },
  { id: 'g2:move-yaw', label: { tr: 'Hareket modu: yaw (formasyon rotasyonu)', en: 'Movement mode: yaw (formation rotation)' }, max: 8 },
  { id: 'g2:move-throttle', label: { tr: 'Hareket modu: throttle (irtifa)', en: 'Movement mode: throttle (altitude)' }, max: 8 },
  { id: 'g2:man-yaw', label: { tr: 'Manevra modu: yaw manevrası (merkez sabit)', en: 'Manoeuvre mode: yaw (centre fixed)' }, max: 15 },
  { id: 'g2:man-pitch', label: { tr: 'Manevra modu: pitch manevrası', en: 'Manoeuvre mode: pitch' }, max: 15 },
  { id: 'g2:man-roll', label: { tr: 'Manevra modu: roll manevrası', en: 'Manoeuvre mode: roll' }, max: 15 },
  { id: 'g2:man-throttle', label: { tr: 'Manevra modu: throttle (irtifa)', en: 'Manoeuvre mode: throttle (altitude)' }, max: 15 },
  { id: 'g2:landing', label: { tr: 'İniş (başlangıç konumunda, formasyon bozulmadan)', en: 'Landing (at the start, formation intact)' }, max: SWARM_RULES.g2.landing },
]
export const G2_MAX = G2_ITEMS.reduce((a, x) => a + x.max, 0)

export class SemiSwarmSim extends SwarmSim {
  mode: SemiMode = 'move'
  private formIdx = 0
  private earned = new Map<string, number>()

  constructor(n?: number, maxSimTime?: number, opts: SwarmOpts = {}) {
    super(n, maxSimTime, { ...opts, onGround: true })
  }

  /** Puan verir; 3 İHA'dan 2'ye düştükten sonra çarpanla (Tablo 7 notu: "eksik puanlama"). */
  private award(id: string) {
    if (this.earned.has(id)) return
    const item = G2_ITEMS.find((x) => x.id === id)
    if (!item) return
    const pts = this.activeCount() >= SWARM_RULES.minDrones ? item.max : item.max * SWARM_DEFAULTS.g2ReducedFactor
    this.earned.set(id, pts); this.credits.add(id); this.log.push({ t: this.t, type: 'credit', detail: id })
  }

  setMode(m: string): void {
    if (m !== 'move' && m !== 'maneuver') throw new DroneError('Mod "move" ya da "maneuver" olmalı / mode must be "move" or "maneuver"', 'arg')
    this.mode = m
  }

  override takeoff(z: number = SWARM_RULES.startAltM): boolean {
    const ok = super.takeoff(z)
    if (ok && this.alt >= SWARM_RULES.altFloorM) this.award('g2:takeoff')
    return ok
  }

  override setFormation(f: FormationId, spacing?: number): boolean {
    const ok = super.setFormation(f, spacing)
    if (ok && !this.onGround && this.formIdx < G2_FORMATIONS.length && f === G2_FORMATIONS[this.formIdx]) { this.formIdx++; this.award(`g2:formation${this.formIdx}`) }
    return ok
  }

  override drive(fwd: number, right: number, seconds: number): boolean {
    if (this.mode !== 'move') throw new DroneError('Hareket komutu için hareket modunda ol (set_mode("move")) / use movement mode', 'arg')
    const x0 = this.cx, y0 = this.cy, s = Math.sin(this.psi), c = Math.cos(this.psi)
    const ok = super.drive(fwd, right, seconds)
    const dx = this.cx - x0, dy = this.cy - y0, f = dx * s + dy * c, r = dx * c - dy * s, C = G2_CRITERIA
    if (f >= C.moveM && Math.abs(r) <= C.lateralMaxM) this.award('g2:move-forward')
    else if (r >= C.moveM && Math.abs(f) <= C.lateralMaxM) this.award('g2:move-right')
    else if (f >= C.diagonalM && r >= C.diagonalM) this.award('g2:move-diagonal')
    return ok
  }

  override yawBy(deg: number): boolean {
    const x0 = this.cx, y0 = this.cy, p0 = this.psi
    const ok = super.yawBy(deg)
    const turned = Math.abs(this.psi - p0) * 180 / Math.PI, fixed = Math.hypot(this.cx - x0, this.cy - y0) <= G2_CRITERIA.centerMaxM
    if (this.mode === 'move' && turned >= G2_CRITERIA.yawDeg) this.award('g2:move-yaw')
    if (this.mode === 'maneuver' && fixed && turned >= G2_CRITERIA.maneuverYawDeg) this.award('g2:man-yaw')
    return ok
  }

  override setAltitude(z: number): boolean {
    const a0 = this.alt
    const ok = super.setAltitude(z)
    if (Math.abs(this.alt - a0) >= G2_CRITERIA.throttleM) this.award(this.mode === 'move' ? 'g2:move-throttle' : 'g2:man-throttle')
    return ok
  }

  override setManeuver(pitchDeg: number, rollDeg: number): boolean {
    if (this.mode !== 'maneuver') throw new DroneError('Manevra için manevra modunda ol (set_mode("maneuver")) / use manoeuvre mode', 'arg')
    const x0 = this.cx, y0 = this.cy
    const ok = super.setManeuver(pitchDeg, rollDeg)
    if (ok && Math.hypot(this.cx - x0, this.cy - y0) <= G2_CRITERIA.centerMaxM) {
      if (Math.abs(pitchDeg) >= G2_CRITERIA.tiltDeg) this.award('g2:man-pitch')
      if (Math.abs(rollDeg) >= G2_CRITERIA.tiltDeg) this.award('g2:man-roll')
    }
    return ok
  }

  override land(): boolean {
    const home = Math.hypot(this.cx - HOME[0], this.cy - HOME[1]) <= SWARM_DEFAULTS.homeTolM
    const intact = this.slotError() < 1
    const ok = super.land()
    if (ok && home && intact) this.award('g2:landing')
    return ok
  }

  protected override penaltyList(): SwarmPenalty[] {
    // Tablo 6 cezaları: çarpışma, İHA düşmesi, osilasyon, formasyon bütünlüğü (irtifa ve QR cezaları Görev 1'e özgüdür).
    return super.penaltyList().filter((x) => ['collision', 'crash', 'oscillation', 'integrity'].includes(x.id))
  }

  override score(): SwarmScore {
    const parts = G2_ITEMS.map((i) => ({ id: i.id, label: i.label, points: this.earned.get(i.id) ?? 0, max: i.max }))
    const g1 = parts.reduce((a, x) => a + x.points, 0)
    const penalties = this.penaltyList(), penalty = penalties.reduce((a, x) => a + x.points, 0)
    return { total: Math.max(0, g1 - penalty), g1, penalty, penalties, parts, credits: [...this.credits] }
  }

  override api() {
    return { ...super.api(), set_mode: (m: string) => this.setMode(m) }
  }
}
