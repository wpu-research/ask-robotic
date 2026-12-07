// Fırçasız motor (taban, bakır sargılı stator, delikli anodize çan, mil, somun, 4 vida) ve pervane (bükümlü, hatveli kanat).
import * as THREE from 'three'
import type { MotorSpec, PropSpec } from '@/lib/drone/garaj'
import { Bucket, INCH, MM, hole, lathe, plate, xf } from './geo'
import type { Mats } from './mats'

export const PROP_HUB_H = 0.0046
const TAU = Math.PI * 2

function ring(r0: number, r1: number, a0: number, a1: number, seg: number): THREE.Vector2[] {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; pts.push(new THREE.Vector2(Math.cos(a) * r1, Math.sin(a) * r1)) }
  for (let i = seg; i >= 0; i--) { const a = a0 + (a1 - a0) * i / seg; pts.push(new THREE.Vector2(Math.cos(a) * r0, Math.sin(a) * r0)) }
  return pts
}

/** Çıkış: yerel orijin kolun üst yüzeyinde, y yukarı. mount.prop: pervane göbeğinin alt yüzü. */
export function buildMotor(mats: Mats, m: MotorSpec, o: { hex: number; armT: number; mountSpan: number; low?: boolean }): THREE.Group {
  const g = new THREE.Group(); g.name = 'motor'; g.userData.part = 'motor'
  const D = m.statorDiaMm * MM, Hs = m.statorHeightMm * MM
  const Ro = D / 2 + 0.0028, wall = 0.0011
  const base = 0.003, yb = base + 0.0008, lid = 0.0012
  const yt = yb + Hs + 0.0034 + lid // çan üstü
  const seg = o.low ? 20 : 32
  const alu = mats.alu(o.hex), steel = mats.steel(), copper = mats.copper(), dark = mats.alu(0x202226, 0.8)
  const bk = new Bucket()

  // taban (kolun üstünde, anodize koyu) ve alttaki 4 vida
  bk.add(dark, new THREE.CylinderGeometry(Ro * 0.9, Ro * 0.98, base, seg), xf(0, base / 2, 0))
  const sp = o.mountSpan / 2
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const hr = Math.min(0.0026, sp * 0.42)
    bk.add(steel, new THREE.CylinderGeometry(hr, hr, 0.0016, 12), xf(a * sp, -o.armT - 0.0008, b * sp))
    bk.add(mats.std(0x0b0c0e, { roughness: 0.6 }, 'sock'), new THREE.CylinderGeometry(hr * 0.46, hr * 0.46, 0.0004, 6), xf(a * sp, -o.armT - 0.0016, b * sp))
    bk.add(steel, new THREE.CylinderGeometry(hr * 0.6, hr * 0.6, o.armT + 0.0008, 8), xf(a * sp, -o.armT / 2, b * sp))
  }
  // stator: göbek + 12 diş (lamine çelik) + bakır bobinler
  const teeth = 12, yS0 = base, hS = Hs + 0.0016
  bk.add(steel, new THREE.CylinderGeometry(D * 0.2, D * 0.22, hS, 20), xf(0, yS0 + hS / 2, 0))
  bk.add(mats.steel(0x6b7078), new THREE.CylinderGeometry(D * 0.48, D * 0.48, Hs * 0.5, seg), xf(0, yS0 + Hs * 0.75 + 0.0008, 0)) // lamine halka
  for (let i = 0; i < teeth; i++) {
    const a = i / teeth * TAU, rr = D * 0.355
    const coil = new THREE.BoxGeometry(D * 0.2, hS + 0.0016, D * 0.125, 1, 1, 1)
    bk.add(copper, coil, xf(Math.cos(a) * rr, yS0 + hS / 2, Math.sin(a) * rr, 0, -a, 0))
  }
  // mil, boyun
  const shaftTop = yt + 0.0064
  bk.add(steel, new THREE.CylinderGeometry(0.0025, 0.0025, shaftTop - base, 14), xf(0, (shaftTop + base) / 2, 0))
  // çan: yan duvar + mıknatıs halkası (dış)
  const wallG = lathe([[Ro - wall, yb], [Ro, yb], [Ro, yt - lid], [Ro - wall, yt - lid], [Ro - wall, yb]], seg)
  bk.add(alu, wallG)
  bk.add(mats.steel(0x3a3d44), lathe([[Ro - wall - 0.0013, yb + 0.0004], [Ro - wall, yb + 0.0004], [Ro - wall, yt - lid - 0.0006], [Ro - wall - 0.0013, yt - lid - 0.0006], [Ro - wall - 0.0013, yb + 0.0004]], seg)) // mıknatıslar
  // çan kapağı: delikli (6 havalandırma penceresi), merkez göbek yükseltili
  const lidShape = new THREE.Shape(); lidShape.absarc(0, 0, Ro, 0, TAU, false)
  const wins = 6, wr0 = Ro * 0.42, wr1 = Ro * 0.86
  for (let i = 0; i < wins; i++) {
    const a0 = i / wins * TAU + 0.12, a1 = (i + 1) / wins * TAU - 0.12
    const p = new THREE.Path(ring(wr0, wr1, a0, a1, o.low ? 3 : 5)); lidShape.holes.push(p)
  }
  hole(lidShape, 0, 0, 0.0025)
  const lidG = plate(lidShape, lid, 0.0003, seg / 2)
  bk.add(alu, lidG, xf(0, yt - lid / 2, 0))
  bk.add(alu, new THREE.CylinderGeometry(Ro * 0.34, Ro * 0.4, 0.0016, seg), xf(0, yt + 0.0008 - lid * 0.0, 0)) // göbek yükseltisi
  bk.into(g)
  const top = yt + 0.0016
  g.userData.mount = { prop: { pos: [0, top, 0] }, wire: { pos: [0, base + 0.001, 0] }, base: { pos: [0, 0, 0] } }
  g.userData.dims = { D, Ro, top, nutY: top + PROP_HUB_H }
  // somun (altıgen, kendinden kilitli): pervane üstünde
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.0038, 6), mats.alu(0x9aa0aa, 1))
  nut.position.y = top + PROP_HUB_H + 0.0019; nut.castShadow = true; nut.name = 'nut'
  g.add(nut)
  const nutTop = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0012, 12), mats.std(0x15161a, { roughness: 0.5 }, 'nylon'))
  nutTop.position.y = top + PROP_HUB_H + 0.0038 + 0.0005; g.add(nutTop)
  return g
}

