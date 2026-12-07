// Prosedürel drone modeli için geometri yardımcıları. Birim: metre, y yukarı, burun +x, sağ +z.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const MM = 0.001
export const INCH = 0.0254

/** Aynı malzemeyi paylaşan parçaları tek geometride toplar: çizim çağrısı sayısı düşer. */
export class Bucket {
  private m = new Map<THREE.Material, THREE.BufferGeometry[]>()
  add(mat: THREE.Material, geo: THREE.BufferGeometry, xf?: THREE.Matrix4): THREE.BufferGeometry {
    let g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k)
    if (!g.attributes.normal) g.computeVertexNormals()
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((g.attributes.position.count) * 2), 2))
    g.clearGroups()
    if (xf) g.applyMatrix4(xf)
    const arr = this.m.get(mat) ?? []
    arr.push(g)
    this.m.set(mat, arr)
    return g
  }
  /** Birleştirilmiş ağları gruba ekler. */
  into(parent: THREE.Object3D, opts: { cast?: boolean; receive?: boolean } = {}) {
    for (const [mat, list] of this.m) {
      const g = list.length === 1 ? list[0] : mergeGeometries(list, false)
      if (!g) continue
      const mesh = new THREE.Mesh(g, mat)
      mesh.castShadow = opts.cast ?? true
      mesh.receiveShadow = opts.receive ?? true
      parent.add(mesh)
    }
    this.m.clear()
  }
}

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3()
/** Konum + Euler dönüşü (+ ölçek) matrisi. */
export function xf(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1): THREE.Matrix4 {
  _e.set(rx, ry, rz)
  _q.setFromEuler(_e)
  if (typeof s === 'number') _s.set(s, s, s); else _s.set(...s)
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s)
}

/** Yuvarlak köşeli dikdörtgen kontur (x, y). */
export function rrect(w: number, d: number, r: number, seg = 5, cx = 0, cy = 0): THREE.Shape {
  const s = new THREE.Shape(), x = cx - w / 2, y = cy - d / 2
  r = Math.min(r, w / 2, d / 2)
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false)
  s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  void seg
  return s
}
/** Kontura delik (daire) ekler. */
export function hole(s: THREE.Shape, x: number, y: number, r: number) {
  const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p)
}
/** Kontura yuvarlak uçlu yuva (x ekseninde uzun) ekler. */
export function slot(s: THREE.Shape, cx: number, cy: number, len: number, wid: number, alongY = false) {
  const p = new THREE.Path(), r = wid / 2, h = Math.max(0, len / 2 - r)
  const P = (a: number, b: number): [number, number] => (alongY ? [cx - b, cy + a] : [cx + a, cy + b])
  const at = (a: number, b: number, rad: number, a0: number, a1: number) => { const [x, y] = P(a, b); p.absarc(x, y, rad, a0 + (alongY ? Math.PI / 2 : 0), a1 + (alongY ? Math.PI / 2 : 0), false) }
  p.moveTo(...P(-h, -r)); p.lineTo(...P(h, -r)); at(h, 0, r, -Math.PI / 2, Math.PI / 2)
  p.lineTo(...P(-h, r)); at(-h, 0, r, Math.PI / 2, Math.PI * 1.5)
  s.holes.push(p)
}

/** Konturu y ekseninde (±kalınlık/2) ince plakaya çevirir; kontur y'si dünya z'sine gider. */
export function plate(shape: THREE.Shape, thick: number, bevel = 0.0003, curveSeg = 6): THREE.BufferGeometry {
  const b = Math.min(bevel, thick / 3)
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: curveSeg })
  g.rotateX(Math.PI / 2)
  g.translate(0, thick / 2 - b, 0)
  return g
}

/** Konturun plaka üst yüzü için dünya x,z → 0..1 uv (doku bir kez kaplanır). */
export function planarUV(g: THREE.BufferGeometry, w: number, d: number) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getZ(i) / d + 0.5 }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
}

/** Yuvarlatılmış kutu: yüksekliği y'de, köşe yarıçapı r (plan) ve kenar pahı b. */
export function roundBox(w: number, h: number, d: number, r: number, b = 0.0006): THREE.BufferGeometry {
  return plate(rrect(w, d, r), h, b, 6)
}

/** Dönel gövde (profil: [yarıçap, y] noktaları). */
export function lathe(profile: Array<[number, number]>, seg = 24): THREE.BufferGeometry {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg)
}

/** Kıvrımlı kablo: kontrol noktalarından Catmull-Rom tüpü. */
export function cableGeo(pts: Array<[number, number, number]>, r: number, tubular = 14, radial = 5): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5)
  return new THREE.TubeGeometry(c, tubular, r, radial, false)
}

export function mulberry(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

export function triCount(o: THREE.Object3D): number {
  let n = 0
  o.traverse((x) => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    const g = m.geometry, c = g.index ? g.index.count / 3 : g.attributes.position.count / 3
    n += c * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1)
  })
  return Math.round(n)
}
