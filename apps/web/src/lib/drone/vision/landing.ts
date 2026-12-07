// Hassas iniş: işaretin görüntüdeki konum hatası → gövde hız komutu → (dünya hızı). Drone: birinci dereceden hız takibi + rüzgâr.
// Kural: hata küçükse alçal, büyükse yüksekliği koru; işaret görünmüyorsa yatay dur ve yüksel (yeniden bulmak için).
import { CAM_FOV_DEG, CAM_H, CAM_W, camFpx, renderDownCamera, type CamPose, type FloorScene } from './camera'
import { detectMarkers, type DetectedMarker } from './marker'

export interface LandingParams {
  kp: number         // 1/s: konum hatası (m) → hız (m/s)
  vMax: number       // m/s yatay hız sınırı
  descent: number    // m/s alçalma hızı
  tolM: number       // m: bu yatay hatadan küçükse alçal
  climb: number      // m/s: işaret kayıpken yükselme
  zMax: number
  tau: number        // s: hız takip zaman sabiti
  ki: number         // 1/s²: sabit rüzgârı yenen integral kazancı
  wind: [number, number] // m/s sabit rüzgâr (varsayılan 0.3, 0.15)
}
export const DEFAULT_LANDING: LandingParams = { kp: 1.4, vMax: 1.2, descent: 0.45, tolM: 0.12, climb: 0.35, zMax: 3, tau: 0.35, ki: 0.6, wind: [0.3, 0.15] }

export interface LandingState { pose: CamPose; vx: number; vy: number; ix: number; iy: number; t: number; landed: boolean; lost: number }

/** Görüntü hatası (px) → dünya hız komutu. det yoksa null girilir. */
export function landingCommand(det: DetectedMarker | null, z: number, p: LandingParams, yaw: number, integ: [number, number] = [0, 0], w = CAM_W, h = CAM_H, fovDeg = CAM_FOV_DEG): { vx: number; vy: number; vz: number; errM: number | null; ex: number; ey: number } {
  if (!det) return { vx: p.ki * integ[0], vy: p.ki * integ[1], vz: z < 0.6 ? -p.descent * 0.5 : p.climb, errM: null, ex: 0, ey: 0 } // alçakta kör iniş: işaret kadrajı doldurur; öğrenilmiş rüzgâr karşılığı sürer
  const fpx = camFpx(w, fovDeg)
  const eRight = ((det.cx - w / 2) / fpx) * z, eFwd = ((h / 2 - det.cy) / fpx) * z
  const errM = Math.hypot(eRight, eFwd)
  const wx = eFwd * Math.cos(yaw) + eRight * Math.sin(yaw), wy = eFwd * Math.sin(yaw) - eRight * Math.cos(yaw) // dünya hatası
  let vf = p.kp * eFwd, vr = p.kp * eRight
  const sp = Math.hypot(vf, vr)
  if (sp > p.vMax) { vf *= p.vMax / sp; vr *= p.vMax / sp }
  const cx = vf * Math.cos(yaw) + vr * Math.sin(yaw) + p.ki * integ[0], cy = vf * Math.sin(yaw) - vr * Math.cos(yaw) + p.ki * integ[1]
  const vz = errM <= p.tolM + 0.1 * z ? -p.descent * Math.min(1, 0.3 + z / 1.2) : 0 // yükseldikçe tolerans payı büyür
  return { vx: cx, vy: cy, vz, errM, ex: wx, ey: wy }
}

export const initialLanding = (x: number, y: number, z: number, yaw = 0): LandingState => ({ pose: { x, y, z, yaw }, vx: 0, vy: 0, ix: 0, iy: 0, t: 0, landed: false, lost: 0 })

/** Bir kare: render → tespit → komut → fizik. Tespit ve hata arayüze döner. */
export function stepLanding(s: LandingState, scene: FloorScene, p: LandingParams, dt: number, targetId?: number): { det: DetectedMarker | null; errM: number | null } {
  const img = renderDownCamera(scene, s.pose)
  const found = detectMarkers(img).filter((d) => targetId === undefined || d.id === targetId)
  const det = found[0] ?? null
  s.lost = det ? 0 : s.lost + 1
  const c = landingCommand(det, s.pose.z, p, s.pose.yaw, [s.ix, s.iy])
  if (!det && s.lost <= 8 && s.pose.z >= 0.6) c.vz = 0 // kısa kayıpta (titreşim) yükselme, bekle
  if (det) { const lim = p.vMax / Math.max(p.ki, 1e-6); s.ix = Math.max(-lim, Math.min(lim, s.ix + c.ex * dt)); s.iy = Math.max(-lim, Math.min(lim, s.iy + c.ey * dt)) }
  const k = Math.min(1, dt / p.tau)
  s.vx += (c.vx - s.vx) * k; s.vy += (c.vy - s.vy) * k
  s.pose.x += (s.vx + p.wind[0]) * dt; s.pose.y += (s.vy + p.wind[1]) * dt
  s.pose.z = Math.min(p.zMax, s.pose.z + c.vz * dt)
  s.t += dt
  if (s.pose.z <= 0.05) { s.pose.z = 0.05; s.landed = true }
  return { det, errM: c.errM }
}

export interface LandingTrace { t: number; x: number; y: number; z: number; detected: boolean }

/** Kafa başsız deney: iner ya da süre dolar. */
export function simulateLanding(scene: FloorScene, start: { x: number; y: number; z: number; yaw?: number }, p: LandingParams = DEFAULT_LANDING, opts: { dt?: number; maxT?: number; targetId?: number } = {}) {
  const dt = opts.dt ?? 0.1, maxT = opts.maxT ?? 40
  const s = initialLanding(start.x, start.y, start.z, start.yaw ?? 0)
  const trace: LandingTrace[] = []
  while (!s.landed && s.t < maxT) {
    const r = stepLanding(s, scene, p, dt, opts.targetId)
    trace.push({ t: s.t, x: s.pose.x, y: s.pose.y, z: s.pose.z, detected: !!r.det })
  }
  const m = scene.markers.find((q) => q.id === opts.targetId) ?? scene.markers[0]
  return { landed: s.landed, time: s.t, finalErrM: Math.hypot(s.pose.x - m.x, s.pose.y - m.y), trace }
}