/** Pervane: Üst görünüşte CCW (ccw=true) ya da CW (ayna). Orijin göbek altı; yarıçap diameterInch'ten. */
export function buildProp(mats: Mats, p: PropSpec, o: { hex: number; ccw: boolean; low?: boolean }): THREE.Group {
  const g = new THREE.Group(); g.name = 'prop'; g.userData.part = 'prop'
  const R = p.diameterInch * INCH / 2, r0 = 0.0042, blades = p.blades
  const pitch = p.pitchInch * INCH, hand = o.ccw ? 1 : -1
  const chordMax = R * (blades >= 3 ? 0.31 : 0.205)
  const stations = o.low ? 8 : 12
  const sec = [0, 0.05, 0.16, 0.34, 0.56, 0.78, 0.93, 1] // yay boyunca
  const camber = (s: number) => Math.sin(Math.PI * s) * 0.07
  const thick = (s: number) => 5 * 0.1 * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1015 * s ** 4) // NACA ince profil
  const nPts = sec.length * 2 - 2
  const pos: number[] = [], idx: number[] = []
  const yc = PROP_HUB_H * 0.5
  for (let i = 0; i <= stations; i++) {
    const t = i / stations, r = r0 + (R - r0) * t
    let c = chordMax * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.1))) * (1 - 0.28 * t ** 3)
    if (t > 0.9) c *= Math.sqrt(Math.max(0.02, 1 - ((t - 0.9) / 0.1) ** 2 * 0.95))
    const th = Math.min(1.05, Math.atan2(pitch, TAU * r))
    const tmax = Math.max(0.0005, c * (0.1 - 0.05 * t))
    const ring: Array<[number, number]> = []
    for (let k = 0; k < sec.length; k++) { const s = sec[k]; ring.push([(s - 0.5) * c, (camber(s) * c) + thick(s) * tmax * 2.2]) }
    for (let k = sec.length - 2; k >= 1; k--) { const s = sec[k]; ring.push([(s - 0.5) * c, (camber(s) * c) - thick(s) * tmax * 2.2]) }
    for (const [q, h] of ring) {
      const q2 = q * Math.cos(th) + h * Math.sin(th), y2 = -q * Math.sin(th) + h * Math.cos(th)
      pos.push(r, yc + y2, hand * (q2 + R * 0.13 * t * t))
    }
  }
  for (let i = 0; i < stations; i++) {
    for (let k = 0; k < nPts; k++) {
      const a = i * nPts + k, b = i * nPts + (k + 1) % nPts, c2 = (i + 1) * nPts + k, d2 = (i + 1) * nPts + (k + 1) % nPts
      if (hand > 0) idx.push(a, c2, b, b, c2, d2); else idx.push(a, b, c2, b, d2, c2)
    }
  }
  const tip = stations * nPts // uç kapağı
  for (let k = 1; k < nPts - 1; k++) { if (hand > 0) idx.push(tip, tip + k + 1, tip + k); else idx.push(tip, tip + k, tip + k + 1) }
  const bg = new THREE.BufferGeometry()
  bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals()
  // tek kanat → n kanat
  const bk = new Bucket(), poly = mats.poly(o.hex), hub = mats.std(new THREE.Color(o.hex).multiplyScalar(0.55).getHex(), { roughness: 0.3, clearcoat: 0.8 }, 'phub')
  for (let b = 0; b < blades; b++) bk.add(poly, bg, xf(0, 0, 0, 0, b * TAU / blades, 0))
  bk.add(hub, lathe([[0, 0], [0.0072, 0], [0.0072, PROP_HUB_H * 0.62], [0.0058, PROP_HUB_H], [0.0028, PROP_HUB_H], [0.0028, PROP_HUB_H * 0.8], [0, PROP_HUB_H * 0.8]], o.low ? 14 : 22))
  bk.into(g, { cast: true })
  const blur = new THREE.Mesh(new THREE.CircleGeometry(R, 28), mats.blur(o.hex))
  blur.rotation.x = -Math.PI / 2; blur.position.y = yc; blur.visible = false; blur.name = 'blur'
  g.add(blur)
  g.userData.mount = { hub: { pos: [0, 0, 0] } }
  g.userData.radius = R
  return g
}
