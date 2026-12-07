// Drone Akademisi kod görevleri ve değerlendirici (DOM yok, saf TypeScript). Değerlendirici yalnız worker'dan dönen izi
// (trajectory) ve çağrı sayılarını okur; puan (0-100), geçti/kaldı ve iki dilli geri bildirim üretir.
import type { Level, Sample } from './bridge'

export type Bi = { tr: string; en: string }

export interface RunResult {
  trajectory: Sample[]
  /** macx_drone çağrı sayıları. */ calls: Record<string, number>
  crashed: boolean
  /** Python / benzetim hatası (varsa). */ error?: string | null
}

export interface Check { id: string; ok: boolean; points: number; max: number; msg: Bi }
export interface Evaluation { score: number; passed: boolean; checks: Check[]; feedback: Bi }

export interface TaskDef {
  id: string
  level: Level
  title: Bi
  brief: Bi
  /** Başarı için gereken en düşük puan. */ passScore: number
  /** Benzetim ayarları (worker'a gider). */ scenario: { wind?: [number, number]; payloadKg?: number; maxSimTime: number; seed?: number; forbid?: string[] }
  /** Sahnede gösterilecek hedef noktalar (ENU, m). */ markers: Array<[number, number, number]>
  starter: Bi
  evaluate(r: RunResult): Evaluation
}

const f = (x: number, d = 2) => x.toFixed(d)
const fl = (x: number, lang: 'tr' | 'en', d = 2) => (lang === 'tr' ? f(x, d).replace('.', ',') : f(x, d))

function finish(checks: Check[], passScore: number, error?: string | null): Evaluation {
  const score = Math.round(checks.reduce((a, c) => a + c.points, 0))
  const fails = checks.filter((c) => !c.ok)
  const passed = score >= passScore && !fails.some((c) => c.id === 'crash' || c.id === 'rule')
  const tr = [passed ? `Geçtin: ${score}/100 puan.` : `Henüz geçmedin: ${score}/100 puan (en az ${passScore} gerekli).`]
  const en = [passed ? `Passed: ${score}/100 points.` : `Not yet: ${score}/100 points (${passScore} needed).`]
  if (error) { tr.push(`Program hata verdi: ${error.split('\n').filter(Boolean).slice(-1)[0]}`); en.push(`The program raised an error: ${error.split('\n').filter(Boolean).slice(-1)[0]}`) }
  for (const c of checks) { const m = `${c.ok ? '✓' : '✗'} ${c.msg.tr} (${Math.round(c.points)}/${c.max})`; tr.push(m); en.push(`${c.ok ? '✓' : '✗'} ${c.msg.en} (${Math.round(c.points)}/${c.max})`) }
  return { score, passed, checks, feedback: { tr: tr.join('\n'), en: en.join('\n') } }
}

/** Doğrusal puan: err ≤ good → tam, err ≥ bad → 0. */
const ramp = (err: number, good: number, bad: number) => (err <= good ? 1 : err >= bad ? 0 : 1 - (err - good) / (bad - good))

const usedHigh = (c: Record<string, number>) => ['takeoff', 'goto', 'land', 'set_attitude', 'set_velocity'].filter((k) => (c[k] ?? 0) > 0)

// ---------------------------------------------------------------- görev 1: 1 m'ye kalk, 5 s tut

export interface HoldReport { reachedAt: number | null; holdMs: number; maxErr: number; drift: number; heldFull: boolean }

/** Hedef irtifaya (±tol) ilk girilen andan sonra hold saniye boyunca irtifa hatası ve yatay kayma. */
export function holdReport(t: Sample[], target: number, tol: number, hold: number): HoldReport {
  // pencere, hedefe yarı toleransla yerleşildiği andan başlar (tırmanış sırasında geçerken sayılmaz); ulaşma ise ±tol içine girmektir
  const i0 = t.findIndex((s) => Math.abs(s.z - target) <= tol / 2)
  if (i0 >= 0 && !t.some((s) => Math.abs(s.z - target) <= tol)) return { reachedAt: null, holdMs: 0, maxErr: Infinity, drift: Infinity, heldFull: false }
  if (i0 < 0) return { reachedAt: null, holdMs: 0, maxErr: Infinity, drift: Infinity, heldFull: false }
  const t0 = t[i0].t
  let maxErr = 0, drift = 0, lastT = t0
  for (let i = i0; i < t.length && t[i].t <= t0 + hold; i++) {
    maxErr = Math.max(maxErr, Math.abs(t[i].z - target))
    drift = Math.max(drift, Math.hypot(t[i].x - t[i0].x, t[i].y - t[i0].y))
    lastT = t[i].t
  }
  return { reachedAt: t0, holdMs: lastT - t0, maxErr, drift, heldFull: lastT - t0 >= hold - 0.06 }
}

