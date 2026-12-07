// Python ↔ uçuş fiziği köprüsü (DOM yok, Pyodide yok; saf TypeScript, vitest ile test edilir).
// Öğrencinin `macx_drone` modülü bu sınıfın metotlarını çağırır; her çağrı SENKRON olarak benzetim zamanını ilerletir.
// Fizik lib/drone/flight3d.ts'teki quadStep + AttitudeCtrl ile adımlanır (burada yalnız sarmalanır).
//
// Koordinatlar öğrenci için ENU: x doğu, y kuzey, z yukarı (m). İç durum NED'dir (flight3d): pos = [kuzey, doğu, aşağı].
// Açılar derece. roll > 0 sağ taraf aşağı, pitch > 0 burun yukarı, yaw_rate > 0 yukarıdan bakınca saat yönü.
// Gaz (thrust) 0..1: toplam azami itkinin oranı; 0,5 ≈ askıda kalma (azami itki = 2 × ağırlık).
//
// Seviyeler: 1 = takeoff/goto/land/position/wait/turn_to, 2 = set_attitude/set_velocity, 3 = set_motors/imu/baro.
// Yüksek seviye (1-2) her zaman erişilebilir değildir: maxLevel altındaki çağrılar çalışır, üstündekiler hata verir.
import { DEG, G, clamp, mixQuadX, rng, Pid } from '../physics'
import { AttitudeCtrl, QUAD_DEFAULTS, quadInit, quadStep, torqueToMix, type QuadParams, type QuadState, type V3 } from '../flight3d'

export type Level = 1 | 2 | 3
export type Mode = 'idle' | 'position' | 'velocity' | 'attitude' | 'motors'

/** Yörünge örneği: konum ENU (m), açılar derece, motor komutları 0..1 (M1..M4). */
export interface Sample { t: number; x: number; y: number; z: number; roll: number; pitch: number; yaw: number; m: [number, number, number, number] }

export interface SimOptions {
  /** İzin verilen en yüksek API seviyesi (varsayılan 3). */ maxLevel?: Level
  /** Rüzgâr, m/s (x doğu, y kuzey). */ wind?: [number, number]
  /** Kontrolcünün bilmediği ek yük, kg. */ payloadKg?: number
  /** Öğrencinin kendi drone'u (Drone Lab): fizik parametrelerini geçersiz kılar; verilmezse QUAD_DEFAULTS. */ quad?: Partial<QuadParams>
  /** Sensör gürültüsü tohumu. */ seed?: number
  /** Toplam benzetim süresi sınırı, s (sonsuz döngü koruması). */ maxSimTime?: number
  /** Gerçek zaman sınırı: true dönerse çalıştırma durdurulur. */ expired?: () => boolean
  /** Başlangıç konumu ENU, m. */ start?: [number, number, number]
  /** Bu görevde yasak API işlevleri (ör. kendi PID'ini yazdıran görevde takeoff/goto). */ forbid?: string[]
  /** Göreve özel ek native işlevler (ör. TEKNOFEST Avcı: target_gnss, detect); api() çıktısına eklenir. Mevcut API'yi bozmaz. */ extra?: (sim: DroneSim) => Record<string, (...args: never[]) => unknown>
}

export class DroneError extends Error { constructor(msg: string, public kind: 'level' | 'limit' | 'timeout' | 'unstable' | 'arg' = 'arg') { super(msg); this.name = 'DroneError' } }

export const PHYS_DT = 0.002
/** Öğrencinin step() çağrısının süresi (100 Hz). */
export const CTRL_DT = 0.01
const SAMPLE_DT = 0.05
const MAX_SAMPLES = 6000
const CRASH_SPEED = 2.5

const finite = (x: unknown, name: string): number => {
  const v = Number(x)
  if (!Number.isFinite(v)) throw new DroneError(`${name}: sayı bekleniyor / expected a number`, 'arg')
  return v
}

export class DroneSim {
  readonly p: QuadParams
  readonly q: QuadState
  readonly maxLevel: Level
  readonly maxSimTime: number
  readonly trajectory: Sample[] = []
  /** API çağrı sayıları (değerlendirici hangi seviyenin kullanıldığına bakar). */
  readonly calls: Record<string, number> = {}
  crashed = false
  crashSpeed = 0
  flipped = false
  landed = false
  mode: Mode = 'idle'

