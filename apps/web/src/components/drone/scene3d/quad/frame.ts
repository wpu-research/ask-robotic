// Çerçeve: karbon plaka (pah, vida/standoff delikleri), ayrık kol / tek parça / tüp kol, standoff'lar, vidalar, TPU kamera kafesi.
import * as THREE from 'three'
import type { FrameSpec } from '@/lib/drone/garaj'
import { Bucket, MM, hole, planarUV, plate, rrect, slot, xf, roundBox } from './geo'
import type { Mats } from './mats'

export interface FrameDims {
  wb: number; l: number; kind: 'split' | 'uni' | 'tube'
  bodyL: number; bodyW: number; tb: number; ta: number; tt: number; H: number
  topY: number; armTop: number; bottomY: number; stackB: number; mountSpan: number
}
export const stackBoard = (stackMm: number) => (stackMm <= 20 ? 27.5 : 36) * MM

export function frameDims(f: FrameSpec | null, stackMm: number, batL = 0): FrameDims {
  const wb = (f?.wheelbaseMm ?? 225) * MM, size = f?.sizeInch ?? 5, stackB = stackBoard(stackMm)
  const kind: FrameDims['kind'] = size <= 3.5 ? 'uni' : size >= 9 ? 'tube' : 'split'
  const tb = [0.002, 0.0025, 0.003, 0.003][size <= 3.5 ? 0 : size <= 5.5 ? 1 : size <= 8 ? 2 : 3]
  const tt = Math.max(0.0015, tb - 0.0005)
  const ta = kind === 'uni' ? tb : kind === 'tube' ? 0.019 : size <= 5.5 ? 0.005 : 0.006
  const H = size <= 3.5 ? 0.0215 : size <= 5.5 ? 0.0265 : size <= 8 ? 0.031 : 0.05
  const bodyW = stackB + (size >= 9 ? 0.07 : size <= 3.5 ? 0.010 : 0.012)
  const bodyL = Math.max(stackB * 2.45, batL ? batL * 1.06 : 0, size >= 9 ? 0.16 : 0)
  const topY = tb / 2 + H + tt / 2
  const armTop = kind === 'uni' ? tb / 2 : kind === 'tube' ? tb / 2 + ta + 0.003 : tb / 2 + ta
  const bottomY = kind === 'uni' ? -tb / 2 - 0.0045 : kind === 'tube' ? -0.068 : -tb / 2 - 0.0045
  return { wb, l: wb / 2 / Math.SQRT2, kind, bodyL, bodyW, tb, ta, tt, H, topY, armTop, bottomY, stackB, mountSpan: 0.016 }
}

export type Mount = { pos: [number, number, number]; rot?: [number, number, number] }

/** Parçaların takıldığı noktalar (çerçeve yerel koordinatı). Çerçeve seçili değilken de varsayılan ölçüyle kullanılır. */
export function frameMounts(d: FrameDims, size: number): Record<string, Mount> {
  const { bodyL: L, bodyW: W, tb, tt, topY, l } = d, m: Record<string, Mount> = {}
  const yMid = (tb / 2 + topY - tt / 2) / 2, cageX = L / 2 + 0.002
  ;([[1, 1], [1, -1], [-1, 1], [-1, -1]] as Array<[number, number]>).forEach(([a, b], i) => { m[`motor${i}`] = { pos: [a * l, d.armTop, b * l] } })
  m.stack = { pos: [0, tb / 2, 0] }
  m.battery = { pos: [-0.002, topY + tt / 2 + 0.0014, 0] }
  m.camera = { pos: [cageX + 0.004, yMid, 0], rot: [0, 0, size <= 3.5 ? 0.35 : 0.46] }
  m.rear = { pos: [-L / 2 - 0.002, topY + tt / 2 + 0.0035, 0] }
  m.rearSide = { pos: [-L / 2 - 0.002, topY + tt / 2 + 0.0035, -W / 2 + 0.006] }
  return m
}

