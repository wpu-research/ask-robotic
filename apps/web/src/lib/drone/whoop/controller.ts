// Kontrolcü: pist takibi (ileri bakış + eğrilik ileri beslemesi) → istenen ivme → eğim, itki, yaw hızı (çubuklar). DOM yok.
// İki katman: planObs/builtinPlan = "ne yapmalı" (istenen ivme, sapma); accelToSticks = "nasıl yapılır" (itki vektörü, eğim sınırı).
// Python'dan kontrol yalnız planı değiştirir (python.ts); itki/eğim çevirisi ve sınırlar her zaman burada kalır.
import { clamp, G } from '../physics'
import type { Sticks } from '../sim/controller'
import type { ApState } from './estimator'
import type { Path } from './course'
import { DRAG, NS, TILT_MAX, wrap, ZC, type WGate } from './params'

/** Çubuk komutu: u itki yönü (birim), T itki ivmesi (m/s²), yawRate rad/s, roll/pitch = eğim / 55°. */
export interface Cmd { u: number[]; T: number; yawRate: number; roll: number; pitch: number }
export const idleCmd = (): Cmd => ({ u: [0, 0, 1], T: 0, yawRate: 0, roll: 0, pitch: 0 })
/** Gerçek (IMU) duruş: itki yönü ve sapma. */
export interface Imu { u: readonly number[]; psi: number }

/** İstenen ivme (ENU, m/s²) ve sapma hedefi (rad). */
export interface Plan { ax: number; ay: number; az: number; yaw: number }

/** Plan girdisi: Python'a giden gözlem ile aynı (yalnız kestirimden türer; gerçek konum yoktur). */
export interface Obs {
  t: number
  pos: [number, number, number]; vel: [number, number, number]
  fix: boolean; psi: number; vmax: number
  /** Sıradaki kapı (parkur sırasında) ve kameranın baktığı hedef kapı. */ next_gate: number; target_gate: number
  /** Pistte en yakın nokta, teğet, eğrilik. */ path_point: [number, number]; path_tangent: [number, number]; curvature: number
  /** İleri bakış noktası ve eğriliğe göre hız önerisi (m/s). */ lookahead: [number, number]; v_ref: number
  /** Hedef kapıya bakış açısı (rad). */ target_yaw: number
  gates: Array<{ x: number; y: number; yaw: number; dir: number }>
}

/** Pistte en yakın noktayı bulur (ileri doğru), ileri bakış ve eğrilik bilgisini çıkarır. ap.sIdx ve ap.target güncellenir. */
export function planObs(ap: ApState, path: Path, gates: readonly WGate[], vmax: number, nextGate: number, t: number, psi: number): Obs {
  const P = path.pts, N = P.length
  let best = ap.sIdx, bd = 1e9
  for (let k = -3; k <= 12; k++) {
    const j = (ap.sIdx + k + N) % N, d = (P[j].x - ap.p[0]) ** 2 + (P[j].y - ap.p[1]) ** 2
    if (d < bd) { bd = d; best = j }
  }
  ap.sIdx = best
  const c = P[best], v = Math.hypot(ap.v[0], ap.v[1])
  // ileri bakış noktası ve önümüzdeki 1 m'nin en büyük eğriliği
  const Ld = clamp(0.25 + 0.18 * v, 0.35, 0.9)
  let j = best, s = 0, kmax = Math.abs(c.k), look = c
  while (s < 1.0) { s += P[j].ds; j = (j + 1) % N; kmax = Math.max(kmax, Math.abs(P[j].k)); if (s < Ld) look = P[j] }
  const vref = Math.min(vmax, Math.sqrt(8 / Math.max(kmax, 1e-3)))
  // kamera sıradaki kapıya baksın
  const n = gates.length, tgi = (Math.floor(((best + 6) % N) / NS) + 1) % n
  ap.target = tgi
  const tg = gates[tgi]
  return {
    t, pos: [ap.p[0], ap.p[1], ap.p[2]], vel: [ap.v[0], ap.v[1], ap.v[2]], fix: ap.fix, psi, vmax,
    next_gate: nextGate, target_gate: tgi,
    path_point: [c.x, c.y], path_tangent: [c.tx, c.ty], curvature: c.k, lookahead: [look.x, look.y], v_ref: vref,
    target_yaw: Math.atan2(tg.y - ap.p[1], tg.x - ap.p[0]),
    gates: gates.map((g) => ({ x: g.x, y: g.y, yaw: g.yaw, dir: g.dir })),
  }
}