  private att = new AttitudeCtrl()
  private vz = new Pid({ kp: 4, ki: 1.5, kd: 0 }, { outMin: -8, outMax: 8 })
  private vi: [number, number] = [0, 0]
  private target: V3 = [0, 0, 0] // ENU
  private yawSp = 0
  private yawRate: number | null = null
  private vSp: [number, number, number] = [0, 0, 0]
  private attSp = { roll: 0, pitch: 0, thrust: 0 }
  private motorCmd: number[] = [0, 0, 0, 0]
  private landing = false
  private cmdRel: number[] = [0, 0, 0, 0]
  private nextSample = 0
  private noise: ReturnType<typeof rng>
  private wind: [number, number]
  private expired: () => boolean
  private forbid: Set<string>
  private extra?: SimOptions['extra']

  constructor(o: SimOptions = {}) {
    this.maxLevel = o.maxLevel ?? 3
    this.maxSimTime = o.maxSimTime ?? 90
    this.p = { ...QUAD_DEFAULTS, ...o.quad, payloadKg: o.payloadKg ?? 0, rotDrag: 0.002 }
    const s = o.start ?? [0, 0, 0]
    this.q = quadInit(this.p, { pos: [s[1], s[0], -s[2]] })
    this.noise = rng(o.seed ?? 7)
    this.wind = o.wind ?? [0, 0]
    this.expired = o.expired ?? (() => false)
    this.forbid = new Set(o.forbid ?? [])
    this.extra = o.extra
    this.target = [s[0], s[1], s[2]]
    this.record()
  }

  // ------------------------------------------------------------------ durum okuma

  get time() { return this.q.t }
  /** ENU konum. */
  pos(): [number, number, number] { return [this.q.pos[1], this.q.pos[0], -this.q.pos[2]] }
  vel(): [number, number, number] { return [this.q.vel[1], this.q.vel[0], -this.q.vel[2]] }
  get altitude() { return -this.q.pos[2] }

  private count(name: string, level: Level) {
    if (level > this.maxLevel) {
      throw new DroneError(`${name}() bu görevde kapalı (seviye ${level} > ${this.maxLevel}) / not available in this task (level ${level} > ${this.maxLevel})`, 'level')
    }
    if (this.forbid.has(name)) throw new DroneError(`${name}() bu görevde yasak: kendi kodunla çöz / ${name}() is disabled in this task: solve it with your own code`, 'level')
    this.calls[name] = (this.calls[name] ?? 0) + 1
    if (this.expired()) throw new DroneError('Çalışma süresi doldu (gerçek zaman) / run timed out', 'timeout')
  }

  private record() {
    if (this.trajectory.length >= MAX_SAMPLES) return
    const q = this.q
    this.trajectory.push({
      t: q.t, x: q.pos[1], y: q.pos[0], z: -q.pos[2],
      roll: q.att[0] / DEG, pitch: q.att[1] / DEG, yaw: q.att[2] / DEG,
      m: [q.cmd[0], q.cmd[1], q.cmd[2], q.cmd[3]],
    })
  }

  // ------------------------------------------------------------------ kontrolcüler (dahili; seviye 1-2)

  /** Hız hedefi (ENU, m/s) → motor komutları: hız PI → ivme → eğim hedefi → yönelim kaskadı → karıştırıcı. */
  private velocityControl(vE: number, vN: number, vU: number, dt: number): number[] {
    const q = this.q, p = this.p
    const ex = vE - q.vel[1], ey = vN - q.vel[0]
    let ax = 1.8 * ex + this.vi[0], ay = 1.8 * ey + this.vi[1]
    const amax = G * Math.tan(25 * DEG), an = Math.hypot(ax, ay)
    if (an > amax) { ax *= amax / an; ay *= amax / an } else { this.vi[0] += 0.3 * ex * dt; this.vi[1] += 0.3 * ey * dt }
    if (q.onGround && vU <= 0.05) { ax = 0; ay = 0; this.vi = [0, 0] }
    const psi = q.att[2]
    const aF = ay * Math.cos(psi) + ax * Math.sin(psi), aR = -ay * Math.sin(psi) + ax * Math.cos(psi)
    const th = -Math.atan(aF / G), ph = Math.atan(aR * Math.cos(th) / G)
    const tilt = Math.max(0.5, Math.cos(q.att[0]) * Math.cos(q.att[1]))
    const Tcmd = (p.massKg * G + p.massKg * this.vz.update(vU, -q.vel[2], dt)) / tilt
    const tau = this.att.update([ph, th, this.yawSp], q.att, q.rate, dt)
    return mixQuadX(torqueToMix(p, Tcmd, tau)).motors
  }

