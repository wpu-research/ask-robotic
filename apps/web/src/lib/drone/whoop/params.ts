// Whoop kapı sahnesi: sabitler ve ortak tipler. DOM yok.
// Referans: docs/drone-akademi/ref/Otonom-Whoop-Simulasyonu.html. Koordinatlar ENU: x doğu, y kuzey, z yukarı (m).
// (sim/ altındaki 500 Hz quad fiziğinin NED'inden farklı; gateCross için course.ts içinde dönüştürülür.)
export { G, clamp } from '../physics'

/** Kapı: dış kare 1,0 m, iç açıklık 0,6 m, merkez yüksekliği 0,6 m. */
export const S_OUT = 1.0
export const S_IN = 0.6
export const ZC = 0.6

/** FPV kamera: 400×300 piksel, 100° dikey görüş, 20° yukarı eğik. */
export const W = 400
export const H = 300
export const VFOV = (100 * Math.PI) / 180
export const TILT = (20 * Math.PI) / 180
export const FPX = H / 2 / Math.tan(VFOV / 2)

/** Kalkış pedi, pist örnek sayısı (kapı başına), sürükleme katsayısı, azami eğim. */
export const PAD = { x: 1.0, y: 1.75 }
export const NS = 48
export const DRAG = 0.5
export const TILT_MAX = (55 * Math.PI) / 180

/** Odanın sınırları: dışına çıkan uçuş sıfırlanır. */
export const ROOM = { x: 5.2, y: 4.2, z: 3.5 }

/** Zaman adımları: fizik 200 Hz, denetleyici 100 Hz. */
export const PHYS_DT = 0.005
export const CTRL_DT = 0.01

export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** Haritadaki kapı: merkez (x, y), yön yaw (rad, x ekseninden saat yönünün tersine), dir: pistin geçiş yönü (+1/-1). */
export interface WGate { x: number; y: number; yaw: number; dir: 1 | -1 }
export interface PathPt { x: number; y: number; k: number; ds: number; tx: number; ty: number }
export type V3 = [number, number, number]