const hover: TaskDef = {
  id: 'hover',
  level: 1,
  title: { tr: '1 m’ye kalk ve 5 s tut', en: 'Take off to 1 m and hold 5 s' },
  brief: {
    tr: 'Drone’u 1 m irtifaya çıkar ve 5 saniye boyunca bu irtifada tut. Hedefe ulaştıktan sonra irtifa hatası 10 cm’den küçük kalmalı. Sonunda in.',
    en: 'Climb to 1 m and hold that altitude for 5 seconds. After reaching it the altitude error must stay under 10 cm. Land at the end.',
  },
  passScore: 70,
  scenario: { maxSimTime: 40 },
  markers: [[0, 0, 1]],
  starter: {
    tr: `import macx_drone as drone

drone.takeoff(1.0)   # 1 m'ye kalk
drone.wait(5)        # 5 saniye tut
x, y, z = drone.position()
print("konum:", round(x, 2), round(y, 2), round(z, 2))
drone.land()
`,
    en: `import macx_drone as drone

drone.takeoff(1.0)   # climb to 1 m
drone.wait(5)        # hold for 5 seconds
x, y, z = drone.position()
print("position:", round(x, 2), round(y, 2), round(z, 2))
drone.land()
`,
  },
  evaluate(r) {
    const h = holdReport(r.trajectory, 1, 0.1, 5)
    const reached = h.reachedAt !== null
    const last = r.trajectory[r.trajectory.length - 1]
    const checks: Check[] = [
      { id: 'reach', ok: reached, points: reached ? 25 : 0, max: 25, msg: reached ? { tr: `1 m’ye ±10 cm içinde ${f(h.reachedAt!, 1)} s’de ulaştı`, en: `reached 1 m ±10 cm at ${f(h.reachedAt!, 1)} s` } : { tr: '1 m’ye (±10 cm) hiç ulaşamadı: takeoff(1.0) çağırdın mı?', en: 'never reached 1 m (±10 cm): did you call takeoff(1.0)?' } },
      { id: 'hold', ok: h.heldFull, points: reached ? 25 * Math.min(1, h.holdMs / 5) : 0, max: 25, msg: h.heldFull ? { tr: '5 s boyunca yerinde kaldı', en: 'held for the full 5 s' } : { tr: `yalnız ${f(h.holdMs, 1)} s tutuldu; 5 s gerekli (wait(5) ekle)`, en: `held only ${f(h.holdMs, 1)} s; 5 s needed (add wait(5))` } },
      { id: 'err', ok: reached && h.maxErr < 0.1, points: reached ? 30 * ramp(h.maxErr, 0.05, 0.1) : 0, max: 30, msg: { tr: `tutma sırasındaki en büyük irtifa hatası ${reached ? f(h.maxErr * 100, 1) : '—'} cm (hedef < 10 cm)`, en: `largest altitude error while holding ${reached ? f(h.maxErr * 100, 1) : '—'} cm (target < 10 cm)` } },
      { id: 'land', ok: !!last && last.z < 0.05, points: last && last.z < 0.05 ? 10 : 0, max: 10, msg: { tr: 'yumuşakça indi', en: 'landed' } },
      { id: 'crash', ok: !r.crashed, points: r.crashed ? 0 : 10, max: 10, msg: { tr: 'sert çarpma yok', en: 'no hard impact' } },
    ]
    return finish(checks, this.passScore, r.error)
  },
}

// ---------------------------------------------------------------- görev 2: 2 m kare