  private controlMotors(dt: number): number[] {
    const q = this.q, p = this.p
    if (this.yawRate !== null) this.yawSp += this.yawRate * dt
    switch (this.mode) {
      case 'idle': return [0, 0, 0, 0]
      case 'motors': return this.motorCmd
      case 'attitude': {
        const a = this.attSp
        const tau = this.att.update([a.roll * DEG, a.pitch * DEG, this.yawSp], q.att, q.rate, dt)
        return mixQuadX(torqueToMix(p, a.thrust * 4 * p.maxThrustN, tau)).motors
      }
      case 'velocity': return this.velocityControl(this.vSp[0], this.vSp[1], this.vSp[2], dt)
      case 'position': {
        const [tx, ty, tz] = this.target
        const pos = this.pos(), h = pos[2]
        let vx = 0.9 * (tx - pos[0]), vy = 0.9 * (ty - pos[1])
        const vn = Math.hypot(vx, vy), cruise = 2
        if (vn > cruise) { vx *= cruise / vn; vy *= cruise / vn }
        let vu = clamp(1.2 * (tz - h), -1, 1.5)
        if (this.landing) vu = -(h > 2 ? 1 : 0.5)
        if (this.landing && q.onGround) return [0, 0, 0, 0]
        return this.velocityControl(vx, vy, vu, dt)
      }
    }
  }

  // ------------------------------------------------------------------ zaman ilerletme

  private physStep() {
    const q = this.q
    const wasAir = !q.onGround
    const rel = this.controlMotors(PHYS_DT)
    this.cmdRel = rel
    quadStep(q, this.p, rel, PHYS_DT, { wind: [this.wind[1], this.wind[0], 0] })
    if (!(Number.isFinite(q.pos[0]) && Number.isFinite(q.pos[1]) && Number.isFinite(q.pos[2]) && Number.isFinite(q.att[0]) && Number.isFinite(q.att[1]))) {
      throw new DroneError('Benzetim kararsızlaştı (NaN): komutların uçuşu bozdu / simulation became unstable (NaN)', 'unstable')
    }
    if (wasAir && q.onGround) {
      const v = q.touchdownSpeed ?? 0
      if (v > CRASH_SPEED) { this.crashed = true; this.crashSpeed = Math.max(this.crashSpeed, v) }
      if (this.mode === 'position' && this.landing) this.landed = true
    }
    if (!q.onGround && (Math.abs(q.att[0]) > 100 * DEG || Math.abs(q.att[1]) > 100 * DEG)) this.flipped = true
    if (q.t >= this.nextSample) { this.record(); this.nextSample += SAMPLE_DT }
  }

  /** Benzetim zamanını duration saniye ilerletir (mevcut kip ve hedeflerle). */
  advance(duration: number) {
    const n = Math.max(0, Math.round(duration / PHYS_DT))
    for (let i = 0; i < n; i++) {
      if (this.q.t >= this.maxSimTime) throw new DroneError(`Benzetim süresi sınırı (${this.maxSimTime} s) doldu / simulation time limit reached`, 'limit')
      if (i % 50 === 0 && this.expired()) throw new DroneError('Çalışma süresi doldu (gerçek zaman) / run timed out', 'timeout')
      this.physStep()
    }
  }

  /** Bitişte son örneği de kaydeder. */
  finish() { this.record() }

  // ------------------------------------------------------------------ seviye 1: yüksek seviye komutlar

