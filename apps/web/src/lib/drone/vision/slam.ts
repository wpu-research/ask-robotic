// SLAM sezgisi (ORB-SLAM3 / OpenVINS yalnız kavram olarak anılır; burada gerçek bir SLAM yoktur):
// 1) Önceden üretilmiş yapay iz verisi (tohumlu): gerçek yol, kaymalı odometri, her adımda gürültülü işaret (landmark) gözlemi.
// 2) Ölü hesap (dead reckoning): odometri artışları toplanır, hata birikir (kayma).
// 3) Özellik eşleme: her gözlemin 32 bitlik tanımlayıcısı haritadakilerle Hamming uzaklığıyla eşlenir (ORB'nin fikri).
// 4) Loop closure: uzun süre önce görülen ≥ 2 işaret yeniden görülünce iki kümeyi (2B Procrustes) hizalayan dönüşüm bulunur;
//    hata, kapanış noktasına kadar olan zincire doğrusal dağıtılır (tek halkalı poz grafiğinde en küçük kareler çözümüne yakın).
import { gauss, mulberry32 } from './rng'

export interface Pose { x: number; y: number; th: number }
export interface Obs { lm: number; desc: number; bx: number; by: number } // lm: gerçek kimlik (yalnız değerlendirme için), (bx,by): gövde çerçevesi
export interface Dataset {
  truth: Pose[]
  odom: { dx: number; dy: number; dth: number }[] // odom[k]: poz k-1 → k, gövde çerçevesinde ölçülen
  landmarks: { x: number; y: number; desc: number }[]
  obs: Obs[][] // obs[k]: poz k'deki gözlemler
}

export interface DatasetOpts { n?: number; seed?: number; transNoise?: number; scaleErr?: number; headBias?: number; headNoise?: number; obsNoise?: number; descFlips?: number; sensorRange?: number }
/** Varsayılan kayma değerleri: adım başına ölçek hatası %1,5, yön sapması 0,0018 rad, yön gürültüsü 0,004 rad. */
export const DEFAULT_SLAM: Required<DatasetOpts> = { n: 220, seed: 7, transNoise: 0.012, scaleErr: 0.015, headBias: 0.0018, headNoise: 0.004, obsNoise: 0.03, descFlips: 2, sensorRange: 2.6 }

const wrapA = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a }
const pop32 = (x: number) => { x >>>= 0; let n = 0; for (; x; x &= x - 1) n++; return n }
export const hamming32 = (a: number, b: number) => pop32((a ^ b) >>> 0)

export const compose = (p: Pose, d: { dx: number; dy: number; dth: number }): Pose => ({
  x: p.x + d.dx * Math.cos(p.th) - d.dy * Math.sin(p.th),
  y: p.y + d.dx * Math.sin(p.th) + d.dy * Math.cos(p.th),
  th: wrapA(p.th + d.dth),
})
const toWorld = (p: Pose, bx: number, by: number) => ({ x: p.x + bx * Math.cos(p.th) - by * Math.sin(p.th), y: p.y + bx * Math.sin(p.th) + by * Math.cos(p.th) })

/** Kapalı yol (elips + hafif dalga), n adım; son poz ilk pozun yanına döner. İşaretler yolun iki yanına serpilir. */
export function makeDataset(o: DatasetOpts = {}): Dataset {
  const c = { ...DEFAULT_SLAM, ...o }, rng = mulberry32(c.seed)
  const P = (t: number) => ({ x: 5 * Math.cos(t) + 0.6 * Math.cos(3 * t), y: 3 * Math.sin(t) + 0.4 * Math.sin(2 * t) })
  const truth: Pose[] = []
  for (let k = 0; k <= c.n; k++) {
    const t = (2 * Math.PI * k) / c.n, q = P(t), q2 = P(t + 1e-3)
    truth.push({ x: q.x, y: q.y, th: Math.atan2(q2.y - q.y, q2.x - q.x) })
  }
  const landmarks: Dataset['landmarks'] = []
  const used = new Set<number>()
  for (let i = 0; i < 14; i++) {
    const t = (2 * Math.PI * (i + 0.5)) / 14 + (rng() - 0.5) * 0.15, q = P(t), side = i % 2 ? 1 : -1, off = 0.9 + rng() * 0.9
    const q2 = P(t + 1e-3), th = Math.atan2(q2.y - q.y, q2.x - q.x)
    let desc = 0
    do { desc = Math.floor(rng() * 4294967296) >>> 0 } while ([...used].some((u) => hamming32(u, desc) < 9))
    used.add(desc)
    landmarks.push({ x: q.x - Math.sin(th) * off * side, y: q.y + Math.cos(th) * off * side, desc })
  }
  const odom: Dataset['odom'] = [{ dx: 0, dy: 0, dth: 0 }]
  const obs: Obs[][] = []
  const observe = (p: Pose): Obs[] => {
    const out: Obs[] = []
    landmarks.forEach((L, id) => {
      const dx = L.x - p.x, dy = L.y - p.y
      if (Math.hypot(dx, dy) > c.sensorRange) return
      const bx = dx * Math.cos(p.th) + dy * Math.sin(p.th), by = -dx * Math.sin(p.th) + dy * Math.cos(p.th)
      let d = L.desc
      for (let f = 0; f < c.descFlips; f++) if (rng() < 0.6) d = (d ^ (1 << Math.floor(rng() * 32))) >>> 0
      out.push({ lm: id, desc: d, bx: bx + c.obsNoise * gauss(rng), by: by + c.obsNoise * gauss(rng) })
    })
    return out
  }
  obs.push(observe(truth[0]))
  for (let k = 1; k <= c.n; k++) {
    const a = truth[k - 1], b = truth[k], dx = b.x - a.x, dy = b.y - a.y
    const tx = dx * Math.cos(a.th) + dy * Math.sin(a.th), ty = -dx * Math.sin(a.th) + dy * Math.cos(a.th)
    odom.push({ dx: tx * (1 + c.scaleErr) + c.transNoise * gauss(rng), dy: ty + c.transNoise * gauss(rng), dth: wrapA(b.th - a.th) + c.headBias + c.headNoise * gauss(rng) })
    obs.push(observe(b))
  }
  return { truth, odom, landmarks, obs }
}

