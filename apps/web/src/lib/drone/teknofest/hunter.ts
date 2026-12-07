// Avcı Drone otonom görevi (Python): öğrencinin kodu macx_drone ile uçar; macx_hunter bozuk GNSS beslemesini ve "kamera dedektörünü"
// verir. Değerlendirme uçuş izinden (yörünge örnekleri) yapılır: her örnek bir kamera karesidir (20 Hz), kilit/vuruş/ceza saf
// kurallardan (avci.ts) hesaplanır. DOM yok.
import type { DroneSim, Sample } from '../pyodide/bridge'
import { DEG } from '../physics'
import {
  AVCI_DEFAULTS, AVCI_RULES, GnssFeed, LockTracker, checkFrame, defaultCam, idealLockBox, scoreAvci, targetScreenBox, targetState,
  type Box, type RouteKind, type TargetCfg,
} from './avci'
import type { V3 } from './common'
import type { ScoreResult } from './lise'

export const HUNTER_SEED = 11
/** Python görevinde drone alanın güneyinden başlar (ENU: x doğu, y kuzey). */
export const HUNTER_START_ENU: [number, number, number] = [AVCI_DEFAULTS.startE, AVCI_DEFAULTS.startN, 0]

const cfgFor = (route: RouteKind = AVCI_DEFAULTS.route): TargetCfg => ({ route, radiusM: AVCI_DEFAULTS.routeRadiusM, speedMs: AVCI_DEFAULTS.targetSpeedMs, altM: AVCI_DEFAULTS.targetAltM })
const enu = (p: V3): [number, number, number] => [p[1], p[0], -p[2]]
const ned = (s: Sample): V3 => [s.y, s.x, -s.z]
const attOf = (s: Sample): V3 => [s.roll * DEG, s.pitch * DEG, s.yaw * DEG]

/** DroneSim'e eklenen native işlevler: target_gnss() ve detect(). */
export function hunterExtra(seed = HUNTER_SEED, route?: RouteKind) {
  const cfg = cfgFor(route), feed = new GnssFeed(seed), cam = defaultCam()
  return (sim: DroneSim) => ({
    /** [fix, x, y, z] ENU; fix = 0 → veri yok. */
    target_gnss: () => {
      const r = feed.read(sim.time, (s) => targetState(s, cfg).pos)
      if (!r.fix || !r.pos) return [0, 0, 0, 0]
      const e = enu(r.pos)
      return [1, e[0], e[1], e[2]]
    },
    /** [var, cx, cy, genişlik, yükseklik] (ekran uzayı 0..1, y aşağı); hedef görünmüyorsa var = 0. */
    detect: () => {
      const q = sim.q
      const b = targetScreenBox(q.pos, q.att, cam, targetState(sim.time, cfg))
      if (!b) return [0, 0, 0, 0, 0]
      return [1, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.x1 - b.x0, b.y1 - b.y0]
    },
  })
}

export const MACX_HUNTER_PY = `"""macx_hunter: Avcı Drone görevi (TEKNOFEST), macx_drone ile birlikte kullanılır.
Hedef: sabit kanat uçak (kanat açıklığı 1,718 m), daire rotasında uçar. GNSS verisi kasıtlı bozuktur.
Kamera: FOV 125°, 25° yukarı eğik. Kilit: hedef ekranın ortadaki %50 x %80'inde ve en az %5 genişlikte iken
10 s'lik pencerede toplam 5 s. Kilit sonrası hedefe çarp (yarıçap 1 m). Alan 400 x 400 m, irtifa 10-120 m.
"""
import _macx_hunter_native as _n

def _l(x):
    return list(x.to_py()) if hasattr(x, "to_py") else list(x)

def target_gnss():
    """Hedefin bozuk GNSS konumu (x doğu, y kuzey, z yukarı) ya da veri yoksa None. Sıçrama (20-80 m) ve kayıp içerir."""
    v = _l(_n.target_gnss())
    return (v[1], v[2], v[3]) if v[0] else None

def detect():
    """Kamera görüntüsünde hedef: (cx, cy, genişlik, yükseklik) ekran uzayında 0..1 (y aşağı); görünmüyorsa None."""
    v = _l(_n.detect())
    return (v[1], v[2], v[3], v[4]) if v[0] else None
`