  /** h metreye kalkar; hedefe ulaşınca true, 20 s içinde ulaşamazsa false. */
  takeoff(h: number): boolean {
    this.count('takeoff', 1)
    h = clamp(finite(h, 'takeoff(h)'), 0.1, 30)
    const [x, y] = this.pos()
    this.mode = 'position'; this.landing = false; this.landed = false
    this.target = [x, y, h]
    return this.settle(20, 0.1, 0.25)
  }

  /** (x, y, z) noktasına gider (ENU, m); varınca true, 30 s içinde varamazsa false. */
  goto(x: number, y: number, z: number): boolean {
    this.count('goto', 1)
    x = finite(x, 'goto(x)'); y = finite(y, 'goto(y)'); z = clamp(finite(z, 'goto(z)'), 0, 30)
    if (Math.hypot(x, y) > 200) throw new DroneError('goto: hedef 200 m sınırı dışında / target outside the 200 m limit', 'arg')
    this.mode = 'position'; this.landing = false
    this.target = [x, y, z]
    return this.settle(30, 0.15, 0.3)
  }

  /** Olduğu yerde iner ve motorları durdurur; 40 s içinde inemezse false. */
  land(): boolean {
    this.count('land', 1)
    const [x, y] = this.pos()
    this.mode = 'position'; this.landing = true; this.landed = false
    this.target = [x, y, 0]
    const t0 = this.q.t
    while (!this.q.onGround && this.q.t - t0 < 40) this.advance(CTRL_DT)
    if (this.q.onGround) { this.advance(0.3); this.mode = 'idle'; this.landing = false; return true }
    return false
  }

  position(): [number, number, number] { this.count('position', 1); return this.pos() }

  /** Gövdeyi verilen yöne çevirir (derece, 0 = kuzey, 90 = doğu, saat yönü +); konumunu korur. Döndü (3° içinde) ise true, 8 s içinde dönemezse false. */
  turnTo(deg: number): boolean {
    this.count('turn_to', 1)
    deg = finite(deg, 'turn_to(deg)')
    this.yawRate = null
    this.yawSp = deg * DEG
    if (this.mode === 'idle') return true // yerde: hedef kaydedilir, kalkışta uygulanır
    if (this.mode === 'position' && !this.landing) { const [x, y, z] = this.pos(); this.target = [x, y, z] }
    const t0 = this.q.t
    for (;;) {
      this.advance(CTRL_DT)
      const e = Math.atan2(Math.sin(this.yawSp - this.q.att[2]), Math.cos(this.yawSp - this.q.att[2]))
      if (Math.abs(e) < 3 * DEG && Math.abs(this.q.rate[2]) < 0.1) return true
      if (this.q.t - t0 > 8) return false
    }
  }

  /** Mevcut kip ve hedefle s saniye bekler (sönümlü hedefte tutar). */
  wait(s: number) {
    this.count('wait', 1)
    this.advance(clamp(finite(s, 'wait(s)'), 0, 120))
  }

  private settle(limit: number, posTol: number, velTol: number): boolean {
    const t0 = this.q.t
    for (;;) {
      this.advance(CTRL_DT)
      const p = this.pos(), v = this.vel(), [tx, ty, tz] = this.target
      if (Math.hypot(p[0] - tx, p[1] - ty, p[2] - tz) < posTol && Math.hypot(v[0], v[1], v[2]) < velTol) return true
      if (this.q.t - t0 > limit) return false
    }
  }

  // ------------------------------------------------------------------ seviye 2: setpoint

  /** Yönelim hedefi (derece) ve gaz (0..1). Süre ilerlemez; step()/wait() ile ilerletilir. */
  setAttitude(roll: number, pitch: number, yawRate: number, thrust: number) {
    this.count('set_attitude', 2)
    this.mode = 'attitude'; this.landing = false
    this.attSp = { roll: clamp(finite(roll, 'roll'), -60, 60), pitch: clamp(finite(pitch, 'pitch'), -60, 60), thrust: clamp(finite(thrust, 'thrust'), 0, 1) }
    this.yawRate = finite(yawRate, 'yaw_rate') * DEG
  }

