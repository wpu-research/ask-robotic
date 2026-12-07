// Köşe dedektörü: macenta eşikleme → bağlı bileşenler → dörtgen oturtma. DOM yok; RGBA piksel tamponu alır.
// Çerçevenin tamamı görünüyorsa dış dörtgen ('out', 1,0 m); çerçeveyle çevrili arka plan bölgesi iç açıklıktır ('in', 0,6 m).
import { H, W } from './params'

export interface Quad {
  /** 4 köşe [x, y] piksel (üstten aşağı), çevre sırasında. */ c: [number, number][]
  fill: number
  kind: 'out' | 'in'
  /** Kestirici bu dörtgeni kullandı mı ve hangi harita kapısına eşledi. */ ok: boolean
  gate: number
}

export class GateDetector {
  private mask = new Uint8Array(W * H)
  private lab = new Int32Array(W * H)
  private order = new Int32Array(W * H)
  private stack = new Int32Array(W * H)
  private bx = new Float32Array(W * H)
  private by = new Float32Array(W * H)

  /** px: W×H×4 RGBA. flipY: satır 0 en alttaysa (WebGL readPixels). */
  detect(px: ArrayLike<number>, flipY = false): Quad[] {
    const { mask, lab, order, stack } = this
    // a) renk eşiği: kapı çerçevesi macenta (R ve B, G'den belirgin yüksek)
    for (let y = 0; y < H; y++) {
      let si = (flipY ? H - 1 - y : y) * W * 4, i = y * W
      for (let x = 0; x < W; x++, si += 4, i++) {
        const r = px[si], g = px[si + 1], b = px[si + 2]
        mask[i] = r > 1.35 * g && b > 1.15 * g && r + b > 80 ? 1 : 0
      }
    }
    // b) bağlı bileşen etiketleme (çerçeve bölgeleri ve arka plan bölgeleri birlikte)
    lab.fill(0)
    let nl = 0, op = 0
    const out: Quad[] = []
    for (let i = 0; i < W * H; i++) {
      if (lab[i]) continue
      const val = mask[i], start = op
      let sp = 0, border = false
      lab[i] = ++nl; stack[sp++] = i
      while (sp) {
        const j = stack[--sp]
        order[op++] = j
        const x = j % W, y = (j / W) | 0
        if (x === 0 || x === W - 1 || y === 0 || y === H - 1) border = true
        if (x > 0 && !lab[j - 1] && mask[j - 1] === val) { lab[j - 1] = nl; stack[sp++] = j - 1 }
        if (x < W - 1 && !lab[j + 1] && mask[j + 1] === val) { lab[j + 1] = nl; stack[sp++] = j + 1 }
        if (y > 0 && !lab[j - W] && mask[j - W] === val) { lab[j - W] = nl; stack[sp++] = j - W }
        if (y < H - 1 && !lab[j + W] && mask[j + W] === val) { lab[j + W] = nl; stack[sp++] = j + W }
      }
      const area = op - start
      if (border) continue
      if (val === 1 && area >= 80) {
        const q = this.fitQuad(start, op, nl)
        if (q && q.fill > 0.4 && q.fill < 0.9) { q.kind = 'out'; out.push(q) }
      } else if (val === 0 && area >= 50) {
        const q = this.fitQuad(start, op, nl)
        if (q && q.fill > 0.3 && q.fill < 1.1) { q.kind = 'in'; out.push(q) }
      }
    }
    return out
  }