export function deadReckon(ds: Dataset): Pose[] {
  const out: Pose[] = [{ ...ds.truth[0] }]
  for (let k = 1; k < ds.odom.length; k++) out.push(compose(out[k - 1], ds.odom[k]))
  return out
}

export interface MapLandmark { x: number; y: number; desc: number; first: number; last: number; gap: number; truthId: number }
export interface LoopClosure { k: number; anchor: number; matched: number[]; dTh: number; dx: number; dy: number }
export interface SlamResult {
  dr: Pose[]                 // ölü hesap izi
  corrected: Pose[]          // loop closure sonrası iz (kapanış yoksa dr ile aynı)
  map: MapLandmark[]         // özellik eşlemeyle kurulan harita
  assoc: number[][]          // assoc[k]: pozdaki her gözlemin harita indisi
  loop: LoopClosure | null
  matchedCount: number; newCount: number
}

/** Bir gözlemi haritadakilerle Hamming uzaklığıyla eşler; ≤ thr ve ikinci en iyiden belirgin iyiyse (oran testi) eşleşir. */
export function matchDescriptor(map: { desc: number }[], desc: number, thr = 8): number {
  let best = -1, bd = 99, second = 99
  for (let i = 0; i < map.length; i++) {
    const d = hamming32(map[i].desc, desc)
    if (d < bd) { second = bd; bd = d; best = i } else if (d < second) second = d
  }
  return best >= 0 && bd <= thr && bd + 4 <= second ? best : -1
}

/** 2B Procrustes: p noktalarını q noktalarına en iyi oturtan dönme + öteleme (q ≈ R·p + t). */
export function alignPoints(p: { x: number; y: number }[], q: { x: number; y: number }[]): { th: number; tx: number; ty: number } {
  const n = p.length
  const pc = { x: p.reduce((s, a) => s + a.x, 0) / n, y: p.reduce((s, a) => s + a.y, 0) / n }
  const qc = { x: q.reduce((s, a) => s + a.x, 0) / n, y: q.reduce((s, a) => s + a.y, 0) / n }
  let sc = 0, ss = 0
  for (let i = 0; i < n; i++) {
    const ax = p[i].x - pc.x, ay = p[i].y - pc.y, bx = q[i].x - qc.x, by = q[i].y - qc.y
    sc += ax * bx + ay * by; ss += ax * by - ay * bx
  }
  const th = Math.atan2(ss, sc)
  return { th, tx: qc.x - (pc.x * Math.cos(th) - pc.y * Math.sin(th)), ty: qc.y - (pc.x * Math.sin(th) + pc.y * Math.cos(th)) }
}

export const LOOP_GAP = 40 // bir işaret en az bu kadar adım hiç görülmediyse yeniden görülmesi loop closure adayıdır
export const LOOP_MIN_COMMON = 2