export interface HunterReport extends ScoreResult {
  lockAt: number | null
  hitAt: number | null
  cruiseDone: boolean
  boundsViolations: number
  lockSeconds: number
  /** Örnek sayısı ve hedefi vuruş alanında görülen kare sayısı. */
  frames: number
  visibleFrames: number
  minDistM: number
}

const segMinDist = (a: V3, b: V3, c: V3) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1] + (c[2] - a[2]) * d[2]) / l2))
  return Math.hypot(a[0] + t * d[0] - c[0], a[1] + t * d[1] - c[1], a[2] + t * d[2] - c[2])
}

/** Uçuş izinden Avcı puanı: kamera kareleri → kilit sayacı → vuruş → ceza. */
export function evaluateHunter(traj: Sample[], route?: RouteKind): HunterReport {
  const cfg = cfgFor(route), cam = defaultCam()
  const tracker = new LockTracker(0.05)
  const half = AVCI_DEFAULTS.arenaM / 2
  let lockAtT: number | null = null, hitAt: number | null = null, cruise = false, oob = false, bounds = 0, frames = 0, visible = 0, minDist = Infinity

  // inişe geçiş: son kez 10 m'nin üstünde olunan örnekten sonrası (alçalma) irtifa ihlali sayılmaz
  let iLand = traj.length - 1
  const last = traj[traj.length - 1]
  if (last && last.z < 0.5) { iLand = -1; for (let i = 0; i < traj.length; i++) if (traj[i].z >= AVCI_RULES.altMinM) iLand = i }
  let armed = false
  for (let i = 0; i < traj.length; i++) {
    const s = traj[i], p = ned(s)
    if (s.z >= AVCI_RULES.altMinM) armed = true
    const out = Math.abs(p[0]) > half || Math.abs(p[1]) > half || s.z > AVCI_RULES.altMaxM || (armed && i <= iLand && s.z > 0.3 && s.z < AVCI_RULES.altMinM)
    if (out && !oob) bounds++
    oob = out
    const tg = targetState(s.t, cfg)
    const [cn, ce] = [0, 0]
    if (!cruise && s.z >= AVCI_RULES.altMinM && Math.hypot(p[0] - cn, p[1] - ce) <= cfg.radiusM + AVCI_DEFAULTS.cruiseRegionM) cruise = true
    const dist = Math.hypot(p[0] - tg.pos[0], p[1] - tg.pos[1], p[2] - tg.pos[2])
    minDist = Math.min(minDist, dist)
    const box: Box | null = targetScreenBox(p, attOf(s), cam, tg)
    const chk = checkFrame(box, box ? idealLockBox(box) : null)
    frames++; if (chk.valid) visible++
    tracker.push(chk.valid)
    if (tracker.achievedAt !== null && lockAtT === null) lockAtT = s.t
    if (tracker.achievedAt !== null && hitAt === null && i > 0) {
      const prev = ned(traj[i - 1]), tp = targetState(s.t, cfg).pos
      if (segMinDist(prev, p, tp) <= AVCI_DEFAULTS.hitRadiusM) hitAt = s.t
    }
    if (hitAt !== null) break
  }
  const score = scoreAvci({ lockAchieved: tracker.achievedAt !== null, hit: hitAt !== null, cruiseDone: cruise, hitTimeS: hitAt, falseLocks: 0, boundsViolations: bounds })
  return { ...score, lockAt: lockAtT, hitAt, cruiseDone: cruise, boundsViolations: bounds, lockSeconds: tracker.validSeconds, frames, visibleFrames: visible, minDistM: minDist }
}
