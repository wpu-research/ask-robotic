// Nesne tanıma bölümü (model indirmeden): sentetik sahnede "algılayıcı çıktısı" kutuları, IoU, NMS, güven eşiği, basit başarım ölçüleri.
// Gerçek bir YOLO yoktur; kutular tohumlu rastgelelikle üretilir. İleride: ONNX Runtime Web / WebGPU ile gerçek model (bu dosyadaki IoU/NMS aynen kalır).
import { gauss, mulberry32 } from './rng'

export interface Box { x: number; y: number; w: number; h: number; score: number; cls: string } // x,y: sol-üst köşe (px)

export function iou(a: Box, b: Box): number {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
  const inter = ix * iy, uni = a.w * a.h + b.w * b.h - inter
  return uni <= 0 ? 0 : inter / uni
}

export interface NmsResult { kept: Box[]; suppressed: { box: Box; by: Box; iou: number }[]; belowThreshold: Box[] }

/** Güven eşiğinin altını at; kalanları sınıf başına skora göre sırala; en yüksek skorlu kutuyu tut, IoU'su > iouThr olanları bastır. */
export function nms(boxes: readonly Box[], scoreThr: number, iouThr: number): NmsResult {
  const belowThreshold = boxes.filter((b) => b.score < scoreThr)
  const order = boxes.filter((b) => b.score >= scoreThr).sort((a, b) => b.score - a.score)
  const kept: Box[] = [], suppressed: NmsResult['suppressed'] = []
  for (const b of order) {
    let hit: { by: Box; iou: number } | null = null
    for (const k of kept) {
      if (k.cls !== b.cls) continue
      const v = iou(k, b)
      if (v > iouThr && (!hit || v > hit.iou)) hit = { by: k, iou: v }
    }
    if (hit) suppressed.push({ box: b, ...hit })
    else kept.push(b)
  }
  return { kept, suppressed, belowThreshold }
}

export interface Metrics { tp: number; fp: number; fn: number; precision: number; recall: number }

/** Her gerçek nesneye en çok bir tahmin eşlenir (aynı sınıf, IoU ≥ matchIou); eşlenmeyen tahmin FP, eşlenmeyen gerçek FN. */
export function evaluate(dets: readonly Box[], truth: readonly Box[], matchIou = 0.5): Metrics {
  const used = new Set<number>()
  let tp = 0
  for (const d of [...dets].sort((a, b) => b.score - a.score)) {
    let bi = -1, bv = matchIou
    truth.forEach((t, i) => { if (!used.has(i) && t.cls === d.cls) { const v = iou(d, t); if (v >= bv) { bv = v; bi = i } } })
    if (bi >= 0) { used.add(bi); tp++ }
  }
  const fp = dets.length - tp, fn = truth.length - tp
  return { tp, fp, fn, precision: dets.length ? tp / dets.length : 1, recall: truth.length ? tp / truth.length : 1 }
}

export const SCENE_W = 320
export const SCENE_H = 200
export const CLASSES = { person: { tr: 'kişi', en: 'person', color: '#e67e22' }, car: { tr: 'araç', en: 'vehicle', color: '#2980b9' } } as const

/** Sentetik sahnenin gerçek kutuları (tohumlu): birkaç kişi ve araç, üst üste binmeyecek biçimde. */
export function makeTruth(seed = 11): Box[] {
  const rng = mulberry32(seed), out: Box[] = []
  const place = (cls: string, w: number, h: number) => {
    for (let tries = 0; tries < 60; tries++) {
      const b: Box = { x: 8 + rng() * (SCENE_W - w - 16), y: 8 + rng() * (SCENE_H - h - 16), w, h, score: 1, cls }
      if (out.every((o) => iou(o, b) === 0 && Math.abs(o.x - b.x) + Math.abs(o.y - b.y) > 40)) { out.push(b); return }
    }
  }
  for (let i = 0; i < 3; i++) place('person', 22 + rng() * 6, 46 + rng() * 10)
  for (let i = 0; i < 2; i++) place('car', 64 + rng() * 14, 34 + rng() * 8)
  return out
}

/** Algılayıcı çıktısı benzeri kutular: her nesne için 3-5 titreşimli aday (skoru titreşim büyüdükçe düşer) + düşük skorlu yanlış alarmlar. */
export function simulateDetections(truth: readonly Box[], o: { seed?: number; jitter?: number; falseAlarms?: number } = {}): Box[] {
  const rng = mulberry32(o.seed ?? 5), jit = o.jitter ?? 0.12, out: Box[] = []
  for (const t of truth) {
    const n = 3 + Math.floor(rng() * 3)
    for (let i = 0; i < n; i++) {
      const s = i === 0 ? 0.3 : 1 // ilk aday neredeyse tam oturur
      const dx = gauss(rng) * jit * t.w * s, dy = gauss(rng) * jit * t.h * s, sw = 1 + gauss(rng) * jit * s, sh = 1 + gauss(rng) * jit * s
      const w = Math.max(6, t.w * sw), h = Math.max(6, t.h * sh)
      const b: Box = { x: t.x + dx - (w - t.w) / 2, y: t.y + dy - (h - t.h) / 2, w, h, score: 0, cls: t.cls }
      const q = iou(b, t)
      b.score = Math.max(0.05, Math.min(0.99, 0.35 + 0.62 * q * q + 0.05 * gauss(rng)))
      out.push(b)
    }
  }
  const fa = o.falseAlarms ?? 6
  for (let i = 0; i < fa; i++) {
    const cls = rng() < 0.5 ? 'person' : 'car', w = cls === 'person' ? 24 : 66, h = cls === 'person' ? 48 : 36
    out.push({ x: rng() * (SCENE_W - w), y: rng() * (SCENE_H - h), w, h, score: 0.08 + rng() * 0.42, cls })
  }
  return out
}
