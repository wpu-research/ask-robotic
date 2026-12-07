// "Python'dan kontrol": kullanıcının Python `control(obs)` işlevi planı (istenen ivme) verir; itki/eğim çevirisi ve sınırlar
// TypeScript'te kalır. Pyodide ayrı bir worker'da çalışır (py-worker.ts); burada yalnız saf mantık var (DOM yok, Pyodide yok):
// harness metni, örnek kod, gözlem → JSON, yanıt doğrulama ve asenkron planlayıcı. Taşıma (worker) arayüzle takılır, testte sahte olur.
import { sanitizePlan, type Obs, type Plan } from './controller'
import type { Planner } from './sim'

/** Kullanıcı kodundan sonra aynı ad alanında çalışır: JSON gözlemi sözlüğe çevirir, control() sonucunu JSON yapar. */
export const WHOOP_PY_HARNESS = `
import json as _json
def __whoop_call(_s):
    _r = control(_json.loads(_s))
    if _r is None:
        return "null"
    if isinstance(_r, (tuple, list)):
        _r = dict(zip(("ax", "ay", "az", "yaw"), _r))
    return _json.dumps({k: float(v) for k, v in dict(_r).items() if k in ("ax", "ay", "az", "yaw")})
`

export const WHOOP_PY_EXAMPLE_TR = `# Python'dan kontrol: drone'u pist üzerinde SEN uçurursun.
# control(obs) saniyede ~50 kez çağrılır (yalnızca UÇUŞ fazında). Girdi: kamera + IMU'dan KESTİRİLEN durum
# (gerçek konumu bilmezsin). Çıktı: istenen ivme ax, ay, az (m/s², x doğu, y kuzey, z yukarı) ve bakış yönü yaw (rad).
# Eğim, itki ve kumanda çubuklarına çevirmeyi simülatör yapar (55° eğim sınırı dahil).
#
# obs["pos"], obs["vel"]      kestirilen konum / hız   obs["fix"]  kapı köşeleri görüldü mü
# obs["lookahead"]            pistte ileri bakış noktası   obs["v_ref"]  eğriliğe göre önerilen hız
# obs["path_point"], obs["path_tangent"], obs["curvature"]   pistte en yakın nokta, teğet, eğrilik
# obs["target_yaw"]           sıradaki kapıya bakış açısı   obs["gates"]  kapı haritası [{x, y, yaw, dir}]
import math

KP_V = 4.0      # hız hatası kazancı
KP_P = 5.0      # pistten sapma kazancı
KP_Z = 6.0      # irtifa kazancı
KD_Z = 4.0
Z_TARGET = 0.6  # kapı merkezi yüksekliği (m)

def control(obs):
    px, py, pz = obs["pos"]
    vx, vy, vz = obs["vel"]
    # ileri bakış noktasına doğru, v_ref hızıyla
    dx = obs["lookahead"][0] - px
    dy = obs["lookahead"][1] - py
    d = math.hypot(dx, dy) or 1.0
    dx, dy = dx / d, dy / d
    v = math.hypot(vx, vy)
    k = obs["curvature"]
    tx, ty = obs["path_tangent"]
    cx, cy = obs["path_point"]
    # istenen ivme = hız hatası + pistten sapma + virajlarda merkezcil ileri besleme
    ax = KP_V * (dx * obs["v_ref"] - vx) + KP_P * (cx - px) + v * v * k * (-ty)
    ay = KP_V * (dy * obs["v_ref"] - vy) + KP_P * (cy - py) + v * v * k * tx
    az = KP_Z * (Z_TARGET - pz) - KD_Z * vz
    return {"ax": ax, "ay": ay, "az": az, "yaw": obs["target_yaw"]}
`

export const WHOOP_PY_EXAMPLE_EN = `# Control from Python: YOU fly the drone along the track.
# control(obs) is called about 50 times per second (in the FLIGHT phase only). Input: the state ESTIMATED from the camera + IMU
# (you do not know the true position). Output: desired acceleration ax, ay, az (m/s^2; x east, y north, z up) and heading yaw (rad).
# The simulator turns this into tilt, thrust and stick commands (including the 55 degree tilt limit).
#
# obs["pos"], obs["vel"]      estimated position / velocity   obs["fix"]  gate corners seen?
# obs["lookahead"]            look-ahead point on the track   obs["v_ref"]  speed advised by the curvature
# obs["path_point"], obs["path_tangent"], obs["curvature"]   nearest track point, tangent, curvature
# obs["target_yaw"]           bearing to the next gate        obs["gates"]  gate map [{x, y, yaw, dir}]
import math

KP_V = 4.0      # velocity error gain
KP_P = 5.0      # cross-track gain
KP_Z = 6.0      # altitude gain
KD_Z = 4.0
Z_TARGET = 0.6  # gate centre height (m)

def control(obs):
    px, py, pz = obs["pos"]
    vx, vy, vz = obs["vel"]
    # head for the look-ahead point at speed v_ref
    dx = obs["lookahead"][0] - px
    dy = obs["lookahead"][1] - py
    d = math.hypot(dx, dy) or 1.0
    dx, dy = dx / d, dy / d
    v = math.hypot(vx, vy)
    k = obs["curvature"]
    tx, ty = obs["path_tangent"]
    cx, cy = obs["path_point"]
    # desired acceleration = velocity error + cross-track error + centripetal feed-forward in turns
    ax = KP_V * (dx * obs["v_ref"] - vx) + KP_P * (cx - px) + v * v * k * (-ty)
    ay = KP_V * (dy * obs["v_ref"] - vy) + KP_P * (cy - py) + v * v * k * tx
    az = KP_Z * (Z_TARGET - pz) - KD_Z * vz
    return {"ax": ax, "ay": ay, "az": az, "yaw": obs["target_yaw"]}
`

