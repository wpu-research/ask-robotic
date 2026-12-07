// Durum kestirici: köşeler + IMU duruşu → kapıya göre konum → haritada mutlak konum (alfa-beta filtresi). DOM yok.
// Otopilot konumunu yalnızca FPV pikselleri, IMU duruşu ve ivmeölçerden bulur; kapı haritası bilinir kabul edilir.
import type { CamAxes } from './camera'
import type { Quad } from './detector'
import { FPX, H, S_IN, S_OUT, W, wrap, ZC, type WGate } from './params'

/** Otopilotun kestirimi. p, v: ENU; sIdx: pistteki en yakın örnek; fix: son karede kapı görüldü mü. */
export interface ApState { p: number[]; v: number[]; sIdx: number; fix: boolean; lastFix: number; target: number }
export const apInit = (p: readonly number[] = [0, 0, 0]): ApState => ({ p: [p[0], p[1], p[2]], v: [0, 0, 0], sIdx: 0, fix: false, lastFix: 0, target: 0 })

export interface GateFix { rel: [number, number, number]; dist: number }

/** Bir dörtgenin köşelerinden kapı merkezinin drone'a göre konumu (ENU); tutarsızsa null. S: kapı kenarı, m. */
export function gateFromQuad(c: readonly (readonly number[])[], S: number, ax: CamAxes): GateFix | null {
  // her köşe pikselini dünya eksenli bir ışına çevir (kamera duruşu IMU'dan)
  const az: number[] = [], te: number[] = []
  let ss = 0, sc = 0
  for (const p of c) {
    const xr = (p[0] - W / 2) / FPX, yu = (H / 2 - p[1]) / FPX
    const dx = ax.f[0] + xr * ax.r[0] + yu * ax.up[0], dy = ax.f[1] + xr * ax.r[1] + yu * ax.up[1], dz = ax.f[2] + xr * ax.r[2] + yu * ax.up[2], hd = Math.hypot(dx, dy)
    if (hd < 0.05) return null
    const a = Math.atan2(dy, dx)
    az.push(a); te.push(dz / hd); ss += Math.sin(a); sc += Math.cos(a)
  }
  const az0 = Math.atan2(ss, sc), rel = az.map((a) => wrap(a - az0)), idx = [0, 1, 2, 3].sort((i, j) => rel[i] - rel[j])
  const spread = (rel[idx[2]] + rel[idx[3]] - rel[idx[0]] - rel[idx[1]]) / 2
  // kapının dikey kenarı: iki köşesi aynı azimutta, yükseklik farkı bilinen S → yatay mesafe = S / (tan üst − tan alt)
  const edge = (i: number, j: number) => {
    if (Math.abs(rel[i] - rel[j]) > Math.max(0.05, 0.3 * spread)) return null
    const top = Math.max(te[i], te[j]), bot = Math.min(te[i], te[j])
    if (top - bot < 0.03) return null
    const rho = S / (top - bot), a = az0 + (rel[i] + rel[j]) / 2
    return { x: rho * Math.cos(a), y: rho * Math.sin(a), zb: rho * bot, rho }
  }
  const R = edge(idx[0], idx[1]), L = edge(idx[2], idx[3])
  if (!R || !L) return null
  const wdt = Math.hypot(L.x - R.x, L.y - R.y)
  if (Math.abs(wdt - S) > 0.3 * S) return null // genişlik tutarlılık testi
  return { rel: [(L.x + R.x) / 2, (L.y + R.y) / 2, (L.zb + R.zb) / 2 + S / 2], dist: (L.rho + R.rho) / 2 }
}

/** Görüntü düzeltmesi: dörtgenleri haritadaki kapılara eşler (quads[i].ok/gate işaretlenir), konumu ve hızı düzeltir. */
export function estimateState(ap: ApState, quads: Quad[], gates: readonly WGate[], ax: CamAxes, dt: number, now: number): void {
  let sw = 0, mx = 0, my = 0, mz = 0
  for (const q of quads) {
    const g = gateFromQuad(q.c, q.kind === 'in' ? S_IN : S_OUT, ax)
    if (!g) continue
    // veri ilişkilendirme: kestirilen konuma göre haritadaki en yakın kapı
    const gx = ap.p[0] + g.rel[0], gy = ap.p[1] + g.rel[1]
    let bj = -1, bd = 0.9
    gates.forEach((m, j) => { const d = Math.hypot(m.x - gx, m.y - gy); if (d < bd) { bd = d; bj = j } })
    if (bj < 0) continue
    const w = 1 / (0.3 + g.dist * g.dist)
    q.ok = true; q.gate = bj
    sw += w; mx += w * (gates[bj].x - g.rel[0]); my += w * (gates[bj].y - g.rel[1]); mz += w * (ZC - g.rel[2])
  }
  if (!sw) { ap.fix = false; return }
  const e = [mx / sw - ap.p[0], my / sw - ap.p[1], mz / sw - ap.p[2]]
  if (Math.hypot(e[0], e[1], e[2]) > 1.2 && now - ap.lastFix < 1) { ap.fix = false; return } // aykırı ölçüm
  // alfa-beta filtresi: konum ve hız düzeltmesi (tahmin adımı ivmeölçerle 200 Hz'de yapılır)
  const al = 1 - Math.exp(-dt / 0.07), be = 54 * dt
  for (let k = 0; k < 3; k++) { ap.p[k] += al * e[k]; ap.v[k] += be * e[k] }
  ap.fix = true; ap.lastFix = now
}
