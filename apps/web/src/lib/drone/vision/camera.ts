// Sanal aşağı bakan kamera (yazılım render, DOM yok): her piksel için yer düzlemine (z = 0) ışın atılır, o noktanın rengi
// zemin sahnesinden okunur. Kamera drone gövdesine sabit: görüntünün üstü drone'un önü (yaw), sağı gövdenin sağı.
// Dünya: x doğu, y kuzey, z yukarı; yaw x ekseninden saat yönü tersine (rad).
import { GRID, markerCells } from './marker'
import { newImg, type Img } from './image'

export const CAM_W = 160
export const CAM_H = 120
export const CAM_FOV_DEG = 90 // varsayılan: yatay görüş açısı
export const camFpx = (w = CAM_W, fovDeg = CAM_FOV_DEG) => w / 2 / Math.tan((fovDeg * Math.PI) / 360)

export type RGB = readonly [number, number, number]
export interface Disc { x: number; y: number; r: number; rgb: RGB }
export interface MarkerPlace { id: number; x: number; y: number; size: number; yaw: number }
export interface FloorScene { discs: Disc[]; markers: MarkerPlace[] }

export const FLOOR_RGB: RGB = [205, 205, 200]
export const GRID_RGB: RGB = [160, 160, 156]

/** Varsayılan sahne: zeminde kırmızı, mavi, yeşil hedef ve 50 cm kenarlı iniş işareti (varsayılan boyutlar). */
export const DEFAULT_SCENE: FloorScene = {
  discs: [
    { x: -1.2, y: 0.9, r: 0.3, rgb: [215, 40, 40] },
    { x: 1.4, y: 1.1, r: 0.25, rgb: [40, 80, 215] },
    { x: -0.4, y: -1.5, r: 0.28, rgb: [40, 170, 70] },
  ],
  markers: [{ id: 3, x: 1.2, y: -0.8, size: 0.5, yaw: 0.35 }],
}

export function sampleFloor(sc: FloorScene, x: number, y: number): RGB {
  for (const m of sc.markers) {
    const dx = x - m.x, dy = y - m.y, cs = Math.cos(m.yaw), sn = Math.sin(m.yaw)
    const lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs
    const u = lx / m.size + 0.5, v = 0.5 - ly / m.size
    if (u >= 0 && u < 1 && v >= 0 && v < 1) {
      const white = markerCells(m.id)[Math.floor(v * GRID)][Math.floor(u * GRID)]
      return white ? [245, 245, 245] : [18, 18, 20]
    }
  }
  for (const d of sc.discs) if ((x - d.x) ** 2 + (y - d.y) ** 2 <= d.r * d.r) return d.rgb
  const gx = Math.abs(x - 0.5 * Math.round(x / 0.5)), gy = Math.abs(y - 0.5 * Math.round(y / 0.5))
  return gx < 0.012 || gy < 0.012 ? GRID_RGB : FLOOR_RGB
}

export interface CamPose { x: number; y: number; z: number; yaw: number }

export function renderDownCamera(sc: FloorScene, p: CamPose, w = CAM_W, h = CAM_H, fovDeg = CAM_FOV_DEG): Img {
  const img = newImg(w, h), fpx = camFpx(w, fovDeg)
  const fx = Math.cos(p.yaw), fy = Math.sin(p.yaw), rx = Math.sin(p.yaw), ry = -Math.cos(p.yaw)
  for (let y = 0; y < h; y++) {
    const fwd = ((h / 2 - (y + 0.5)) / fpx) * p.z
    for (let x = 0; x < w; x++) {
      const right = ((x + 0.5 - w / 2) / fpx) * p.z
      const c = sampleFloor(sc, p.x + fwd * fx + right * rx, p.y + fwd * fy + right * ry)
      const i = (y * w + x) * 4
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255
    }
  }
  return img
}

/** Görüntü pikselini (kamera yüksekliği z) yer koordinatına çevirir. */
export function pixelToWorld(p: CamPose, px: number, py: number, w = CAM_W, h = CAM_H, fovDeg = CAM_FOV_DEG): { x: number; y: number } {
  const fpx = camFpx(w, fovDeg)
  const fwd = ((h / 2 - py) / fpx) * p.z, right = ((px - w / 2) / fpx) * p.z
  return { x: p.x + fwd * Math.cos(p.yaw) + right * Math.sin(p.yaw), y: p.y + fwd * Math.sin(p.yaw) - right * Math.cos(p.yaw) }
}

export function worldToPixel(p: CamPose, x: number, y: number, w = CAM_W, h = CAM_H, fovDeg = CAM_FOV_DEG): { px: number; py: number } {
  const fpx = camFpx(w, fovDeg), dx = x - p.x, dy = y - p.y
  const fwd = dx * Math.cos(p.yaw) + dy * Math.sin(p.yaw), right = dx * Math.sin(p.yaw) - dy * Math.cos(p.yaw)
  return { px: w / 2 + (right / p.z) * fpx, py: h / 2 - (fwd / p.z) * fpx }
}
