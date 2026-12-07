// Drone Lab uçuş katmanı: atölye masasıyla AYNI 3B dünyada duran pist, iz oynatma ve kamera için saf yardımcılar (three.js yok, DOM yok).
// Dünya yerleşimi: masa başlangıçta (tabla üstü y = 0), zemin y = FIELD.floorY; pist (ped) masanın doğusunda FIELD.x, güneyinde FIELD.z.
// Uçuş ve iz koordinatları pedin merkezine göredir (ENU: x doğu, y kuzey, z yukarı). Bu dosya yalnız sayı hesabı yapar; sahneyi flight-layer kurar.
import type { StageId } from './stages'

/** Sahnenin kipi: atölye (aşama 1-3), iz oynatma (blok ve Python: sonuç yörüngesi), kumandayla serbest uçuş. */
export type SceneMode = 'workshop' | 'trace' | 'fly'

export const sceneModeOf = (stage: StageId): SceneMode => (stage === 'bloklar' || stage === 'python' ? 'trace' : stage === 'ucus' ? 'fly' : 'workshop')

export const FIELD = {
  /** Pedin dünya konumu (m): masa x ∈ [-1,2; 1,2], z ∈ [-0,65; 0,65]; kapı parkuru ped çevresinde kuzeye (−z) ve doğuya (+x) uzanır. */
  x: 4, z: 6,
  /** Zemin: masa yüksekliği 0,72 m. */ floorY: -0.72,
  padSize: 1.2,
  /** Pedin üstünde drone gövdesinin yükseltisi (m). */ padLift: 0.07,
  /** İz oynatmada drone, parkura göre okunaklı olsun diye bu kat büyütülür (fiziğe etkisi yok). */ traceScale: 2,
} as const

export interface TraceSample { t: number; x: number; y: number; z: number; roll: number; pitch: number; yaw: number; m: ArrayLike<number> }

/** İzin süresi (s). */
export const traceEnd = (traj: readonly { t: number }[]): number => (traj.length ? traj[traj.length - 1].t : 0)

/** t anındaki iki komşu örnek ve aradaki oran (ikili arama). İz boşsa null. */
export function sampleTrace<T extends { t: number }>(traj: readonly T[], t: number): { a: T; b: T; k: number; i: number } | null {
  if (!traj.length) return null
  let lo = 0, hi = traj.length - 1
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (traj[mid].t <= t) lo = mid; else hi = mid - 1 }
  const a = traj[lo], b = traj[Math.min(lo + 1, traj.length - 1)]
  const k = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0
  return { a, b, k, i: lo }
}

export interface Playback { time: number; end: number; playing: boolean; speed: number }
/** Oynatma saatini dt (gerçek s) kadar ilerletir; sona gelince durur. Saf: yeni durum döner. */
export function advancePlayback(p: Playback, dt: number): Playback {
  if (!p.playing || p.end <= 0) return p
  const time = p.time + dt * p.speed
  return time >= p.end ? { ...p, time: p.end, playing: false } : { ...p, time }
}
/** Oynat düğmesi: iz sonundaysa baştan başlar, oynuyorsa duraklatır. */
export function togglePlayback(p: Playback): Playback {
  if (p.end <= 0) return p
  if (p.playing) return { ...p, playing: false }
  return { ...p, time: p.time >= p.end ? 0 : p.time, playing: true }
}

/** Takip kamerasının hedefe göre uzaklığı (three uzayı): burun yönünün (kuzeyden doğuya) arkasında, yüksekte. */
export function chaseOffset(heading: number, dist: number, height: number): [number, number, number] {
  return [-Math.sin(heading) * dist, height, Math.cos(heading) * dist]
}

export const easeInOut = (x: number): number => { const c = Math.min(1, Math.max(0, x)); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2 }
/** Kısa yoldan açı farkı (-π, π]. */
export const angleDiff = (to: number, from: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Klavye olayının hedefi bir yazı alanı mı (uçuş tuşları yazmayı bozmasın). */
export function isTypingTarget(el: { tagName?: string; isContentEditable?: boolean } | null | undefined): boolean {
  const t = (el?.tagName ?? '').toUpperCase()
  return t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || !!el?.isContentEditable
}

/** Mod geçişinde kamera animasyonu süresi (s). */
export const CAMERA_FLIGHT_S = 1.2

/** Python hata iletisinden satır numarası ("line 7" ya da "satır 7"); yoksa null. */
export function errorLineOf(msg: string | null | undefined): number | null {
  const m = msg?.match(/(?:line|satır)\s+(\d+)/i)
  return m ? Number(m[1]) : null
}
