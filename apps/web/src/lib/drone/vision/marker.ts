// ArUco benzeri 4×4 işaretleyici: kendi sözlüğümüz ve kendi çözücümüz (OpenCV'den kod alınmadı).
// Yapı: 6×6 hücre; dış halka siyah, içte 4×4 bit (1 = beyaz). Çözme: koyu bölgeyi bul → 4 köşeyi çıkar → 6×6 ızgarayı örnekle →
// kenarlar siyah mı → 16 bit sözlükte (4 dönüş denenerek) aranır. Sözlük: dönmüş hâlleri bile birbirine ≥ MIN_DIST bit uzak kodlar.
import { labelComponents } from './cc'
import { otsu, toGray, type Img } from './image'

export const GRID = 6
export const MIN_DIST = 3

const bitAt = (code: number, r: number, c: number) => (code >> (r * 4 + c)) & 1
export function rot90(code: number): number {
  let out = 0
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (bitAt(code, 3 - c, r)) out |= 1 << (r * 4 + c)
  return out
}
const pop = (x: number) => { let n = 0; for (; x; x &= x - 1) n++; return n }
const rotations = (code: number) => { const o = [code]; for (let i = 0; i < 3; i++) o.push(rot90(o[i])); return o }
const minRotDist = (a: number, b: number) => Math.min(...rotations(b).map((rb) => pop(a ^ rb)))

function buildDictionary(n: number): number[] {
  const out: number[] = []
  let s = 0x9e3779b9
  for (let guard = 0; guard < 200000 && out.length < n; guard++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    const c = (s >>> 8) & 0xffff
    const rs = rotations(c)
    if (pop(c) < 5 || pop(c) > 11) continue // neredeyse tamamen siyah/beyaz kodlar zayıftır
    if (Math.min(pop(c ^ rs[1]), pop(c ^ rs[2]), pop(c ^ rs[3])) < MIN_DIST) continue // kendi dönmüşüne benzemesin
    if (out.every((o) => minRotDist(o, c) >= MIN_DIST)) out.push(c)
  }
  return out
}

/** Sözlük: kimlik = dizin. Üretim deterministik. */
export const DICT: readonly number[] = buildDictionary(12)
export const minRotDistance = minRotDist

/** 6×6 hücre parlaklığı (0 = siyah, 1 = beyaz); satır 0 işaretin üstü. */
export function markerCells(id: number): number[][] {
  const code = DICT[id]
  return Array.from({ length: GRID }, (_, r) => Array.from({ length: GRID }, (_, c) => (r === 0 || c === 0 || r === GRID - 1 || c === GRID - 1 ? 0 : bitAt(code, r - 1, c - 1))))
}

/** 16 bitlik okumayı sözlükte arar (dönüş yok; çağıran 4 köşe kaymasını dener). ≤ maxErr bit hata düzeltilir. */
export function lookup(code: number, maxErr = 1): { id: number; err: number } | null {
  let best: { id: number; err: number } | null = null
  for (let id = 0; id < DICT.length; id++) {
    const e = pop(code ^ DICT[id])
    if (e <= maxErr && (!best || e < best.err)) best = { id, err: e }
  }
  return best
}

export interface Pt { x: number; y: number }
export interface DetectedMarker {
  id: number
  corners: [Pt, Pt, Pt, Pt] // işaretin sol-üst, sağ-üst, sağ-alt, sol-alt köşesi (görüntü pikseli)
  cx: number; cy: number
  /** İşaretin +x ekseninin görüntüde (sağ=0, yukarı=+) açısı, radyan. */
  angleImg: number
  errBits: number
}

function sampleGray(g: Uint8Array, w: number, h: number, x: number, y: number): number {
  const xi = Math.min(w - 1, Math.max(0, Math.floor(x))), yi = Math.min(h - 1, Math.max(0, Math.floor(y)))
  return g[yi * w + xi]
}