/** Gözlemi Python'a gidecek JSON'a çevirir (sayılar 4 ondalık: kısa ve yeterli). */
export function obsToJson(o: Obs): string {
  const r = (x: number) => Math.round(x * 1e4) / 1e4
  const v2 = (a: readonly number[]) => a.map(r)
  return JSON.stringify({
    t: r(o.t), pos: v2(o.pos), vel: v2(o.vel), fix: o.fix, psi: r(o.psi), vmax: o.vmax,
    next_gate: o.next_gate, target_gate: o.target_gate, path_point: v2(o.path_point), path_tangent: v2(o.path_tangent),
    curvature: r(o.curvature), lookahead: v2(o.lookahead), v_ref: r(o.v_ref), target_yaw: r(o.target_yaw),
    gates: o.gates.map((g) => ({ x: r(g.x), y: r(g.y), yaw: r(g.yaw), dir: g.dir })),
  })
}

/** Python'un döndürdüğü JSON → doğrulanmış plan (NaN/sonsuz/eksik: null → yerleşik plana düşülür). */
export function parsePlan(json: string, fallbackYaw: number): Plan | null {
  try { return sanitizePlan(JSON.parse(json) as Partial<Plan> | null, fallbackYaw) } catch { return null }
}

/** Taşıma: gözlem JSON'u gider, yanıt JSON'u gelir (worker ya da test için sahte). */
export interface PlanTransport { call(obsJson: string): Promise<string> }

export type PyState = 'idle' | 'running' | 'error'

/**
 * Asenkron planlayıcı: sim.planner olarak takılır. Her `periodS` benzetim saniyesinde (varsayılan 20 ms = 50 Hz) bir gözlem
 * gönderir (önceki yanıt gelmediyse atlar), en son geçerli planı tutar. Yanıt gecikmesi gerçek bir eşlik bilgisayarı gibi
 * komuta gecikme ekler. Hata olursa durur ve null döner: yerleşik denetleyiciye düşülür; `error` doluysa arayüz gösterir.
 */
export class PythonPlanner {
  state: PyState = 'idle'
  error: string | null = null
  calls = 0
  replies = 0
  /** Son çağrının gidiş-dönüş süresi ve ortalaması, ms (arayüz). */ lastMs = 0; avgMs = 0
  private latest: Plan | null = null
  private inflight: Promise<void> | null = null
  private lastSend = -Infinity
  constructor(private tr: PlanTransport, public periodS = 0.02, private clock: () => number = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())) {}

  /** sim.planner = py.planner */
  planner: Planner = (obs) => {
    if (this.state === 'error') return null
    if (!this.inflight && obs.t - this.lastSend >= this.periodS - 1e-9) {
      this.lastSend = obs.t
      this.send(obs)
    }
    return this.latest
  }

  private send(obs: Obs) {
    const t0 = this.clock()
    this.calls++
    this.state = 'running'
    this.inflight = this.tr.call(obsToJson(obs)).then((out) => {
      const p = parsePlan(out, obs.target_yaw)
      this.lastMs = this.clock() - t0
      this.avgMs = this.replies ? (this.avgMs * this.replies + this.lastMs) / (this.replies + 1) : this.lastMs
      this.replies++
      if (p) this.latest = p
      else if (out.trim() !== 'null') this.fail('control(obs) geçersiz sonuç döndürdü / returned an invalid result: ' + out.slice(0, 80))
    }, (e: unknown) => this.fail(String((e as Error)?.message ?? e))).finally(() => { this.inflight = null })
  }

  private fail(msg: string) { this.state = 'error'; this.error = msg; this.latest = null }

  /** Uçuştaki çağrının bitmesini bekler (başsız testlerde sim adımları arasında). */
  async idle() { if (this.inflight) await this.inflight }

  reset() { this.latest = null; this.lastSend = -Infinity }
}
