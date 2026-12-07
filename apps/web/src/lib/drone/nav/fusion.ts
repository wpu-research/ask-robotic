// GPS + IMU füzyonu: eksen başına 3 durumlu doğrusal Kalman süzgeci. IMU ivmesi tahmin adımını (100 Hz),
// GPS konumu düzeltme adımını (5-10 Hz) sürer. Gerçek EKF aynı yapıdır; fark durum vektörünün duruş, sapma (bias) gibi
// doğrusal olmayan terimleri de içermesidir. Durum: konum, hız, IMU ivme sapması (bias); sapma kestirimi kapatılabilir.
import { gauss, mulberry32 } from './rng'

export interface FusionParams {
  dur: number // s
  imuHz: number
  gpsHz: number
  gpsSigma: number // m (tek eksen)
  accNoise: number // m/s² (tek eksen, IMU beyaz gürültüsü)
  biasX: number // m/s² sabit IMU sapması
  biasY: number
  outage: { start: number; end: number } | null
  estimateBias: boolean // süzgeç IMU sapmasını durum olarak kestirsin mi
  seed: number
}

/** Varsayılan değerler (varsayımsal). */
export const FUSION_DEFAULT: FusionParams = { dur: 60, imuHz: 100, gpsHz: 5, gpsSigma: 1.5, accNoise: 0.1, biasX: 0.08, biasY: -0.05, outage: null, estimateBias: true, seed: 11 }
export const OUTAGE_DEFAULT = { start: 25, end: 40 }

export interface P2 { x: number; y: number }

/** Gerçek yol: Lissajous 8 şekli. Konum ve ivme çözümsel. */
export function truthPath(t: number): { p: P2; v: P2; a: P2 } {
  const ax = 45, ay = 28, w = 0.22
  return {
    p: { x: ax * Math.sin(w * t), y: ay * Math.sin(2 * w * t) },
    v: { x: ax * w * Math.cos(w * t), y: ay * 2 * w * Math.cos(2 * w * t) },
    a: { x: -ax * w * w * Math.sin(w * t), y: -ay * 4 * w * w * Math.sin(2 * w * t) },
  }
}

type M3 = number[][]
const mul = (A: M3, B: M3): M3 => A.map((_, i) => B[0].map((__, j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]))
const tr3 = (A: M3): M3 => A[0].map((_, j) => A.map((row) => row[j]))

/** Tek eksen: durum [konum, hız, IMU sapması]. IMU ölçümü a_m = a + b + gürültü; tahmin a = a_m - b ile ilerler. */
class Axis {
  p = 0; v = 0; b = 0
  P: M3 = [[1, 0, 0], [0, 0.25, 0], [0, 0, 0.01]]
  constructor(private readonly bias: boolean, private readonly qb: number) {}
  predict(am: number, dt: number, sa: number): void {
    const a = am - this.b
    this.p += this.v * dt + 0.5 * a * dt * dt
    this.v += a * dt
    const F: M3 = [[1, dt, -0.5 * dt * dt], [0, 1, -dt], [0, 0, 1]]
    const FPFt = mul(mul(F, this.P), tr3(F))
    const g = [0.5 * dt * dt, dt, 0], q = sa * sa
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) FPFt[i][j] += q * g[i] * g[j]
    if (this.bias) FPFt[2][2] += this.qb * this.qb * dt
    this.P = FPFt
  }
  update(z: number, r: number): void {
    const P = this.P
    const s = P[0][0] + r
    const k = [P[0][0] / s, P[1][0] / s, this.bias ? P[2][0] / s : 0]
    const y = z - this.p
    this.p += k[0] * y; this.v += k[1] * y; this.b += k[2] * y
    // P = (I - K H) P
    this.P = P.map((row, i) => row.map((val, j) => val - k[i] * P[0][j]))
  }
}

