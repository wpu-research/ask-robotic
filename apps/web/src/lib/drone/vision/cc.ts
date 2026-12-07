// Bağlı bileşen etiketleme (4 komşuluk, yığın ile). İkili maske → bileşen listesi (alan, sınır kutusu, ağırlık merkezi).
export interface Comp { id: number; area: number; minX: number; minY: number; maxX: number; maxY: number; cx: number; cy: number }

export function labelComponents(mask: Uint8Array, w: number, h: number): { labels: Int32Array; comps: Comp[] } {
  const labels = new Int32Array(w * h).fill(-1)
  const comps: Comp[] = []
  const stack = new Int32Array(w * h)
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || labels[s] >= 0) continue
    const id = comps.length
    let sp = 0, area = 0, sx = 0, sy = 0, minX = w, minY = h, maxX = 0, maxY = 0
    stack[sp++] = s; labels[s] = id
    while (sp) {
      const p = stack[--sp], x = p % w, y = (p - x) / w
      area++; sx += x; sy += y
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      if (x > 0 && mask[p - 1] && labels[p - 1] < 0) { labels[p - 1] = id; stack[sp++] = p - 1 }
      if (x < w - 1 && mask[p + 1] && labels[p + 1] < 0) { labels[p + 1] = id; stack[sp++] = p + 1 }
      if (y > 0 && mask[p - w] && labels[p - w] < 0) { labels[p - w] = id; stack[sp++] = p - w }
      if (y < h - 1 && mask[p + w] && labels[p + w] < 0) { labels[p + w] = id; stack[sp++] = p + w }
    }
    comps.push({ id, area, minX, minY, maxX, maxY, cx: sx / area, cy: sy / area })
  }
  return { labels, comps }
}
