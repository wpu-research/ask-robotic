// Uçuş kontrolcüsü: Angle (eğim sınırlı, bırakınca düzelir) ve Acro (çubuk = dönüş hızı) modları.
// İç döngü AttitudeCtrl'ün hız PID'leridir (flight3d.ts); Angle'da dış açı P döngüsü onun üstüne biner. Çıkış torkları
// torqueToMix + mixQuadX (airmode) ile dört motora gider.
import { AttitudeCtrl, torqueToMix, type QuadParams, type QuadState, type V3 } from '../flight3d'
import { DEG, clamp, mixQuadX } from '../physics'
import { FPV_5IN, FPV_RATES, gainsFor, expoCurve, hoverRel, throttleToRel, type FlightMode, type RateProfile } from './params'

export interface Sticks {
  /** 0..1 (0,5 ≈ askıda). */ throttle: number
  /** −1 sol … +1 sağ. */ roll: number
  /** −1 geri … +1 ileri (burun aşağı). */ pitch: number
  /** −1 sol … +1 sağ (saat yönü). */ yaw: number
}
export const NEUTRAL_STICKS: Sticks = { throttle: 0, roll: 0, pitch: 0, yaw: 0 }

const VZ_KP = 2.5, VZ_KI = 1.0, CLIMB_MAX = 3, SINK_MAX = 2, DEADBAND = 0.05
/** Gaz çubuğu (0..1) → dikey hız hedefi, m/s (yukarı +); ortadaki ölü bant sıfır verir. */
export function climbFromStick(u: number): number {
  const d = clamp(u, 0, 1) - 0.5
  if (Math.abs(d) <= DEADBAND) return 0
  return d > 0 ? (d - DEADBAND) / (0.5 - DEADBAND) * CLIMB_MAX : (d + DEADBAND) / (0.5 - DEADBAND) * SINK_MAX
}

export class FlightController {
  att: AttitudeCtrl
  mode: FlightMode = 'angle'
  /** Son hız hedefi, rad/s (gösterge/test). */
  rateSp: V3 = [0, 0, 0]
  /** Angle modunda dikey hız hedefi, m/s (yukarı +). */
  climbSp = 0
  private vzI = 0
  constructor(public p: QuadParams = FPV_5IN, public rates: RateProfile = FPV_RATES) { this.att = new AttitudeCtrl(gainsFor(p)) }

  setMode(m: FlightMode) { if (m !== this.mode) { this.mode = m; this.reset() } }
  reset() { this.att.rate.forEach((r) => r.reset()); this.vzI = 0 }

  /** Çubuklar + durum → motor başına bağıl itki [M1..M4] (0..1). */
  update(sticks: Sticks, s: QuadState, dt: number): number[] {
    const rt = this.rates
    // gaz kapalı ya da yerde: motorlar durur, integraller sıfırlanır (airmode yerde dönmesin)
    if (sticks.throttle < 0.02 || (s.onGround && sticks.throttle < 0.1)) {
      this.reset(); this.rateSp = [0, 0, 0]
      return [0, 0, 0, 0]
    }
    let wSp: V3
    let rel = throttleToRel(sticks.throttle, this.p)
    if (this.mode === 'acro') {
      wSp = [expoCurve(sticks.roll, rt.expo) * rt.maxDps[0] * DEG, -expoCurve(sticks.pitch, rt.expo) * rt.maxDps[1] * DEG, expoCurve(sticks.yaw, rt.expo) * rt.maxDps[2] * DEG]
    } else {
      const lim = rt.maxAngleDeg * DEG, rmax = this.att.g.rateMaxDps * DEG
      const φsp = sticks.roll * lim, θsp = -sticks.pitch * lim
      wSp = [
        clamp(this.att.g.angleP[0] * (φsp - s.att[0]), -rmax, rmax),
        clamp(this.att.g.angleP[1] * (θsp - s.att[1]), -rmax, rmax),
        sticks.yaw * rt.angleYawDps * DEG,
      ]
      // irtifa tutma: gaz çubuğu dikey hız hedefidir (orta ±%5 = sabit irtifa), PI ile askı itkisinin üstüne eklenir
      this.climbSp = climbFromStick(sticks.throttle)
      const err = this.climbSp - -s.vel[2]
      this.vzI = clamp(this.vzI + err * dt, -3, 3)
      rel = hoverRel(this.p) * (1 + clamp(VZ_KP * err + VZ_KI * this.vzI, -0.9, 9.81 * 1.5) / 9.81)
      // eğikken dikey itki cosφ·cosθ ile düşer; Angle'da gazı buna göre büyüt (en çok ×1,6)
      rel *= 1 / Math.max(0.62, Math.cos(s.att[0]) * Math.cos(s.att[1]))
    }
    this.rateSp = wSp
    const tau = [0, 1, 2].map((i) => this.att.rate[i].update(wSp[i], s.rate[i], dt)) as V3
    const Tn = 4 * this.p.maxThrustN * clamp(rel, 0, 1)
    return mixQuadX(torqueToMix(this.p, Tn, tau), true).motors
  }
}
