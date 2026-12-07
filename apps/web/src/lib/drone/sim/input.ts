// Giriş eşleme: klavye (WASD + oklar) ve Gamepad API → çubuklar (Sticks). Mod 2 düzeni: sol çubuk gaz + sapma,
// sağ çubuk yunuslama + yuvarlanma. DOM'a dokunmaz: olayları dış katman besler, burası saf durum + dönüşümdür.
import { clamp } from '../physics'
import type { Sticks } from './controller'

export const deadzone = (x: number, dz = 0.06) => { const a = Math.abs(x); return a <= dz ? 0 : Math.sign(x) * (a - dz) / (1 - dz) }

/** Klavye tuşları (KeyboardEvent.code). */
export const KEYS = {
  throttleUp: 'KeyW', throttleDown: 'KeyS', yawLeft: 'KeyA', yawRight: 'KeyD',
  pitchFwd: 'ArrowUp', pitchBack: 'ArrowDown', rollLeft: 'ArrowLeft', rollRight: 'ArrowRight', cut: 'KeyX',
} as const
export const CONTROL_KEYS: ReadonlySet<string> = new Set<string>([...Object.values(KEYS), 'Space', 'KeyR', 'KeyM', 'KeyC'])

const toward = (v: number, target: number, rate: number, dt: number) => (v < target ? Math.min(target, v + rate * dt) : Math.max(target, v - rate * dt))

/**
 * Klavye çubukları: tuş tam çubuk vermesin diye eksenler hedefe eğimle gider (basınca 5/s, bırakınca 10/s ile ortaya).
 * Gaz tutulur (kaydırıcı gibi): W/S değiştirir, bırakınca değer kalır; X gazı keser. Başlangıç gazı 0.
 */
export class KeyboardSticks {
  private down = new Set<string>()
  private v: Sticks = { throttle: 0, roll: 0, pitch: 0, yaw: 0 }
  press(code: string) { this.down.add(code) }
  release(code: string) { this.down.delete(code) }
  clear() { this.down.clear() }
  has(code: string) { return this.down.has(code) }
  resetThrottle() { this.v.throttle = 0 }
  read(dt: number): Sticks {
    const d = this.down, ax = (neg: string, pos: string) => (d.has(pos) ? 1 : 0) - (d.has(neg) ? 1 : 0)
    const go = (cur: number, tgt: number) => toward(cur, tgt, tgt === 0 ? 10 : 5, dt)
    this.v.roll = go(this.v.roll, ax(KEYS.rollLeft, KEYS.rollRight))
    this.v.pitch = go(this.v.pitch, ax(KEYS.pitchBack, KEYS.pitchFwd))
    this.v.yaw = go(this.v.yaw, ax(KEYS.yawLeft, KEYS.yawRight))
    const t = ax(KEYS.throttleDown, KEYS.throttleUp)
    this.v.throttle = d.has(KEYS.cut) ? 0 : clamp(this.v.throttle + t * (t > 0 ? 0.7 : 1.0) * dt, 0, 1)
    return { ...this.v }
  }
}

export type PadProfile = 'standard' | 'rc'
export interface PadLike { axes: readonly number[]; buttons: ReadonlyArray<{ pressed: boolean }> }

/**
 * Gamepad → çubuklar. standard: tarayıcının standart eşlemesi (eksen 0 sol X = sapma, 1 sol Y = gaz, 2 sağ X = yuvarlanma,
 * 3 sağ Y = yunuslama). rc: USB kumanda/radyo AETR (0 yuvarlanma, 1 yunuslama, 2 gaz, 3 sapma). Gaz −1..1 → 0..1 mutlak
 * (standard'da yayla ortalanan çubuk 0,5 = askıda). Gamepad'de yukarı eksen −1'dir: Y eksenleri çevrilir.
 */
export function padToSticks(pad: PadLike, profile: PadProfile = 'standard', dz = 0.06): Sticks {
  const a = (i: number) => deadzone(pad.axes[i] ?? 0, dz)
  const raw = (i: number) => pad.axes[i] ?? 0
  if (profile === 'rc') return { roll: clamp(a(0), -1, 1), pitch: clamp(-a(1), -1, 1), throttle: clamp((raw(2) + 1) / 2, 0, 1), yaw: clamp(a(3), -1, 1) }
  return { yaw: clamp(a(0), -1, 1), throttle: clamp((-raw(1) + 1) / 2, 0, 1), roll: clamp(a(2), -1, 1), pitch: clamp(-a(3), -1, 1) }
}
