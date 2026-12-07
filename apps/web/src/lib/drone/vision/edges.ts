// Sobel kenar çıkarma: 3×3 çekirdekle yatay ve düşey gradyan, büyüklük = √(gx²+gy²).
export function sobel(gray: Uint8Array, w: number, h: number): { mag: Float32Array; max: number } {
  const mag = new Float32Array(w * h)
  let max = 0
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      const a = gray[i - w - 1], b = gray[i - w], c = gray[i - w + 1], d = gray[i - 1], f = gray[i + 1], g = gray[i + w - 1], hh = gray[i + w], k = gray[i + w + 1]
      const gx = -a + c - 2 * d + 2 * f - g + k
      const gy = -a - 2 * b - c + g + 2 * hh + k
      const m = Math.sqrt(gx * gx + gy * gy)
      mag[i] = m
      if (m > max) max = m
    }
  }
  return { mag, max }
}

/** Büyüklük eşik üstündeyse 1. */
export function edgeMask(mag: Float32Array, thr: number): Uint8Array {
  const m = new Uint8Array(mag.length)
  for (let i = 0; i < mag.length; i++) m[i] = mag[i] >= thr ? 1 : 0
  return m
}
