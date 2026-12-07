// HSV eşikleme ile renk takibi: aralık içindeki pikseller maske olur, en büyük bağlı parça "hedef" sayılır.
import { labelComponents } from './cc'
import { rgbToHsv, type Img } from './image'

/** Ton (h) 0..360 derece; hMin > hMax ise aralık 0°'yi sarar (kırmızı için 340..20). s, v: 0..1. */
export interface HsvRange { hMin: number; hMax: number; sMin: number; sMax: number; vMin: number; vMax: number }

export const RED: HsvRange = { hMin: 340, hMax: 20, sMin: 0.5, sMax: 1, vMin: 0.35, vMax: 1 }
export const BLUE: HsvRange = { hMin: 200, hMax: 260, sMin: 0.5, sMax: 1, vMin: 0.3, vMax: 1 }
export const GREEN: HsvRange = { hMin: 90, hMax: 150, sMin: 0.4, sMax: 1, vMin: 0.3, vMax: 1 }

export function inRange(h: number, s: number, v: number, r: HsvRange): boolean {
  const hOk = r.hMin <= r.hMax ? h >= r.hMin && h <= r.hMax : h >= r.hMin || h <= r.hMax
  return hOk && s >= r.sMin && s <= r.sMax && v >= r.vMin && v <= r.vMax
}

export function hsvMask(img: Img, r: HsvRange): Uint8Array {
  const m = new Uint8Array(img.w * img.h), d = img.data
  for (let i = 0, p = 0; i < m.length; i++, p += 4) {
    const [h, s, v] = rgbToHsv(d[p], d[p + 1], d[p + 2])
    m[i] = inRange(h, s, v, r) ? 1 : 0
  }
  return m
}

export interface Blob { area: number; cx: number; cy: number; minX: number; minY: number; maxX: number; maxY: number }

/** En büyük bağlı parça; minArea altındakiler gürültü sayılır. */
export function largestBlob(mask: Uint8Array, w: number, h: number, minArea = 6): Blob | null {
  const { comps } = labelComponents(mask, w, h)
  let best: Blob | null = null
  for (const c of comps) if (c.area >= minArea && (!best || c.area > best.area)) best = c
  return best
}

/** Hedefin görüntü merkezine göre hatası: x sağa, y yukarı pozitif, [-1, 1] aralığında (yarım genişliğe bölünmüş). */
export function trackError(b: Blob, w: number, h: number): { ex: number; ey: number } {
  return { ex: (b.cx - w / 2) / (w / 2), ey: (h / 2 - b.cy) / (h / 2) }
}