/** Tüm veri üzerinde ön uç: ölü hesap + özellik eşleme + (ilk) loop closure tespiti, ardından düzeltme. */
export function runSlam(ds: Dataset): SlamResult {
  const dr = deadReckon(ds)
  const map: MapLandmark[] = []
  const assoc: number[][] = []
  let loop: LoopClosure | null = null, matchedCount = 0, newCount = 0
  for (let k = 0; k < ds.obs.length; k++) {
    const ids: number[] = []
    const common: { idx: number; cur: { x: number; y: number } }[] = []
    for (const o of ds.obs[k]) {
      const w = toWorld(dr[k], o.bx, o.by)
      let m = matchDescriptor(map, o.desc)
      if (m < 0) { map.push({ x: w.x, y: w.y, desc: o.desc, first: k, last: k, gap: 0, truthId: o.lm }); m = map.length - 1; newCount++ }
      else {
        matchedCount++
        if (k - map[m].last > 1) map[m].gap = k - map[m].last // yeni "görülme dizisi": öncekinden bu kadar adım sonra
        if (map[m].gap > LOOP_GAP) common.push({ idx: m, cur: w }) // uzun aradan sonra yeniden görülüyor
        map[m].last = k
      }
      ids.push(m)
    }
    assoc.push(ids)
    if (!loop && common.length >= LOOP_MIN_COMMON) {
      const al = alignPoints(common.map((c) => c.cur), common.map((c) => ({ x: map[c.idx].x, y: map[c.idx].y })))
      loop = { k, anchor: Math.min(...common.map((c) => map[c.idx].first)), matched: common.map((c) => c.idx), dTh: al.th, dx: al.tx, dy: al.ty }
    }
  }
  return { dr, corrected: loop ? relax(ds, dr, loop, 1) : dr.map((p) => ({ ...p })), map, assoc, loop, matchedCount, newCount }
}

/** Poz grafiği gevşetme: alpha 0 (düzeltme yok) .. 1 (tam). Anchor..k arasındaki zincir boyunca hata doğrusal dağıtılır,
 * k sonrası pozlar katı olarak taşınır. */
export function relax(ds: Dataset, dr: Pose[], loop: LoopClosure, alpha: number): Pose[] {
  const { k, anchor } = loop, span = Math.max(1, k - anchor)
  const target = (() => { // k pozunun olması gereken yeri: dönüşüm (dTh, dx, dy) ölü hesap pozuna uygulanır
    const p = dr[k], c = Math.cos(loop.dTh), s = Math.sin(loop.dTh)
    return { x: c * p.x - s * p.y + loop.dx, y: s * p.x + c * p.y + loop.dy, th: wrapA(p.th + loop.dTh) }
  })()
  // 1) yön düzeltmesi: dTh anchor..k adımlarına eşit dağıtılır, iz yeniden toplanır
  const out: Pose[] = dr.map((p) => ({ ...p }))
  for (let j = anchor + 1; j < dr.length; j++) {
    const dth = ds.odom[j].dth + (j <= k ? (alpha * loop.dTh) / span : 0)
    out[j] = compose(out[j - 1], { dx: ds.odom[j].dx, dy: ds.odom[j].dy, dth })
  }
  // 2) konum artığı: k pozunun hedefe uzaklığı, zincire doğrusal dağıtılır; sonrası aynı kayma ile taşınır
  const rx = alpha * (target.x - out[k].x), ry = alpha * (target.y - out[k].y)
  for (let j = anchor + 1; j < out.length; j++) {
    const f = j <= k ? (j - anchor) / span : 1
    out[j] = { x: out[j].x + rx * f, y: out[j].y + ry * f, th: out[j].th }
  }
  return out
}

/** Konum hatası ölçüleri (m): son poz hatası ve iz boyunca RMS. */
export function poseErrors(truth: Pose[], est: Pose[]): { final: number; rms: number } {
  const e = est.map((p, i) => Math.hypot(p.x - truth[i].x, p.y - truth[i].y))
  return { final: e[e.length - 1], rms: Math.sqrt(e.reduce((s, v) => s + v * v, 0) / e.length) }
}

/** Harita işaretlerini, verilen poz dizisi ile tüm gözlemlerin ortalamasından yeniden kurar; gerçek konumlara RMS hatası döner. */
export function landmarkRms(ds: Dataset, res: SlamResult, poses: Pose[]): number {
  const acc = new Map<number, { x: number; y: number; n: number }>()
  for (let k = 0; k < ds.obs.length; k++) ds.obs[k].forEach((o, i) => {
    const m = res.assoc[k][i], w = toWorld(poses[k], o.bx, o.by), a = acc.get(m) ?? { x: 0, y: 0, n: 0 }
    a.x += w.x; a.y += w.y; a.n++; acc.set(m, a)
  })
  let s = 0, n = 0
  for (const [m, a] of acc) { const L = ds.landmarks[res.map[m].truthId]; s += (a.x / a.n - L.x) ** 2 + (a.y / a.n - L.y) ** 2; n++ }
  return Math.sqrt(s / Math.max(1, n))
}