export interface FusionRun {
  dt: number
  t: number[]
  truth: P2[]
  imu: P2[] // yalnız IMU entegrasyonu (kayar)
  fused: P2[]
  gps: { t: number; x: number; y: number }[]
  err: { imu: number[]; fused: number[] }
  sigma: number[] // süzgecin bildirdiği konum belirsizliği (1σ, bir eksen), m
  rmse: { imu: number; fused: number; gps: number; fusedOutage: number | null; imuOutage: number | null }
  outage: { start: number; end: number } | null
}

export function runFusion(prm: FusionParams = FUSION_DEFAULT): FusionRun {
  const rng = mulberry32(prm.seed)
  const dt = 1 / prm.imuHz
  const n = Math.round(prm.dur * prm.imuHz)
  const gpsEvery = Math.max(1, Math.round(prm.imuHz / prm.gpsHz))
  const t0 = truthPath(0)
  const fx = new Axis(prm.estimateBias, 0.005), fy = new Axis(prm.estimateBias, 0.005)
  fx.p = t0.p.x; fy.p = t0.p.y; fx.v = t0.v.x; fy.v = t0.v.y
  const ix = { p: t0.p.x, v: t0.v.x }, iy = { p: t0.p.y, v: t0.v.y }
  const out: FusionRun = { dt, t: [], truth: [], imu: [], fused: [], gps: [], err: { imu: [], fused: [] }, sigma: [], rmse: { imu: 0, fused: 0, gps: 0, fusedOutage: null, imuOutage: null }, outage: prm.outage }
  const r = prm.gpsSigma ** 2
  let sIm = 0, sFu = 0, sGp = 0, nGp = 0, sFuO = 0, sImO = 0, nO = 0
  for (let i = 0; i < n; i++) {
    const t = i * dt
    const tr = truthPath(t)
    const amx = tr.a.x + prm.biasX + prm.accNoise * gauss(rng)
    const amy = tr.a.y + prm.biasY + prm.accNoise * gauss(rng)
    // IMU tek başına
    ix.p += ix.v * dt + 0.5 * amx * dt * dt; ix.v += amx * dt
    iy.p += iy.v * dt + 0.5 * amy * dt * dt; iy.v += amy * dt
    // süzgeç
    fx.predict(amx, dt, prm.accNoise); fy.predict(amy, dt, prm.accNoise)
    if (i % gpsEvery === 0) {
      const gx = tr.p.x + prm.gpsSigma * gauss(rng), gy = tr.p.y + prm.gpsSigma * gauss(rng)
      const inOut = !!prm.outage && t >= prm.outage.start && t < prm.outage.end
      if (!inOut) {
        fx.update(gx, r); fy.update(gy, r)
        out.gps.push({ t, x: gx, y: gy })
        sGp += (gx - tr.p.x) ** 2 + (gy - tr.p.y) ** 2; nGp++
      }
    }
    const eI = Math.hypot(ix.p - tr.p.x, iy.p - tr.p.y)
    const eF = Math.hypot(fx.p - tr.p.x, fy.p - tr.p.y)
    sIm += eI * eI; sFu += eF * eF
    if (prm.outage && t >= prm.outage.start && t < prm.outage.end) { sFuO += eF * eF; sImO += eI * eI; nO++ }
    out.t.push(t); out.truth.push(tr.p)
    out.imu.push({ x: ix.p, y: iy.p }); out.fused.push({ x: fx.p, y: fy.p })
    out.err.imu.push(eI); out.err.fused.push(eF)
    out.sigma.push(Math.sqrt(fx.P[0][0]))
  }
  out.rmse = {
    imu: Math.sqrt(sIm / n), fused: Math.sqrt(sFu / n), gps: nGp ? Math.sqrt(sGp / nGp) : 0,
    fusedOutage: nO ? Math.sqrt(sFuO / nO) : null, imuOutage: nO ? Math.sqrt(sImO / nO) : null,
  }
  return out
}
