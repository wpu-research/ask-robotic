// Sanal 2B lidar: dairesel ve dikdörtgen engellerden oluşan harita, ışın dökümü (ray casting), 360° mesafe taraması.
import { gauss, mulberry32 } from './rng'

export interface CircleObs { kind: 'circle'; x: number; y: number; r: number }
export interface RectObs { kind: 'rect'; x: number; y: number; w: number; h: number } // sol-alt köşe + boyut
export type Obstacle = CircleObs | RectObs
export interface World2D { w: number; h: number; obstacles: Obstacle[] } // dış sınır: 0..w, 0..h duvarlı oda

/** Işın (ox,oy)+t·(dx,dy), t ≥ 0: ilk çarpışma uzaklığı; yoksa Infinity. (dx,dy) birim vektör. */
function rayCircle(ox: number, oy: number, dx: number, dy: number, c: CircleObs): number {
  const fx = ox - c.x, fy = oy - c.y
  const b = fx * dx + fy * dy, cc = fx * fx + fy * fy - c.r * c.r
  const disc = b * b - cc
  if (disc < 0) return Infinity
  const s = Math.sqrt(disc), t1 = -b - s, t2 = -b + s
  return t1 >= 0 ? t1 : t2 >= 0 ? t2 : Infinity
}
function rayRect(ox: number, oy: number, dx: number, dy: number, r: RectObs): number {
  let t0 = 0, t1 = Infinity
  for (const [o, d, lo, hi] of [[ox, dx, r.x, r.x + r.w], [oy, dy, r.y, r.y + r.h]] as const) {
    if (Math.abs(d) < 1e-12) { if (o < lo || o > hi) return Infinity }
    else {
      let a = (lo - o) / d, b = (hi - o) / d
      if (a > b) [a, b] = [b, a]
      t0 = Math.max(t0, a); t1 = Math.min(t1, b)
      if (t0 > t1) return Infinity
    }
  }
  return t0
}

export function castRay(world: World2D, ox: number, oy: number, ang: number, maxR: number): number {
  const dx = Math.cos(ang), dy = Math.sin(ang)
  let best = maxR
  // oda duvarları (içeriden çıkış noktası)
  const tx = dx > 1e-12 ? (world.w - ox) / dx : dx < -1e-12 ? -ox / dx : Infinity
  const ty = dy > 1e-12 ? (world.h - oy) / dy : dy < -1e-12 ? -oy / dy : Infinity
  best = Math.min(best, tx, ty)
  for (const o of world.obstacles) best = Math.min(best, o.kind === 'circle' ? rayCircle(ox, oy, dx, dy, o) : rayRect(ox, oy, dx, dy, o))
  return Math.max(0, best)
}

export interface Scan { x: number; y: number; angles: number[]; ranges: number[]; maxRange: number }

/** n ışın, eşit aralıklı 360°. Işın i'nin açısı yaw + 2πi/n. noise: standart sapma (m), tohumlu. */
export function lidarScan(world: World2D, pose: { x: number; y: number; yaw: number }, o: { n?: number; maxRange?: number; noise?: number; seed?: number } = {}): Scan {
  const n = o.n ?? 90, maxRange = o.maxRange ?? 6, rng = mulberry32(o.seed ?? 1)
  const angles: number[] = [], ranges: number[] = []
  for (let i = 0; i < n; i++) {
    const a = pose.yaw + (2 * Math.PI * i) / n
    let r = castRay(world, pose.x, pose.y, a, maxRange)
    if (o.noise && r < maxRange) r = Math.max(0.02, r + o.noise * gauss(rng))
    angles.push(a); ranges.push(r)
  }
  return { x: pose.x, y: pose.y, angles, ranges, maxRange }
}

/** Nokta çemberi: engellere olan en kısa mesafe (negatif: içinde). */
export function clearance(world: World2D, x: number, y: number): number {
  let d = Math.min(x, y, world.w - x, world.h - y)
  for (const o of world.obstacles) {
    if (o.kind === 'circle') d = Math.min(d, Math.hypot(x - o.x, y - o.y) - o.r)
    else {
      const qx = Math.max(o.x - x, 0, x - (o.x + o.w)), qy = Math.max(o.y - y, 0, y - (o.y + o.h))
      const inside = x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h
      d = Math.min(d, inside ? -Math.min(x - o.x, o.x + o.w - x, y - o.y, o.y + o.h - y) : Math.hypot(qx, qy))
    }
  }
  return d
}

/** Varsayılan oda: 10×8 m, iki sütun ve ortada aralıklı bir duvar. */
export const DEFAULT_WORLD: World2D = {
  w: 10, h: 8,
  obstacles: [
    { kind: 'rect', x: 4.6, y: 0, w: 0.5, h: 3.2 },
    { kind: 'rect', x: 4.6, y: 4.8, w: 0.5, h: 3.2 },
    { kind: 'circle', x: 2.4, y: 4.2, r: 0.6 },
    { kind: 'circle', x: 7.4, y: 2.2, r: 0.7 },
    { kind: 'circle', x: 7.2, y: 5.8, r: 0.5 },
  ],
}
