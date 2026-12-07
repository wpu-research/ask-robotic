// Yazılım FPV işleyici: kamera pikselinden kapı çerçevelerine ışın atar (macenta çerçeve, gri zemin). DOM yok, WebGL yok.
// Tarayıcıda FPV görüntüsünü three.js verir (oda, raf, kutular); bu işleyici aynı dedektör girdisini testlerde ve başsız
// koşuda üretir. Çerçeve rengi ve geometri (dış 1,0 m, iç 0,6 m, merkez 0,6 m) sahneyle aynıdır.
import type { CamAxes } from './camera'
import { FPX, H, S_IN, S_OUT, W, ZC, type WGate } from './params'

export const FRAME_RGB: readonly [number, number, number] = [185, 58, 182]
export const BG_RGB: readonly [number, number, number] = [140, 147, 152]

/** out: W×H×4 RGBA. flipY=true: satır 0 en alt (WebGL readPixels düzeni). */
export function renderGates(pos: readonly number[], ax: CamAxes, gates: readonly WGate[], out: Uint8Array | Uint8ClampedArray, flipY = false): void {
  const hi = S_OUT / 2, lo = S_IN / 2
  // kapı başına sabitler: düzlem normali, ofset
  const gs = gates.map((g) => {
    const nx = Math.cos(g.yaw), ny = Math.sin(g.yaw)
    return { nx, ny, gx: g.x, gy: g.y, off: (g.x - pos[0]) * nx + (g.y - pos[1]) * ny }
  })
  for (let y = 0; y < H; y++) {
    const yu = (H / 2 - (y + 0.5)) / FPX
    let di = (flipY ? H - 1 - y : y) * W * 4
    for (let x = 0; x < W; x++, di += 4) {
      const xr = (x + 0.5 - W / 2) / FPX
      const dx = ax.f[0] + xr * ax.r[0] + yu * ax.up[0], dy = ax.f[1] + xr * ax.r[1] + yu * ax.up[1], dz = ax.f[2] + xr * ax.r[2] + yu * ax.up[2]
      let best = Infinity
      for (const g of gs) {
        const den = dx * g.nx + dy * g.ny
        if (Math.abs(den) < 1e-9) continue
        const t = g.off / den
        if (t <= 0.02 || t >= best) continue
        const lat = -(pos[0] + t * dx - g.gx) * g.ny + (pos[1] + t * dy - g.gy) * g.nx
        const dzz = pos[2] + t * dz - ZC
        const m = Math.max(Math.abs(lat), Math.abs(dzz))
        if (m <= hi && m > lo) best = t
      }
      const c = best < Infinity ? FRAME_RGB : BG_RGB
      out[di] = c[0]; out[di + 1] = c[1]; out[di + 2] = c[2]; out[di + 3] = 255
    }
  }
}
