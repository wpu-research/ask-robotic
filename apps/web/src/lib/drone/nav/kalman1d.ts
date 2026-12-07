// 1B Kalman süzgeci: rastgele yürüyüş modeli (x_k = x_k-1), skaler ölçüm. Yükseklik ölçerin (barometre) gürültüsünü temizler.
// Q büyüdükçe süzgeç ölçüme güvenir (gürültülü ama gecikmesiz); R büyüdükçe modele güvenir (pürüzsüz ama gecikmeli).
import { gauss, mulberry32 } from './rng'

export interface K1Params {
  dt: number // s
  n: number // adım sayısı
  q: number // süreç gürültüsü, m²/s (süzgecin varsaydığı)
  r: number // ölçüm gürültüsü varyansı, m² (süzgecin varsaydığı)
  trueSigma: number // sensörün gerçek standart sapması, m
  p0: number // başlangıç belirsizliği, m²
  seed: number
}

/** Varsayılan değerler (varsayımsal, ders için). */
export const K1_DEFAULT: K1Params = { dt: 0.1, n: 200, q: 0.05, r: 0.64, trueSigma: 0.8, p0: 4, seed: 7 }

/** Gerçek yükseklik profili: 5 s tutma, 4 s tırmanış (1 m/s), tutma, 14. sn'de basamak iniş. */
export function truthAlt(t: number): number {
  if (t < 5) return 2
  if (t < 9) return 2 + (t - 5)
  if (t < 14) return 6
  return 4
}

export interface K1Result { t: number[]; truth: number[]; z: number[]; xhat: number[]; p: number[]; k: number[]; rmseZ: number; rmseX: number; steadyK: number }

/** Durağan (kararlı hâl) Kalman kazancı: P = (1-K)(P+qdt) sabit noktası. */
export function steadyGain(q: number, r: number, dt: number): number {
  let p = 1
  let k = 0
  for (let i = 0; i < 2000; i++) {
    const pm = p + q * dt
    k = pm / (pm + r)
    p = (1 - k) * pm
  }
  return k
}

export function runKalman1D(prm: K1Params = K1_DEFAULT): K1Result {
  const rng = mulberry32(prm.seed)
  const { dt, n, q, r, p0, trueSigma } = prm
  const t: number[] = [], truth: number[] = [], z: number[] = [], xhat: number[] = [], pp: number[] = [], kk: number[] = []
  let x = 0, p = p0
  for (let i = 0; i < n; i++) {
    const ti = i * dt
    const tr = truthAlt(ti)
    const zi = tr + trueSigma * gauss(rng)
    if (i === 0) x = zi
    // tahmin
    const pm = p + q * dt
    // güncelleme
    const k = pm / (pm + r)
    x = x + k * (zi - x)
    p = (1 - k) * pm
    t.push(ti); truth.push(tr); z.push(zi); xhat.push(x); pp.push(p); kk.push(k)
  }
  const rmse = (a: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - truth[i]) ** 2, 0) / a.length)
  return { t, truth, z, xhat, p: pp, k: kk, rmseZ: rmse(z), rmseX: rmse(xhat), steadyK: steadyGain(q, r, dt) }
}
