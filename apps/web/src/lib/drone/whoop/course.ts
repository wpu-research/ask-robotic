// Whoop parkuru: kapı yerleşimi, kapalı Hermite pist eğrisi, kapı geçiş hakemi (sim/course.ts gateCross yeniden kullanılır). DOM yok.
// Referanstaki "41 kapı" = 4 kapılık halka × 10 tur + 1 (turu başlatan ilk geçiş): kapı sayısı değil, toplam geçiş sayısıdır.
import { gateCross, type Gate } from '../sim/course'
import { NS, S_IN, S_OUT, ZC, type PathPt, type V3, type WGate } from './params'

export const DEFAULT_LAPS = 10
/** Hedef tur sayısındaki toplam kapı geçişi (ilk kapı turun başlangıcı olarak bir kez fazladan sayılır). */
export const totalCrossings = (laps: number, gates: number) => laps * gates + 1

export const MAX_GATES = 7
export const MIN_GATES = 2

/** Varsayılan 4 kapılı halka (merkez kuzeyden, saat yönünün tersi). */
export function defaultLayout(): WGate[] {
  return [
    { x: 0, y: 1.2, yaw: Math.PI, dir: 1 },
    { x: -1.7, y: 0, yaw: -Math.PI / 2, dir: 1 },
    { x: 0, y: -1.2, yaw: 0, dir: 1 },
    { x: 1.7, y: 0, yaw: Math.PI / 2, dir: 1 },
  ]
}

export interface Path { pts: PathPt[]; len: number }

/** Kapı merkezlerinden geçen kapalı Hermite eğrisi; her kapının dir'i, komşularına göre pistin akış yönüne eşitlenir (gates değişir). */
export function buildPath(gates: WGate[]): Path {
  const n = gates.length, pts: PathPt[] = []
  const dirs = gates.map((g, i) => {
    const a = gates[(i + n - 1) % n], b = gates[(i + 1) % n]
    const nx = Math.cos(g.yaw), ny = Math.sin(g.yaw)
    g.dir = nx * (b.x - a.x) + ny * (b.y - a.y) >= 0 ? 1 : -1
    return [nx * g.dir, ny * g.dir]
  })
  for (let i = 0; i < n; i++) {
    const p0 = gates[i], p1 = gates[(i + 1) % n], d = Math.hypot(p1.x - p0.x, p1.y - p0.y) * 1.1, m0 = dirs[i], m1 = dirs[(i + 1) % n]
    for (let k = 0; k < NS; k++) {
      const t = k / NS, t2 = t * t, t3 = t2 * t
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2
      pts.push({ x: h00 * p0.x + h10 * d * m0[0] + h01 * p1.x + h11 * d * m1[0], y: h00 * p0.y + h10 * d * m0[1] + h01 * p1.y + h11 * d * m1[1], k: 0, ds: 0, tx: 0, ty: 0 })
    }
  }
  const N = pts.length
  for (let j = 0; j < N; j++) {
    const a = pts[(j + N - 1) % N], b = pts[j], c = pts[(j + 1) % N]
    const ab = Math.hypot(b.x - a.x, b.y - a.y), bc = Math.hypot(c.x - b.x, c.y - b.y), ca = Math.hypot(c.x - a.x, c.y - a.y)
    b.ds = bc
    b.k = (2 * ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x))) / (ab * bc * ca + 1e-9)
    b.tx = (c.x - a.x) / (ca + 1e-9); b.ty = (c.y - a.y) / (ca + 1e-9)
  }
  return { pts, len: pts.reduce((s, p) => s + p.ds, 0) }
}

export function nearestIdx(path: Path, x: number, y: number): number {
  let b = 0, bd = 1e9
  path.pts.forEach((p, j) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; b = j } })
  return b
}

/**
 * Hakem için kapıyı sim/course.ts'in NED kapısına çevirir: ENU (x doğu, y kuzey) → NED (kuzey = y, doğu = x, aşağı = −z);
 * geçiş yönü dir ile belirlenir. Açıklık yarısı 0,3 m, çerçeve 0,2 m (dış yarı 0,5 m), drone yarıçapı 0 (nokta).
 */
export function toNedGate(g: WGate): Gate {
  const yawEnu = g.yaw + (g.dir < 0 ? Math.PI : 0)
  return { pos: [g.y, g.x, -ZC] as V3, yaw: Math.PI / 2 - yawEnu, half: S_IN / 2, frame: (S_OUT - S_IN) / 2 }
}
export const toNed = (p: readonly number[]): V3 => [p[1], p[0], -p[2]]

/** Gerçek konum p0 → p1 (ENU) hareketinin kapıyla ilişkisi: 'pass' (doğru yönde açıklıktan), 'hit' (çerçeve), 'none'. */
export function refereeCross(g: WGate, p0: readonly number[], p1: readonly number[]) {
  return gateCross(toNedGate(g), toNed(p0), toNed(p1), 0)
}
