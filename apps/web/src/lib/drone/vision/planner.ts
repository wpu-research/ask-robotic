// BendyRuler benzeri yerel planlayıcı: hedef yönü etrafında aday yönler dener; her aday için lidar taramasından "engel marjı"
// (o yönde ne kadar boşluk) okunur, puan = marj + hedef yönüne yakınlık + önceki yöne bağlılık (titreşimi azaltır).
// Marj: yol üzerindeki noktalar tarama noktalarına yarıçaptan yakınlaşırsa orada biter; marj çok kısaysa aday elenir. Küresel plan yoktur: yalnız yerel karar (bu yüzden çıkmaz sokağa girebilir).
import { clearance, lidarScan, type Scan, type World2D } from './lidar'

export interface PlannerParams {
  radius: number     // m: drone + güvenlik payı (varsayılan 0.35)
  lookahead: number  // m: ileriye bakış mesafesi (varsayılan 2.5)
  wMargin: number    // marj ağırlığı
  wGoal: number      // hedef yönü ağırlığı
  wHyst: number      // önceki yön ağırlığı
  stepDeg: number    // aday aralığı
  vMax: number
}
export const DEFAULT_PLANNER: PlannerParams = { radius: 0.35, lookahead: 2.5, wMargin: 1.0, wGoal: 1.3, wHyst: 0.35, stepDeg: 10, vMax: 1.5 }

const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a }

/** Dünya açısı doğrultusunda tarama değeri: o açıya ±yarım ışın aralığındaki en kısa mesafe. */
export function rangeAt(scan: Scan, ang: number): number {
  const n = scan.ranges.length, step = (2 * Math.PI) / n
  let best = scan.maxRange
  for (let i = 0; i < n; i++) if (Math.abs(wrap(scan.angles[i] - ang)) <= step * 0.6) best = Math.min(best, scan.ranges[i])
  return best
}

/** Tarama noktaları: menzil içinde bir şeye çarpan ışınların dünya konumu (nokta bulutu). */
export function hitPoints(scan: Scan): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = []
  for (let i = 0; i < scan.ranges.length; i++) if (scan.ranges[i] < scan.maxRange - 1e-6) pts.push({ x: scan.x + Math.cos(scan.angles[i]) * scan.ranges[i], y: scan.y + Math.sin(scan.angles[i]) * scan.ranges[i] })
  return pts
}

/** Yön boyunca boşluk: yol üzerinde 0,1 m aralıkla noktalar alınır; ilk kez en yakın tarama noktasına yarıçaptan yakınsa orada kesilir. */
export function marginAlong(pts: { x: number; y: number }[], x: number, y: number, ang: number, look: number, thr: number): number {
  const dx = Math.cos(ang), dy = Math.sin(ang), t2 = thr * thr
  for (let s = 0.1; s <= look + 1e-9; s += 0.1) {
    const px = x + dx * s, py = y + dy * s
    for (const q of pts) if ((q.x - px) ** 2 + (q.y - py) ** 2 < t2) return s - 0.1
  }
  return look
}

export interface Candidate { ang: number; margin: number; score: number; feasible: boolean }
export interface PlanResult { heading: number; margin: number; speed: number; candidates: Candidate[]; chosen: number }

export function planStep(scan: Scan, goal: { x: number; y: number }, prevHeading: number | null, p: PlannerParams = DEFAULT_PLANNER): PlanResult {
  const dGoal = Math.hypot(goal.x - scan.x, goal.y - scan.y), bearing = Math.atan2(goal.y - scan.y, goal.x - scan.x)
  const look = Math.max(0.5, Math.min(p.lookahead, dGoal))
  const cands: Candidate[] = []
  const n = Math.round(360 / p.stepDeg)
  const pts = hitPoints(scan)
  let c0 = Infinity
  for (const q of pts) c0 = Math.min(c0, Math.hypot(q.x - scan.x, q.y - scan.y))
  const thr = Math.min(p.radius, c0 * 0.85) // duvara yapışıksa yalnız daha da yaklaşmayı engelle
  for (let i = 0; i < n; i++) {
    const off = wrap(((i * p.stepDeg - (i * p.stepDeg > 180 ? 360 : 0)) * Math.PI) / 180) // -180..180
    const ang = bearing + off
    const margin = marginAlong(pts, scan.x, scan.y, ang, look, thr)
    const feasible = margin >= Math.min(look, 0.5)
    const mScore = Math.max(0, Math.min(1, margin / look))
    const hyst = prevHeading === null ? 0 : Math.cos(wrap(ang - prevHeading))
    const score = p.wMargin * mScore + p.wGoal * Math.cos(off) + p.wHyst * hyst
    cands.push({ ang, margin, score, feasible })
  }
  let chosen = -1
  for (let i = 0; i < cands.length; i++) if (cands[i].feasible && (chosen < 0 || cands[i].score > cands[chosen].score)) chosen = i
  if (chosen < 0) return { heading: prevHeading ?? bearing, margin: 0, speed: 0, candidates: cands, chosen: -1 } // sıkıştı: dur
  const c = cands[chosen]
  const speed = Math.min(p.vMax, dGoal * 1.2) * Math.max(0.25, Math.min(1, c.margin / (p.lookahead * 0.6)))
  return { heading: c.ang, margin: c.margin, speed, candidates: cands, chosen }
}

export interface AvoidRun { path: { x: number; y: number }[]; reached: boolean; collided: boolean; minClearance: number; steps: number }

/** Başsız koşu: nokta kütle, her adımda tarama + planlama. Çarpma: merkez boşluğu yarıçap altında kalırsa. */
export function runAvoidance(world: World2D, start: { x: number; y: number }, goal: { x: number; y: number }, p: PlannerParams = DEFAULT_PLANNER, o: { dt?: number; maxSteps?: number; goalTol?: number; droneRadius?: number } = {}): AvoidRun {
  const dt = o.dt ?? 0.1, maxSteps = o.maxSteps ?? 600, tol = o.goalTol ?? 0.25, dr = o.droneRadius ?? 0.2
  let x = start.x, y = start.y, hd: number | null = null, minC = Infinity, collided = false, k = 0
  const path = [{ x, y }]
  for (; k < maxSteps; k++) {
    if (Math.hypot(goal.x - x, goal.y - y) < tol) return { path, reached: true, collided, minClearance: minC, steps: k }
    const scan = lidarScan(world, { x, y, yaw: 0 }, { n: 72, maxRange: 6 })
    const r = planStep(scan, goal, hd, p)
    hd = r.heading
    x += Math.cos(r.heading) * r.speed * dt; y += Math.sin(r.heading) * r.speed * dt
    const c = clearance(world, x, y)
    minC = Math.min(minC, c)
    if (c < dr) collided = true
    path.push({ x, y })
  }
  return { path, reached: false, collided, minClearance: minC, steps: k }
}
