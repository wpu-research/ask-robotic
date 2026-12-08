// Dokunmatik çift çubuk eşlemesi: ekrandaki iki sanal çubuk + Kalk/İn düğmeleri → Sticks. DOM'a dokunmaz; arayüz
// (components/drone/touch-controls.tsx) çubuk konumlarını verir, burası saf durum + dönüşümdür (klavye/gamepad ile aynı Sticks).
// Mod 2: sol çubuk dikey = gaz, yatay = sapma; sağ çubuk dikey = yunuslama, yatay = yuvarlanma.
// Gaz yaylıdır: bırakılınca havadaysa askıya (0,5: Angle'da irtifa sabit) döner, yerdeyse 0'a.
import { clamp } from '../physics'
import type { Sticks } from './controller'

export interface StickVec { x: number; y: number }
export const ZERO_VEC: StickVec = { x: 0, y: 0 }

/**
 * Çubuk merkezine göre piksel farkı (dx sağa +, dy aşağı +) → −1..1 vektör (y yukarı +). Yarıçapta daireye kırpılır,
 * ölü bölge radyal olarak çıkarılıp kalan 0..1'e açılır.
 */
export function stickFromOffset(dx: number, dy: number, radius: number, dz = 0.1): StickVec {
  if (!(radius > 0)) return ZERO_VEC
  let x = dx / radius, y = -dy / radius
  const m = Math.hypot(x, y)
  if (m > 1) { x /= m; y /= m }
  const mag = Math.min(1, m)
  if (mag <= dz) return ZERO_VEC
  const k = (mag - dz) / (1 - dz) / mag
  return { x: x * k, y: y * k }
}

export type TouchPhase = 'idle' | 'hover' | 'takeoff' | 'land'
export const TAKEOFF_ALT = 1.2
export const TAKEOFF_THROTTLE = 0.7
export const LAND_THROTTLE = 0.3
export const GROUND_ALT = 0.12

/** Sol çubuk dikeyi → gaz (0..1): çubuk ortası 0,5 (askı), tam yukarı 1, tam aşağı 0. */
export const throttleFromStick = (y: number) => clamp(0.5 + 0.5 * y, 0, 1)

/** Bir adım: çubuk dikey değeri (dokunulmuyorsa null) + önceki aşama + irtifa → gaz ve yeni aşama. Saf fonksiyon. */
export function stepThrottle(phase: TouchPhase, leftY: number | null, alt: number): { throttle: number; phase: TouchPhase } {
  if (leftY !== null) return { throttle: throttleFromStick(leftY), phase: leftY > 0.2 || alt > GROUND_ALT ? 'hover' : 'idle' } // dokunmak Kalk/İn'i iptal eder
  switch (phase) {
    case 'takeoff': return alt >= TAKEOFF_ALT ? { throttle: 0.5, phase: 'hover' } : { throttle: TAKEOFF_THROTTLE, phase }
    case 'land': return alt <= GROUND_ALT ? { throttle: 0, phase: 'idle' } : { throttle: LAND_THROTTLE, phase }
    case 'hover': return alt <= GROUND_ALT ? { throttle: 0, phase: 'idle' } : { throttle: 0.5, phase }
    default: return { throttle: 0, phase: 'idle' }
  }
}

export class TouchSticks {
  private l: StickVec | null = null
  private r: StickVec | null = null
  phase: TouchPhase = 'idle'
  /** Kalk/İn basıldığında parmak sol çubuktaysa: çubuğun o anki dikeyi. Çubuk bundan belirgin oynayana ya da bırakılana dek komut geçerli kalır. */
  private cmdY: number | null = null
  /** Parmak çubuktayken ya da Kalk/İn sürerken/askıdayken true: giriş klavyeden önceliklidir. */
  get active() { return this.l !== null || this.r !== null || this.phase !== 'idle' }
  setLeft(v: StickVec | null) { this.l = v }
  setRight(v: StickVec | null) { this.r = v }
  takeoff() { this.phase = 'takeoff'; this.cmdY = this.l ? this.l.y : null }
  land() { this.phase = 'land'; this.cmdY = this.l ? this.l.y : null }
  /** Sıfırlama / başka girişe geçiş: her şeyi bırak. */
  reset() { this.l = null; this.r = null; this.phase = 'idle'; this.cmdY = null }
  read(dt: number, ctx: { alt: number }): Sticks {
    void dt
    // Kalk/İn'e basıldığında parmak sol çubukta kaldıysa (merkezde bile) komut çubuk tarafından ezilmesin (ara sıra etkisiz İn)
    if (this.cmdY !== null && (!this.l || Math.abs(this.l.y - this.cmdY) > 0.25)) this.cmdY = null
    const st = stepThrottle(this.phase, this.l && this.cmdY === null ? this.l.y : null, ctx.alt)
    this.phase = st.phase
    return { throttle: st.throttle, yaw: this.l ? clamp(this.l.x, -1, 1) : 0, pitch: this.r ? clamp(this.r.y, -1, 1) : 0, roll: this.r ? clamp(this.r.x, -1, 1) : 0 }
  }
}