const SQUARE: Array<[number, number]> = [[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]
const SQ_ALT = 1

/** (px,py) noktasının [a,b] doğru parçasına uzaklığı. */
function segDist(px: number, py: number, a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy
  const u = L === 0 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L))
  return Math.hypot(px - (a[0] + u * dx), py - (a[1] + u * dy))
}

export interface SquareReport { corners: boolean[]; maxDev: number; altErr: number; airborneSamples: number }
export function squareReport(t: Sample[], cornerTol = 0.25): SquareReport {
  // köşeler sırayla ziyaret edilmeli (zaman sıralı), irtifa SQ_ALT ± 0,3
  const corners: boolean[] = []
  let from = 0
  for (const c of SQUARE.slice(1)) {
    let hit = -1
    for (let i = from; i < t.length; i++) if (Math.hypot(t[i].x - c[0], t[i].y - c[1]) <= cornerTol && Math.abs(t[i].z - SQ_ALT) <= 0.3) { hit = i; break }
    corners.push(hit >= 0)
    if (hit >= 0) from = hit
    else break
  }
  while (corners.length < 4) corners.push(false)
  // irtifa hatası yalnız seyirde: hedefe ilk varıştan (±10 cm) son ulaşılan köşeye kadar; kalkış ve iniş sayılmaz
  const reach = t.findIndex((s) => Math.abs(s.z - SQ_ALT) <= 0.1)
  const cruise = reach >= 0 && from > reach ? t.slice(reach, from + 1) : []
  // yol sapması: yüksekte (> 0,5 m) örneklerin karenin kenarlarına uzaklığı
  const air = t.filter((s) => s.z > 0.5)
  let maxDev = 0, altErr = 0
  for (const s of air) {
    maxDev = Math.max(maxDev, Math.min(...[0, 1, 2, 3].map((k) => segDist(s.x, s.y, SQUARE[k], SQUARE[k + 1]))))
  }
  for (const s of cruise) altErr = Math.max(altErr, Math.abs(s.z - SQ_ALT))
  return { corners, maxDev: air.length ? maxDev : Infinity, altErr: cruise.length ? altErr : Infinity, airborneSamples: air.length }
}

const square: TaskDef = {
  id: 'square',
  level: 1,
  title: { tr: '2 m kare çiz', en: 'Fly a 2 m square' },
  brief: {
    tr: '1 m irtifada kenarı 2 m olan bir kare uç: (0,0) → (2,0) → (2,2) → (0,2) → (0,0). Köşelere 25 cm içinde, sırayla uğra; kenarlardan 30 cm’den fazla sapma. Sonunda in.',
    en: 'Fly a square with 2 m sides at 1 m altitude: (0,0) → (2,0) → (2,2) → (0,2) → (0,0). Visit each corner within 25 cm, in order; do not stray more than 30 cm from the edges. Land at the end.',
  },
  passScore: 70,
  scenario: { maxSimTime: 90 },
  markers: [[0, 0, 1], [2, 0, 1], [2, 2, 1], [0, 2, 1]],
  starter: {
    tr: `import macx_drone as drone

drone.takeoff(1.0)
# köşeler: (x doğu, y kuzey, z yukarı)
for x, y in [(2, 0), (2, 2), (0, 2), (0, 0)]:
    drone.goto(x, y, 1.0)
drone.land()
`,
    en: `import macx_drone as drone

drone.takeoff(1.0)
# corners: (x east, y north, z up)
for x, y in [(2, 0), (2, 2), (0, 2), (0, 0)]:
    drone.goto(x, y, 1.0)
drone.land()
`,
  },
  evaluate(r) {
    const s = squareReport(r.trajectory)
    const n = s.corners.filter(Boolean).length
    const last = r.trajectory[r.trajectory.length - 1]
    const landed = !!last && last.z < 0.05 && n === 4
    const dev = s.maxDev
    const checks: Check[] = [
      { id: 'corners', ok: n === 4, points: n * 12, max: 48, msg: { tr: `${n}/4 köşeye sırayla uğradı${n < 4 ? ` (ilk eksik: ${s.corners.indexOf(false) + 1}. köşe)` : ''}`, en: `visited ${n}/4 corners in order${n < 4 ? ` (first missing: corner ${s.corners.indexOf(false) + 1})` : ''}` } },
      { id: 'path', ok: dev < 0.3, points: n > 0 ? 22 * ramp(dev, 0.1, 0.3) : 0, max: 22, msg: { tr: `kenarlardan en büyük sapma ${Number.isFinite(dev) ? f(dev * 100, 0) : '—'} cm (hedef < 30 cm)`, en: `largest deviation from the edges ${Number.isFinite(dev) ? f(dev * 100, 0) : '—'} cm (target < 30 cm)` } },
      { id: 'alt', ok: s.altErr < 0.3, points: n > 0 ? 10 * ramp(s.altErr, 0.1, 0.3) : 0, max: 10, msg: { tr: `irtifa 1 m’de kaldı (en büyük hata ${Number.isFinite(s.altErr) ? f(s.altErr * 100, 0) : '—'} cm)`, en: `altitude stayed near 1 m (largest error ${Number.isFinite(s.altErr) ? f(s.altErr * 100, 0) : '—'} cm)` } },
      { id: 'land', ok: landed, points: landed ? 10 : 0, max: 10, msg: { tr: 'turu bitirip indi', en: 'finished the lap and landed' } },
      { id: 'crash', ok: !r.crashed, points: r.crashed ? 0 : 10, max: 10, msg: { tr: 'sert çarpma yok', en: 'no hard impact' } },
    ]
    return finish(checks, this.passScore, r.error)
  },
}