  /** Hız hedefi ENU, m/s; yaw_rate derece/s. */
  setVelocity(vx: number, vy: number, vz: number, yawRate = 0) {
    this.count('set_velocity', 2)
    this.mode = 'velocity'; this.landing = false
    this.vSp = [clamp(finite(vx, 'vx'), -8, 8), clamp(finite(vy, 'vy'), -8, 8), clamp(finite(vz, 'vz'), -4, 4)]
    this.yawRate = finite(yawRate, 'yaw_rate') * DEG
  }

  // ------------------------------------------------------------------ seviye 3: ham motor + sensörler

  /** Dört motor komutu 0..1 (M1 sağ ön, M2 sol arka, M3 sol ön, M4 sağ arka). */
  setMotors(m: ArrayLike<number>) {
    this.count('set_motors', 3)
    if (!m || m.length !== 4) throw new DroneError('set_motors: 4 değer bekleniyor / expects 4 values', 'arg')
    this.mode = 'motors'; this.landing = false
    this.motorCmd = [0, 1, 2, 3].map((i) => clamp(finite(m[i], `motors[${i}]`), 0, 1))
  }

  /** Bir kontrol adımı (0,01 s) ilerletir ve geçen süreyi döndürür. */
  step(): number {
    this.count('step', 2)
    this.advance(CTRL_DT)
    return this.q.t
  }

  /** [gx, gy, gz (rad/s, gövde FRD), ax, ay, az (m/s², gövde FRD, özgül kuvvet)]. Hava durumunda ivmeölçer yalnız itki + sürüklemeyi ölçer. */
  imu(): number[] {
    this.count('imu', 3)
    const q = this.q, n = this.noise.n
    const m = this.p.massKg + this.p.payloadKg
    const T = q.thrust[0] + q.thrust[1] + q.thrust[2] + q.thrust[3]
    // sürükleme (dünya) → gövde: R^T·(−c·(v−w)/m)
    const w = [this.wind[1], this.wind[0], 0]
    const fd = [0, 1, 2].map((i) => -this.p.drag * (q.vel[i] - w[i]) / m)
    const [ph, th, ps] = q.att
    const cph = Math.cos(ph), sph = Math.sin(ph), cth = Math.cos(th), sth = Math.sin(th), cps = Math.cos(ps), sps = Math.sin(ps)
    const bx = cps * cth * fd[0] + sps * cth * fd[1] - sth * fd[2]
    const by = (cps * sth * sph - sps * cph) * fd[0] + (sps * sth * sph + cps * cph) * fd[1] + cth * sph * fd[2]
    const bz = (cps * sth * cph + sps * sph) * fd[0] + (sps * sth * cph - cps * sph) * fd[1] + cth * cph * fd[2]
    const lift = q.onGround ? Math.max(T, m * G) : T
    return [
      q.rate[0] + 0.004 * n(), q.rate[1] + 0.004 * n(), q.rate[2] + 0.004 * n(),
      bx + 0.05 * n(), by + 0.05 * n(), bz - lift / m + 0.05 * n(),
    ]
  }

  /** Barometre irtifası, m (gürültü ≈ 1 cm). */
  baro(): number {
    this.count('baro', 3)
    return this.altitude + 0.01 * this.noise.n()
  }

  /** Yönelim [roll, pitch, yaw], derece (kestirici çıkışı; küçük gürültülü). */
  attitude(): number[] {
    this.count('attitude', 3)
    const a = this.q.att, n = this.noise.n
    return [a[0] / DEG + 0.05 * n(), a[1] / DEG + 0.05 * n(), a[2] / DEG + 0.05 * n()]
  }

  velocity(): number[] { this.count('velocity', 1); return this.vel() }
  now(): number { return this.q.t }
  /** [dt, kütle kg, g, askıda gaz, azami toplam itki N]. */
  info(): number[] { return [CTRL_DT, this.p.massKg, G, this.p.massKg * G / (4 * this.p.maxThrustN), 4 * this.p.maxThrustN] }

