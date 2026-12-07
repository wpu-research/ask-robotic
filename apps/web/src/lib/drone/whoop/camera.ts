// Kamera ve gövde eksenleri (ENU), piksel izdüşümü. DOM yok.
import { FPX, H, TILT, W, type V3 } from './params'

export interface BodyAxes { f: V3; l: V3; u: V3 }
export interface CamAxes { f: V3; up: V3; r: V3 }

/** Gövde eksenleri: u itki doğrultusu, psi sapma; f ileri (u'ya dik), l sol. */
export function bodyAxes(u: readonly number[], psi: number): BodyAxes {
  const hx = Math.cos(psi), hy = Math.sin(psi), d = hx * u[0] + hy * u[1]
  let f: V3 = [hx - d * u[0], hy - d * u[1], -d * u[2]]
  const n = Math.hypot(f[0], f[1], f[2])
  f = [f[0] / n, f[1] / n, f[2] / n]
  const l: V3 = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]]
  return { f, l, u: [u[0], u[1], u[2]] }
}

/** FPV kamerası: gövdeye göre 20° yukarı eğik. */
export function camAxes(u: readonly number[], psi: number): CamAxes {
  const b = bodyAxes(u, psi), c = Math.cos(TILT), s = Math.sin(TILT)
  return {
    f: [c * b.f[0] + s * u[0], c * b.f[1] + s * u[1], c * b.f[2] + s * u[2]],
    up: [-s * b.f[0] + c * u[0], -s * b.f[1] + c * u[1], -s * b.f[2] + c * u[2]],
    r: [-b.l[0], -b.l[1], -b.l[2]],
  }
}

/** Dünya noktası → piksel [x, y] (üstten aşağı satır sırası); kameranın arkasındaysa null. */
export function project(ax: CamAxes, pos: readonly number[], p: readonly number[]): [number, number] | null {
  const d = [p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]]
  const df = d[0] * ax.f[0] + d[1] * ax.f[1] + d[2] * ax.f[2]
  if (df < 0.02) return null
  const dr = d[0] * ax.r[0] + d[1] * ax.r[1] + d[2] * ax.r[2]
  const du = d[0] * ax.up[0] + d[1] * ax.up[1] + d[2] * ax.up[2]
  return [W / 2 + (dr / df) * FPX, H / 2 - (du / df) * FPX]
}
