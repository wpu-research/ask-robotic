// Küçük görüntü yardımcıları (DOM yok): RGBA görüntü, RGB→HSV, gri tonlama.
export interface Img { w: number; h: number; data: Uint8ClampedArray }

export const newImg = (w: number, h: number): Img => ({ w, h, data: new Uint8ClampedArray(w * h * 4) })

/** h: 0..360 derece, s ve v: 0..1. */
export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  let h = 0
  if (d > 1e-9) {
    if (mx === r) h = ((g - b) / d) % 6
    else if (mx === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, mx < 1e-9 ? 0 : d / mx, mx]
}

export function toGray(img: Img): Uint8Array {
  const out = new Uint8Array(img.w * img.h), d = img.data
  for (let i = 0, p = 0; i < out.length; i++, p += 4) out[i] = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) | 0
  return out
}

/** Otsu eşiği: iki sınıfın (koyu/açık) sınıf içi varyansını en küçük yapan gri değer. */
export function otsu(gray: Uint8Array): number {
  const hist = new Array<number>(256).fill(0)
  for (const g of gray) hist[g]++
  const total = gray.length
  let sum = 0
  for (let i = 0; i < 256; i++) sum += i * hist[i]
  let wB = 0, sB = 0, best = -1, thr = 128
  for (let i = 0; i < 256; i++) {
    wB += hist[i]
    if (!wB) continue
    const wF = total - wB
    if (!wF) break
    sB += i * hist[i]
    const mB = sB / wB, mF = (sum - sB) / wF
    const between = wB * wF * (mB - mF) * (mB - mF)
    if (between > best) { best = between; thr = i }
  }
  return thr
}