  /** Python modülüne verilen düz nesne (yalnız sayı ve sayı dizisi döner; JsProxy dönüşümü kolay olsun). */
  api() {
    return {
      takeoff: (h: number) => this.takeoff(h),
      goto: (x: number, y: number, z: number) => this.goto(x, y, z),
      land: () => this.land(),
      position: () => this.position(),
      turn_to: (d: number) => this.turnTo(d),
      wait: (s: number) => this.wait(s),
      set_attitude: (r: number, p: number, y: number, t: number) => this.setAttitude(r, p, y, t),
      set_velocity: (x: number, y: number, z: number, yr: number) => this.setVelocity(x, y, z, yr),
      set_motors: (m: number[]) => this.setMotors(Array.from(m)),
      step: () => this.step(),
      imu: () => this.imu(),
      baro: () => this.baro(),
      attitude: () => this.attitude(),
      velocity: () => this.velocity(),
      now: () => this.now(),
      info: () => this.info(),
      ...(this.extra ? this.extra(this) : {}),
    }
  }
}

/** Python tarafı: `import macx_drone` bu kaynağı kullanır (worker çalışma dizinine macx_drone.py olarak yazar). */
export const MACX_DRONE_PY = `"""macx_drone: sanal drone API'si (Drone Akademisi).
Koordinatlar ENU: x doğu, y kuzey, z yukarı (m). Açılar derece. Gaz 0..1 (0.5 ~ askıda kalma).
Seviye 1: takeoff, goto, land, position, wait, turn_to
Seviye 2: set_attitude, set_velocity, step
Seviye 3: set_motors, imu, baro, attitude
"""
import _macx_native as _n

def _l(x):
    return list(x.to_py()) if hasattr(x, "to_py") else list(x)

_info = _l(_n.info())
DT = _info[0]          # step() süresi, s
MASS = _info[1]        # kg
GRAVITY = _info[2]     # m/s^2
HOVER = _info[3]       # askıda kalma gazı (0..1)
MAX_THRUST = _info[4]  # toplam azami itki, N

def takeoff(h):
    """h metreye kalkar. True: vardı."""
    return bool(_n.takeoff(h))

def goto(x, y, z):
    """(x, y, z) noktasına gider. True: vardı."""
    return bool(_n.goto(x, y, z))

def land():
    """İner ve motorları durdurur."""
    return bool(_n.land())

def position():
    """(x, y, z) konum, m."""
    return tuple(_l(_n.position()))

def velocity():
    """(vx, vy, vz), m/s."""
    return tuple(_l(_n.velocity()))

def turn_to(deg):
    """Gövdeyi deg yönüne çevirir (0 = kuzey, 90 = doğu, saat yönü +). True: döndü."""
    return bool(_n.turn_to(deg))

def wait(s):
    """Mevcut hedefte s saniye bekler."""
    _n.wait(s)

def set_attitude(roll, pitch, yaw_rate, thrust):
    """Açı komutu (derece), sapma hızı (derece/s) ve gaz (0..1). Zamanı ilerletmez: step() kullan."""
    _n.set_attitude(roll, pitch, yaw_rate, thrust)

def set_velocity(vx, vy, vz, yaw_rate=0.0):
    """Hız komutu (m/s, ENU). Zamanı ilerletmez: step() ya da wait() kullan."""
    _n.set_velocity(vx, vy, vz, yaw_rate)

def set_motors(m):
    """Dört motor komutu [M1, M2, M3, M4], her biri 0..1. Zamanı ilerletmez: step() kullan."""
    _n.set_motors([float(v) for v in m])

def step():
    """Benzetimi DT (0.01 s) ilerletir; benzetim zamanını döndürür."""
    return _n.step()

def now():
    """Benzetim zamanı, s."""
    return _n.now()

def imu():
    """(gyro, accel): gyro rad/s, accel m/s^2, gövde ekseninde (x burun, y sağ, z aşağı)."""
    v = _l(_n.imu())
    return tuple(v[0:3]), tuple(v[3:6])

def baro():
    """Barometre irtifası, m."""
    return float(_n.baro())

def attitude():
    """(roll, pitch, yaw) derece (kestirici)."""
    return tuple(_l(_n.attitude()))
`