/** Dörtgen köşeleri üzerinden çift doğrusal eşlemeyle 6×6 ızgarayı örnekler; null: kenar halkası siyah değil. */
function readGrid(g: Uint8Array, w: number, h: number, q: Pt[], thr: number): number | null {
  const at = (u: number, v: number): Pt => ({
    x: (1 - v) * ((1 - u) * q[0].x + u * q[1].x) + v * ((1 - u) * q[3].x + u * q[2].x),
    y: (1 - v) * ((1 - u) * q[0].y + u * q[1].y) + v * ((1 - u) * q[3].y + u * q[2].y),
  })
  let code = 0, badBorder = 0
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const p = at((c + 0.5) / GRID, (r + 0.5) / GRID)
      const white = sampleGray(g, w, h, p.x, p.y) > thr
      if (r === 0 || c === 0 || r === GRID - 1 || c === GRID - 1) { if (white) badBorder++ }
      else if (white) code |= 1 << ((r - 1) * 4 + (c - 1))
    }
  }
  return badBorder === 0 ? code : null
}

/** Bir bileşenin 4 köşesi: ağırlık merkezinden en uzak A, A'dan en uzak C, AC doğrusunun iki yanındaki en uzaklar B ve D. */
function quadCorners(pts: Pt[], cx: number, cy: number): [Pt, Pt, Pt, Pt] | null {
  let A = pts[0], dm = -1
  for (const p of pts) { const d = (p.x - cx) ** 2 + (p.y - cy) ** 2; if (d > dm) { dm = d; A = p } }
  let C = A; dm = -1
  for (const p of pts) { const d = (p.x - A.x) ** 2 + (p.y - A.y) ** 2; if (d > dm) { dm = d; C = p } }
  const ex = C.x - A.x, ey = C.y - A.y, len = Math.hypot(ex, ey)
  if (len < 4) return null
  let B: Pt | null = null, D: Pt | null = null, bs = 0, ds = 0
  for (const p of pts) {
    const s = (ex * (p.y - A.y) - ey * (p.x - A.x)) / len
    if (s > bs) { bs = s; B = p }
    if (s < ds) { ds = s; D = p }
  }
  if (!B || !D || bs < 2 || -ds < 2) return null
  const q = [A, B, C, D].sort((p, r) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(r.y - cy, r.x - cx)) // y aşağı: açı artışı = saat yönü
  return q as [Pt, Pt, Pt, Pt]
}

const area4 = (q: Pt[]) => Math.abs(q.reduce((s, p, i) => { const n = q[(i + 1) % 4]; return s + p.x * n.y - n.x * p.y }, 0)) / 2

/** Görüntüdeki tüm sözlük işaretleyicilerini bulur. */
export function detectMarkers(img: Img, opts: { minSide?: number } = {}): DetectedMarker[] {
  const { w, h } = img
  const minSide = opts.minSide ?? 10
  const g = toGray(img)
  const thr = otsu(g)
  const dark = new Uint8Array(w * h)
  for (let i = 0; i < dark.length; i++) dark[i] = g[i] <= thr ? 1 : 0
  const { labels, comps } = labelComponents(dark, w, h)
  const out: DetectedMarker[] = []
  for (const c of comps) {
    const bw = c.maxX - c.minX + 1, bh = c.maxY - c.minY + 1
    if (Math.min(bw, bh) < minSide * 0.7 || c.area < minSide * minSide * 0.35) continue
    if (c.minX === 0 || c.minY === 0 || c.maxX === w - 1 || c.maxY === h - 1) continue // kadrajdan taşan parça
    const pts: Pt[] = []
    for (let y = c.minY; y <= c.maxY; y++) for (let x = c.minX; x <= c.maxX; x++) if (labels[y * w + x] === c.id) pts.push({ x: x + 0.5, y: y + 0.5 })
    const q = quadCorners(pts, c.cx + 0.5, c.cy + 0.5)
    if (!q) continue
    const qa = area4(q)
    if (qa < minSide * minSide) continue
    const fill = c.area / qa
    if (fill < 0.4 || fill > 1.02) continue
    for (let k = 0; k < 4; k++) {
      const qq = [q[k], q[(k + 1) % 4], q[(k + 2) % 4], q[(k + 3) % 4]]
      const code = readGrid(g, w, h, qq, thr)
      if (code === null) continue
      const hit = lookup(code, 1)
      if (!hit) continue
      const mx = (qq[0].x + qq[1].x + qq[2].x + qq[3].x) / 4, my = (qq[0].y + qq[1].y + qq[2].y + qq[3].y) / 4
      out.push({ id: hit.id, corners: qq as [Pt, Pt, Pt, Pt], cx: mx, cy: my, angleImg: Math.atan2(-(qq[1].y - qq[0].y), qq[1].x - qq[0].x), errBits: hit.err })
      break
    }
  }
  return out
}