// ---------------------------------------------------------------- görev 3: kendi PID'inle irtifa tut

const PID_TARGET = 1.5

const pidAlt: TaskDef = {
  id: 'pid-alt',
  level: 3,
  title: { tr: 'Kendi PID’inle irtifa tut', en: 'Hold altitude with your own PID' },
  brief: {
    tr: 'takeoff/goto/set_attitude kapalı: yalnız set_motors(), baro() ve imu() var. Kendi PID’ini yazıp drone’u 1,5 m’ye çıkar ve 5 s tut. Aşma %25’i, kalıcı hata 5 cm’yi geçmesin. Kütle bilgisi sınırlı: 0,15 kg ek yük var, integral terimi gerekebilir.',
    en: 'takeoff/goto/set_attitude are disabled: only set_motors(), baro() and imu() are available. Write your own PID to climb to 1.5 m and hold it. Overshoot under 25%, steady error under 5 cm. A 0.15 kg payload is unknown to you, so you may need an integral term.',
  },
  passScore: 70,
  scenario: { maxSimTime: 25, payloadKg: 0.15, seed: 3, forbid: ['takeoff', 'goto', 'land', 'set_attitude', 'set_velocity'] },
  markers: [[0, 0, PID_TARGET]],
  starter: {
    tr: `import macx_drone as drone

TARGET = 1.5          # hedef irtifa, m
KP, KI, KD = 0.2, 0.0, 0.15   # bunları ayarla!

integral = 0.0
prev = drone.baro()
deriv = 0.0
while drone.now() < 12:
    h = drone.baro()                 # ölçüm (gürültülü)
    err = TARGET - h
    integral += err * drone.DT
    raw = -(h - prev) / drone.DT     # ölçümün türevi (gürültüyü büyütür)
    deriv += 0.1 * (raw - deriv)     # alçak geçiren süzgeç
    prev = h
    u = drone.HOVER + KP * err + KI * integral + KD * deriv
    u = max(0.0, min(1.0, u))
    drone.set_motors([u, u, u, u])   # dört motora aynı gaz
    drone.step()                     # 0.01 s ilerle
`,
    en: `import macx_drone as drone

TARGET = 1.5          # target altitude, m
KP, KI, KD = 0.2, 0.0, 0.15   # tune these!

integral = 0.0
prev = drone.baro()
deriv = 0.0
while drone.now() < 12:
    h = drone.baro()                 # measurement (noisy)
    err = TARGET - h
    integral += err * drone.DT
    raw = -(h - prev) / drone.DT     # derivative of the measurement (amplifies noise)
    deriv += 0.1 * (raw - deriv)     # low-pass filter
    prev = h
    u = drone.HOVER + KP * err + KI * integral + KD * deriv
    u = max(0.0, min(1.0, u))
    drone.set_motors([u, u, u, u])   # same throttle on all four motors
    drone.step()                     # advance 0.01 s
`,
  },
  evaluate(r) {
    const t = r.trajectory
    const banned = usedHigh(r.calls)
    const rule = banned.length === 0 && (r.calls.set_motors ?? 0) > 0
    const peak = t.reduce((m, s) => Math.max(m, s.z), 0)
    const over = Math.max(0, (peak - PID_TARGET) / PID_TARGET) * 100
    const reachIdx = t.findIndex((s) => s.z >= 0.9 * PID_TARGET)
    const reached = reachIdx >= 0
    const tEnd = t.length ? t[t.length - 1].t : 0
    const tail = t.filter((s) => s.t >= tEnd - 3)
    const steady = tail.length ? Math.abs(tail.reduce((a, s) => a + s.z, 0) / tail.length - PID_TARGET) : Infinity
    const tailMaxDev = tail.length ? Math.max(...tail.map((s) => Math.abs(s.z - PID_TARGET))) : Infinity
    const longEnough = tEnd >= 8
    const checks: Check[] = [
      { id: 'rule', ok: rule, points: rule ? 10 : 0, max: 10, msg: banned.length ? { tr: `yüksek seviye komut kullandın (${banned.join(', ')}); görev kendi PID’ini istiyor`, en: `you used high-level commands (${banned.join(', ')}); this task needs your own PID` } : { tr: 'yalnız set_motors ile kontrol edildi', en: 'controlled with set_motors only' } },
      { id: 'reach', ok: reached && !r.crashed, points: reached ? 20 : 0, max: 20, msg: { tr: reached ? `1,5 m’nin %90’ına ${f(t[reachIdx].t, 1)} s’de ulaştı` : 'hedefe yaklaşamadı: gazı HOVER (0.5) civarında başlat ve hata arttıkça artır', en: reached ? `reached 90% of 1.5 m at ${f(t[reachIdx].t, 1)} s` : 'never got close: start the throttle near HOVER (0.5) and raise it with the error' } },
      { id: 'overshoot', ok: reached && over <= 25, points: reached ? 20 * ramp(over, 10, 25) : 0, max: 20, msg: { tr: `aşma %${fl(over, 'tr', 0)} (hedef ≤ %25); aşma büyükse KD’yi artır ya da KP’yi düşür`, en: `overshoot ${f(over, 0)}% (target ≤ 25%); if large raise KD or lower KP` } },
      { id: 'steady', ok: longEnough && steady <= 0.05, points: longEnough ? 25 * ramp(steady, 0.02, 0.05) : 0, max: 25, msg: { tr: `kalıcı hata ${Number.isFinite(steady) ? f(steady * 100, 1) : '—'} cm (hedef ≤ 5 cm); ek yük için KI gerekli olabilir; program ≥ 8 s sürmeli`, en: `steady-state error ${Number.isFinite(steady) ? f(steady * 100, 1) : '—'} cm (target ≤ 5 cm); the payload may need KI; run for ≥ 8 s` } },
      { id: 'calm', ok: longEnough && tailMaxDev <= 0.1, points: longEnough ? 15 * ramp(tailMaxDev, 0.05, 0.1) : 0, max: 15, msg: { tr: `son 3 s’deki salınım ${Number.isFinite(tailMaxDev) ? f(tailMaxDev * 100, 1) : '—'} cm`, en: `oscillation in the last 3 s ${Number.isFinite(tailMaxDev) ? f(tailMaxDev * 100, 1) : '—'} cm` } },
      { id: 'crash', ok: !r.crashed, points: r.crashed ? 0 : 10, max: 10, msg: { tr: 'sert çarpma yok', en: 'no hard impact' } },
    ]
    return finish(checks, this.passScore, r.error)
  },
}

export const DRONE_TASKS: TaskDef[] = [hover, square, pidAlt]
export const taskById = (id: string) => DRONE_TASKS.find((t) => t.id === id)
