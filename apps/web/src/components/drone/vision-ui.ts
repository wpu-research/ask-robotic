// Görüş bölümlerinin ortak küçük yardımcıları (canvas çizimi, sayı biçimi).
import type { Img } from '@/lib/drone/vision/image'

export type Lang = 'tr' | 'en'
export const mkT = (lang: Lang) => (tr: string, en: string) => (lang === 'en' ? en : tr)
export const nf = (lang: Lang, v: number, d = 2) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d })

export function putImg(c: HTMLCanvasElement | null, img: Img) {
  const ctx = c?.getContext('2d')
  if (!c || !ctx) return
  c.width = img.w; c.height = img.h
  ctx.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.w, img.h), 0, 0)
}

/** Tek kanallı (0/1 ya da 0..255) diziyi gri görüntü olarak çizer. */
export function putGray(c: HTMLCanvasElement | null, w: number, h: number, f: (i: number) => number) {
  const ctx = c?.getContext('2d')
  if (!c || !ctx) return
  c.width = w; c.height = h
  const id = ctx.createImageData(w, h)
  for (let i = 0; i < w * h; i++) { const v = f(i); id.data[i * 4] = v; id.data[i * 4 + 1] = v; id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255 }
  ctx.putImageData(id, 0, 0)
}

export function cssVar(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}
