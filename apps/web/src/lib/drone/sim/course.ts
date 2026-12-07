// Kapı parkuru: kare kapılar (NED), geçiş/çarpışma algılama. DOM yok.
// Kapı: merkez c (NED, z aşağı), yön ψ (uçuş yönü, kuzeyden doğuya), kare açıklık yarı genişliği `half`, çerçeve kalınlığı `frame`.
// Kapı düzlemini geçen doğru parçası: açıklığın içinden (drone yarıçapı payıyla) → 'pass'; çerçeveye denk gelirse → 'hit';
// ters yönden geçiş ya da yandan dolaşma → 'none'.
import type { V3 } from '../flight3d'

export interface Gate { pos: V3; yaw: number; half: number; frame: number }
export const DRONE_RADIUS = 0.12

export type GateHit = 'pass' | 'hit' | 'none'

/** p0 → p1 (NED) doğru parçasının kapıyla ilişkisi. */
export function gateCross(g: Gate, p0: V3, p1: V3, radius = DRONE_RADIUS): GateHit {
  const nN = Math.cos(g.yaw), nE = Math.sin(g.yaw)
  const d0 = (p0[0] - g.pos[0]) * nN + (p0[1] - g.pos[1]) * nE
  const d1 = (p1[0] - g.pos[0]) * nN + (p1[1] - g.pos[1]) * nE
  if (d0 === d1 || (d0 > 0) === (d1 > 0) && d0 !== 0 && d1 !== 0) return 'none' // aynı tarafta kaldı
  const k = d0 / (d0 - d1)
  const x = [p0[0] + (p1[0] - p0[0]) * k - g.pos[0], p0[1] + (p1[1] - p0[1]) * k - g.pos[1], p0[2] + (p1[2] - p0[2]) * k - g.pos[2]]
  const u = -x[0] * nE + x[1] * nN // kapının sağı
  const v = -x[2] // yukarı
  const m = Math.max(Math.abs(u), Math.abs(v))
  const forward = d0 < d1
  if (m <= g.half - radius) return forward ? 'pass' : 'none'
  if (m <= g.half + g.frame + radius) return 'hit'
  return 'none'
}

/** Kapı merkezleri (kuzey, doğu, irtifa): başlangıçtan (0,0) çıkıp yaklaşık 130 m'lik halka. */
const WAYPOINTS: Array<[number, number, number]> = [
  [14, 0, 2], [28, 4, 2.6], [40, 16, 3.2], [44, 32, 2.2], [36, 46, 3.6],
  [20, 50, 2.2], [6, 42, 2.8], [-4, 28, 1.8], [-4, 12, 3], [4, 2, 2.2],
]

/** Parkur: her kapının yönü, önceki ile sonraki kapıyı birleştiren doğrultudur (ilk kapıda önceki = başlangıç). */
export function buildCourse(start: [number, number] = [0, 0]): Gate[] {
  return WAYPOINTS.map((w, i) => {
    const prev = i === 0 ? start : [WAYPOINTS[i - 1][0], WAYPOINTS[i - 1][1]]
    const next = WAYPOINTS[(i + 1) % WAYPOINTS.length]
    const yaw = Math.atan2(next[1] - prev[1], next[0] - prev[0])
    return { pos: [w[0], w[1], -w[2]] as V3, yaw, half: 1.0, frame: 0.12 }
  })
}

export interface CourseState { next: number; passed: number; finished: boolean }
export const courseInit = (): CourseState => ({ next: 0, passed: 0, finished: false })
export type CourseEvent = 'none' | 'pass' | 'finish' | 'hit'

/** Bir adım: sıradaki kapıdan geçiş sayılır; herhangi bir kapının çerçevesine çarpmak 'hit'. */
export function courseStep(gates: readonly Gate[], st: CourseState, p0: V3, p1: V3): CourseEvent {
  if (st.finished) return 'none'
  let ev: CourseEvent = 'none'
  for (let i = 0; i < gates.length; i++) {
    const r = gateCross(gates[i], p0, p1)
    if (r === 'hit') return 'hit'
    if (r === 'pass' && i === st.next) ev = 'pass'
  }
  if (ev === 'pass') {
    st.passed++; st.next++
    if (st.next >= gates.length) { st.finished = true; return 'finish' }
  }
  return ev
}