/** Yerleşik plan: hız hatası + pistten sapma + merkezcil ileri besleme; irtifa ZC'de tutulur. */
export function builtinPlan(o: Obs): Plan {
  const v = Math.hypot(o.vel[0], o.vel[1])
  let dx = o.lookahead[0] - o.pos[0], dy = o.lookahead[1] - o.pos[1]
  const dl = Math.hypot(dx, dy) || 1
  dx /= dl; dy /= dl
  let ax = 4 * (dx * o.v_ref - o.vel[0]) + 5 * (o.path_point[0] - o.pos[0]) + v * v * o.curvature * -o.path_tangent[1]
  let ay = 4 * (dy * o.v_ref - o.vel[1]) + 5 * (o.path_point[1] - o.pos[1]) + v * v * o.curvature * o.path_tangent[0]
  const am = Math.hypot(ax, ay)
  if (am > 11) { ax *= 11 / am; ay *= 11 / am }
  const az = clamp(6 * (ZC - o.pos[2]) - 4 * o.vel[2], -6, 6)
  return { ax, ay, az, yaw: o.target_yaw }
}

/** Plan geçerli mi (sayısal) ve sınırlı mı: Python çıktısı buradan geçer. */
export function sanitizePlan(p: Partial<Plan> | null | undefined, fallbackYaw: number): Plan | null {
  if (!p) return null
  const ax = Number(p.ax), ay = Number(p.ay), az = Number(p.az)
  if (!Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(az)) return null
  const yaw = Number.isFinite(Number(p.yaw)) && p.yaw !== undefined && p.yaw !== null ? Number(p.yaw) : fallbackYaw
  const am = Math.hypot(ax, ay), k = am > 11 ? 11 / am : 1
  return { ax: ax * k, ay: ay * k, az: clamp(az, -6, 6), yaw }
}

/** Nokta konum tutma (kalkış, dönüş, bekleme, iniş). */
export function holdAt(ap: ApState, imu: Imu, x: number, y: number, z: number, look: { x: number; y: number }): Cmd {
  let ax = 3.5 * (x - ap.p[0]) - 3.2 * ap.v[0], ay = 3.5 * (y - ap.p[1]) - 3.2 * ap.v[1]
  const am = Math.hypot(ax, ay)
  if (am > 5) { ax *= 5 / am; ay *= 5 / am }
  return accelToSticks(ap, imu, ax, ay, clamp(6 * (z - ap.p[2]) - 4 * ap.v[2], -5, 5), Math.atan2(look.y - ap.p[1], look.x - ap.p[0]))
}

/** İstenen ivme → itki vektörü (yerçekimi + sürükleme telafisi, eğim sınırı 55°) → itki, yaw hızı, roll/pitch çubukları. */
export function accelToSticks(ap: ApState, imu: Imu, ax: number, ay: number, az: number, psiDes: number): Cmd {
  let tx = ax + DRAG * ap.v[0], ty = ay + DRAG * ap.v[1]
  const tz = Math.max(2, az + G), hm = Math.hypot(tx, ty), lim = Math.tan(TILT_MAX) * tz
  if (hm > lim) { tx *= lim / hm; ty *= lim / hm }
  const n = Math.hypot(tx, ty, tz), u = [tx / n, ty / n, tz / n]
  const hx = Math.cos(imu.psi), hy = Math.sin(imu.psi)
  return {
    u, T: clamp(tz / Math.max(0.5, imu.u[2]), 0, 25), yawRate: clamp(6 * wrap(psiDes - imu.psi), -7, 7),
    pitch: Math.atan2(u[0] * hx + u[1] * hy, u[2]) / TILT_MAX, roll: Math.atan2(u[0] * hy - u[1] * hx, u[2]) / TILT_MAX,
  }
}

/** Komutu kumanda çubuklarına çevirir (HUD ve Sticks tipiyle uyum): gaz 0..1 (T/25), roll/pitch/yaw −1..1. */
export function cmdToSticks(c: Cmd): Sticks {
  return { throttle: clamp(c.T / 25, 0, 1), roll: clamp(c.roll, -1, 1), pitch: clamp(c.pitch, -1, 1), yaw: clamp(c.yawRate / 7, -1, 1) }
}