  private fitQuad(start: number, end: number, id: number): Quad | null {
    const { order, lab, bx, by } = this
    // bölgenin sınır pikselleri
    let bn = 0, cx = 0, cy = 0
    for (let k = start; k < end; k++) {
      const j = order[k], x = j % W, y = (j / W) | 0
      cx += x; cy += y
      if (x === 0 || x === W - 1 || y === 0 || y === H - 1 || lab[j - 1] !== id || lab[j + 1] !== id || lab[j - W] !== id || lab[j + W] !== id) { bx[bn] = x + 0.5; by[bn] = y + 0.5; bn++ }
    }
    cx = cx / (end - start) + 0.5; cy = cy / (end - start) + 0.5
    // 4 köşe: merkeze en uzak A, A'ya en uzak B, AB doğrusuna iki yandan en uzak C ve D
    const far = (px: number, py: number) => { let b = 0, bd = -1; for (let i = 0; i < bn; i++) { const d = (bx[i] - px) ** 2 + (by[i] - py) ** 2; if (d > bd) { bd = d; b = i } } return b }
    const A = far(cx, cy), B = far(bx[A], by[A]), dx = bx[B] - bx[A], dy = by[B] - by[A], L = Math.hypot(dx, dy)
    if (L < 8) return null
    let C = 0, D = 0, cm = -1e9, dm = 1e9
    for (let i = 0; i < bn; i++) {
      const c = dx * (by[i] - by[A]) - dy * (bx[i] - bx[A])
      if (c > cm) { cm = c; C = i }
      if (c < dm) { dm = c; D = i }
    }
    if (cm / L < 2.5 || -dm / L < 2.5) return null
    const raw: [number, number][] = [[bx[A], by[A]], [bx[C], by[C]], [bx[B], by[B]], [bx[D], by[D]]]
    // her kenara en küçük kareler doğrusu oturt (PCA), yarım piksel dışa kaydır, komşu doğruları kesiştir
    const lines: number[][] = []
    for (let s = 0; s < 4; s++) {
      const P = raw[s], Q = raw[(s + 1) % 4], ex = Q[0] - P[0], ey = Q[1] - P[1], el = Math.hypot(ex, ey) || 1
      let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0
      for (let i = 0; i < bn; i++) {
        const rx = bx[i] - P[0], ry = by[i] - P[1], t = (rx * ex + ry * ey) / (el * el)
        if (t < 0.12 || t > 0.88) continue
        if (Math.abs(rx * ey - ry * ex) / el > 2) continue
        n++; sx += bx[i]; sy += by[i]; sxx += bx[i] * bx[i]; sxy += bx[i] * by[i]; syy += by[i] * by[i]
      }
      let mx = (P[0] + Q[0]) / 2, my = (P[1] + Q[1]) / 2, ux = ex / el, uy = ey / el
      if (n >= 4) {
        mx = sx / n; my = sy / n
        const th = 0.5 * Math.atan2(2 * (sxy / n - mx * my), sxx / n - mx * mx - (syy / n - my * my))
        ux = Math.cos(th); uy = Math.sin(th)
      }
      let nx = -uy, ny = ux
      if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny }
      lines.push([mx + 0.5 * nx, my + 0.5 * ny, ux, uy])
    }
    const c: [number, number][] = []
    for (let s = 0; s < 4; s++) {
      const a = lines[(s + 3) % 4], b = lines[s], den = a[2] * b[3] - a[3] * b[2]
      let p = raw[s]
      if (Math.abs(den) > 0.05) {
        const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / den, qx = a[0] + t * a[2], qy = a[1] + t * a[3]
        if (Math.hypot(qx - p[0], qy - p[1]) < 5) p = [qx, qy]
      }
      c.push(p)
    }
    let qa = 0
    for (let s = 0; s < 4; s++) { const p = c[s], q = c[(s + 1) % 4]; qa += p[0] * q[1] - q[0] * p[1] }
    return { c, fill: (end - start) / (Math.abs(qa) / 2 + 1e-6), kind: 'out', ok: false, gate: -1 }
  }
}

let shared: GateDetector | null = null
/** Tek seferlik çağrı için paylaşılan dedektör (tamponlar yeniden kullanılır). */
export function detectGates(px: ArrayLike<number>, flipY = false): Quad[] {
  return (shared ??= new GateDetector()).detect(px, flipY)
}