export function buildFrame(mats: Mats, f: FrameSpec, o: { stackMm: number; accent: number; batL?: number; mountMm?: number; lowDetail?: boolean }): THREE.Group {
  const d = frameDims(f, o.stackMm, o.batL ?? 0)
  d.mountSpan = (o.mountMm ?? 16) * MM
  const g = new THREE.Group(); g.name = 'frame'; g.userData.part = 'frame'
  const carbon = mats.carbon(), bk = new Bucket()
  const steel = mats.steel(), alu = mats.alu(o.accent), tpu = mats.tpu(o.accent)
  const { bodyL: L, bodyW: W, tb, ta, tt, H, topY, l } = d
  const size = f.sizeInch
  const sxz: Array<[number, number]> = [[1, 1], [1, -1], [-1, 1], [-1, -1]] // sağ ön, sol ön, sağ arka, sol arka (z sağ +)

  // alt plaka: gövde şekli, yığın delikleri, standoff delikleri, hafifletme yuvaları
  const bodyShape = (w: number, dd: number, r: number, extra: (s: THREE.Shape) => void) => { const s = rrect(w, dd, r); extra(s); return s }
  const stHole = (d.stackB === 0.0275 ? 20 : 30.5) * MM / 2
  const sx0 = L / 2 - 0.0075, sz0 = W / 2 - 0.0075
  const bottom = bodyShape(L, W, 0.009, (s) => {
    for (const [a, b] of sxz) { hole(s, a * stHole, b * stHole, 0.0016); hole(s, a * sx0, b * sz0, 0.0016) }
    if (size > 3.5) { slot(s, 0, 0, W * 0.5, 0.006, true); for (const a of [-1, 1]) slot(s, a * (L / 2 - 0.0165), 0, 0.012, 0.005, true) }
  })
  const bg = plate(bottom, tb + (d.kind === 'uni' ? 0.0002 : 0), 0.0004, 8); planarUV(bg, L, W)
  bk.add(carbon, bg)
  // üst plaka: pil kayışı yuvaları, standoff delikleri
  const topShape = bodyShape(L * 0.96, W * 0.98, 0.009, (s) => {
    for (const [a, b] of sxz) hole(s, a * sx0, b * sz0, 0.0016)
    for (const a of [-1, 1]) { slot(s, a * L * 0.22, W / 2 - 0.0075, 0.0125, 0.0035, true); slot(s, a * L * 0.22, -W / 2 + 0.0075, 0.0125, 0.0035, true) }
    if (size > 3.5) slot(s, 0, 0, L * 0.22, 0.006)
  })
  const tg = plate(topShape, tt, 0.0004, 8); tg.translate(0, topY, 0); planarUV(tg, L, W)
  bk.add(carbon, tg)

  // standoff'lar (anodize altıgen) + vida başları (üst ve alt)
  const free = H
  for (const [a, b] of sxz) {
    const x = a * sx0, z = b * sz0
    bk.add(alu, new THREE.CylinderGeometry(0.0027, 0.0027, free, 6), xf(x, tb / 2 + free / 2, z))
    for (const [y, up] of [[topY + tt / 2 + 0.0008, 1], [-tb / 2 - 0.0008, -1]] as Array<[number, number]>) {
      bk.add(steel, new THREE.CylinderGeometry(0.0026, 0.0026, 0.0016, 12), xf(x, y, z))
      bk.add(mats.std(0x0b0c0e, { roughness: 0.6 }, 'sock'), new THREE.CylinderGeometry(0.0013, 0.0013, 0.0004, 6), xf(x, y + up * 0.0008, z))
    }
  }
  // pil pedi (yapışkanlı kauçuk)
  bk.add(mats.rubber(0x1c1e22), roundBox(L * 0.66, 0.0014, W * 0.62, 0.003, 0.0003), xf(0, topY + tt / 2 + 0.0007, 0))

  // kollar
  const motorTop = d.armTop
  const armShape = (Lc: number, w0: number, w1: number, ext: number, slots: boolean, rootHole: boolean) => {
    const s = new THREE.Shape(), seg = 10
    s.moveTo(-ext, -w0); s.lineTo(Lc, -w1)
    for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + Math.PI * i / seg; s.lineTo(Lc + Math.cos(a) * w1, Math.sin(a) * w1) }
    s.lineTo(-ext, w0); s.lineTo(-ext, -w0)
    hole(s, Lc, 0, 0.0042)
    const m = d.mountSpan / 2
    for (const [a, b] of sxz) hole(s, Lc + a * m, b * m, 0.0016)
    if (slots) slot(s, Lc * 0.5, 0, Lc * 0.34, Math.min(w1, w0) * 0.7)
    if (rootHole) hole(s, 0, 0, 0.0016)
    return s
  }
  const armGeo = (Lc: number, w0: number, w1: number, ext: number, th: number, slots: boolean, rootHole: boolean) => {
    const sh = armShape(Lc, w0, w1, ext, slots, rootHole)
    const geo = plate(sh, th, 0.0004, 8)
    return geo
  }
  if (d.kind !== 'tube') {
    const w0 = size <= 3.5 ? 0.0048 : size <= 5.5 ? 0.0095 : 0.011, w1 = size <= 3.5 ? 0.0048 : size <= 5.5 ? 0.0075 : 0.0085
    for (const [a, b] of sxz) {
      const Pm = new THREE.Vector2(a * l, b * l)
      const Pc = d.kind === 'uni' ? new THREE.Vector2(0, 0) : new THREE.Vector2(a * sx0, b * sz0)
      const dir = Pm.clone().sub(Pc), Lc = dir.length(), ang = Math.atan2(dir.y, dir.x)
      const yc = d.kind === 'uni' ? 0 : tb / 2 + ta / 2
      const ext = d.kind === 'uni' ? 0.012 : 0.0
      const ag = armGeo(Lc, w0, w1, ext, ta, size > 3.5, d.kind === 'split')
      bk.add(carbon, ag, xf(Pc.x, yc, Pc.y, 0, -ang, 0))
      // kol kökünde standoff vidası: üstte görünen kafa
      if (d.kind === 'split') bk.add(steel, new THREE.CylinderGeometry(0.0026, 0.0026, 0.0014, 12), xf(Pc.x, tb / 2 + ta + 0.0007, Pc.y))
    }
    // kolların altında motor vidası başları motor.ts'te
  } else {
    const r = 0.008
    for (const [a, b] of sxz) {
      const P0 = new THREE.Vector2(a * 0.045, b * 0.045), Pm = new THREE.Vector2(a * l, b * l)
      const dir = Pm.clone().sub(P0), Lc = dir.length(), ang = Math.atan2(dir.y, dir.x), mid = P0.clone().add(Pm).multiplyScalar(0.5)
      const yc = tb / 2 + r
      const tube = new THREE.CylinderGeometry(r, r, Lc - 0.005, 18); tube.rotateZ(Math.PI / 2)
      bk.add(carbon, tube, xf(mid.x, yc, mid.y, 0, -ang, 0))
      const clampG = roundBox(0.034, 0.014, 0.03, 0.004); // gövdedeki kelepçe
      bk.add(alu, clampG, xf(P0.x + Math.cos(ang) * 0.018, yc + 0.003, P0.y + Math.sin(ang) * 0.018, 0, -ang, 0))
      // motor taşıyıcı plaka
      const ms = rrect(0.038, 0.038, 0.005); for (const [p, q] of sxz) hole(ms, p * d.mountSpan / 2, q * d.mountSpan / 2, 0.0016); hole(ms, 0, 0, 0.0055)
      bk.add(carbon, plate(ms, 0.003, 0.0004, 8), xf(Pm.x, motorTop - 0.0015, Pm.y, 0, -ang, 0))
      // iniş takımı: eğik destek + kızak
      const sx = a, sz = b
      const strut = new THREE.CylinderGeometry(0.0035, 0.0035, 0.085, 10)
      strut.translate(0, -0.0425, 0); strut.rotateZ(sz * 0.55); strut.rotateX(-sx * 0.0)
      bk.add(carbon, strut, xf(sx * 0.055, 0, sz * 0.05))
    }
    for (const z of [-1, 1]) {
      const sk = new THREE.CylinderGeometry(0.0055, 0.0055, 0.34, 14); sk.rotateZ(Math.PI / 2)
      bk.add(carbon, sk, xf(0, -0.07, z * 0.1))
      for (const x of [-0.17, 0.17]) bk.add(mats.rubber(0x15171b), new THREE.SphereGeometry(0.0062, 10, 8), xf(x, -0.07, z * 0.1))
    }
  }

  // TPU kamera kafesi (ön) ve arka anten tutucusu
  const yMid = (tb / 2 + topY - tt / 2) / 2, camW = size <= 3.5 ? 0.014 : 0.0195, camH = Math.min(0.024, free * 0.9)
  const cageX = L / 2 + 0.002
  const wallT = 0.003
  for (const s of [-1, 1]) bk.add(tpu, roundBox(0.024, camH, wallT, 0.0015, 0.0004), xf(cageX, yMid, s * (camW / 2 + wallT / 2 + 0.0008)))
  bk.add(tpu, roundBox(0.026, 0.003, camW + 2 * wallT + 0.002, 0.0015, 0.0004), xf(cageX - 0.001, yMid - camH / 2 + 0.0008, 0))
  bk.add(tpu, roundBox(0.012, camH * 0.6, camW + 2 * wallT + 0.002, 0.0015, 0.0004), xf(cageX - 0.011, yMid, 0))
  const pivot = new THREE.CylinderGeometry(0.0014, 0.0014, camW + 2 * wallT + 0.003, 10); pivot.rotateX(Math.PI / 2)
  bk.add(steel, pivot, xf(cageX + 0.004, yMid, 0))
  if (size > 3.5) { // arka tutucu
    bk.add(tpu, roundBox(0.012, 0.007, 0.024, 0.002, 0.0004), xf(-L / 2 + 0.001, topY + tt / 2 + 0.0035, 0))
    bk.add(tpu, roundBox(0.01, H * 0.7, 0.012, 0.002, 0.0004), xf(-L / 2 - 0.002, yMid + 0.001, 0))
  }
  bk.into(g)

  const mounts = frameMounts(d, size)
  g.userData.mount = mounts
  g.userData.dims = d
  g.userData.armT = ta
  return g
}
