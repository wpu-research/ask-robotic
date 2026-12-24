// Parça modellerinin ortak araçları: malzeme/geometri/doku önbelleği, temel şekiller, serigrafi dokusu ve
// çizim çağrısını azaltmak için parçaları malzemeye göre birleştirme. Birim mm.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type P = [number, number, number]
export type Axis = 'x' | 'y' | 'z'

// ---------- Malzemeler ----------
const mats = new Map<string, THREE.MeshStandardMaterial>()
export function std(color: number, roughness = 0.6, metalness = 0): THREE.MeshStandardMaterial {
  const key = `${color},${roughness},${metalness}`
  let m = mats.get(key)
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); mats.set(key, m) }
  return m
}
// PCB mat, plastik yarı parlak, metal parlak
export const pcb = (c: number) => std(c, 0.72)
export const plastic = (c: number) => std(c, 0.42)
export const metal = (c: number) => std(c, 0.3, 0.65)

export const M = {
  black: plastic(0x17181b),
  chip: std(0x1d1e22, 0.55),
  rubber: std(0x202023, 0.92),
  white: plastic(0xeeece6),
  silver: metal(0xc6ccd4),
  steel: metal(0x9aa1ab),
  gold: metal(0xd9b354),
  brass: metal(0xc9a54a),
  copper: metal(0xc07c46),
  red: plastic(0xc62828),
  acrylic: new THREE.MeshPhysicalMaterial({ color: 0xdff1f5, roughness: 0.08, transparent: true, opacity: 0.34, depthWrite: false }),
  lens: new THREE.MeshStandardMaterial({ color: 0x8fc4ff, roughness: 0.08, transparent: true, opacity: 0.72 }),
  ledRed: new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0x3a0704, roughness: 0.15, transparent: true, opacity: 0.86 }),
}

// ---------- Geometri ----------
const cache = new Map<string, THREE.BufferGeometry>()
export function geo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key)
  if (!g) { g = make(); cache.set(key, g) }
  return g
}

export function mesh(g: THREE.Object3D, geometry: THREE.BufferGeometry, mat: THREE.Material, p: P = [0, 0, 0]): THREE.Mesh {
  const m = new THREE.Mesh(geometry, mat)
  m.position.set(...p)
  m.castShadow = true
  m.receiveShadow = true
  g.add(m)
  return m
}

/** Kutu: boyut [x, y, z], merkez p. */
export const box = (g: THREE.Object3D, mat: THREE.Material, [sx, sy, sz]: P, p: P) =>
  mesh(g, geo(`b${sx},${sy},${sz}`, () => new THREE.BoxGeometry(sx, sy, sz)), mat, p)

/** Silindir: yarıçap r, boy h, verilen eksen boyunca, merkez p. */
export function cyl(g: THREE.Object3D, mat: THREE.Material, r: number, h: number, p: P, axis: Axis = 'y', seg = 24): THREE.Mesh {
  return mesh(g, geo(`c${r},${h},${axis},${seg}`, () => {
    const c = new THREE.CylinderGeometry(r, r, h, seg)
    if (axis === 'x') c.rotateZ(-Math.PI / 2)
    if (axis === 'z') c.rotateX(Math.PI / 2)
    return c
  }), mat, p)
}

/** İki nokta arasında yuvarlak çubuk/tel. */
export function rod(g: THREE.Object3D, mat: THREE.Material, a: P, b: P, r: number): THREE.Mesh {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a))
  const len = Math.round(d.length() * 1000) / 1000
  const m = cyl(g, mat, r, len, [a[0] + d.x / 2, a[1] + d.y / 2, a[2] + d.z / 2], 'y', 10)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
  return m
}

/** Kırık çizgi boyunca tel (köşeler küreyle yumuşar). */
export function lead(g: THREE.Object3D, mat: THREE.Material, pts: P[], r: number) {
  for (let i = 0; i + 1 < pts.length; i++) rod(g, mat, pts[i], pts[i + 1], r)
  for (const p of pts.slice(1, -1)) mesh(g, geo(`s${r}`, () => new THREE.SphereGeometry(r, 8, 6)), mat, p)
}

/** Yukarı bakan yarım küre. */
export const dome = (g: THREE.Object3D, mat: THREE.Material, r: number, p: P) =>
  mesh(g, geo(`d${r}`, () => new THREE.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2)), mat, p)

export function roundedOutline(hx: number, hz: number, r: number): THREE.Shape {
  const s = new THREE.Shape()
  s.moveTo(-hx + r, -hz)
  s.lineTo(hx - r, -hz)
  s.absarc(hx - r, -hz + r, r, -Math.PI / 2, 0, false)
  s.lineTo(hx, hz - r)
  s.absarc(hx - r, hz - r, r, 0, Math.PI / 2, false)
  s.lineTo(-hx + r, hz)
  s.absarc(-hx + r, hz - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(-hx, -hz + r)
  s.absarc(-hx + r, -hz + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}
export const roundHole = (cx: number, cy: number, r: number): THREE.Path => new THREE.Path().absarc(cx, cy, r, 0, Math.PI * 2, true)

/** Köşeleri yuvarlak yatay levha, üst yüzü y'de, delikli ([x, z, r]). */
export function plate(g: THREE.Object3D, mat: THREE.Material, lx: number, lz: number, t: number, r: number, y: number, holes: Array<[number, number, number]> = []) {
  return mesh(g, geo(`pl${lx},${lz},${t},${r},${holes.join(';')}`, () => {
    const s = roundedOutline(lx / 2, lz / 2, r)
    for (const [x, z, hr] of holes) s.holes.push(roundHole(x, -z, hr))
    const e = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 8 })
    e.rotateX(-Math.PI / 2)
    e.translate(0, -t, 0)
    return e
  }), mat, [0, y, 0])
}

// ---------- Serigrafi ----------
export interface Silk {
  /** (x, z) kartın merkezine göre mm; size yazı boyu mm; rot radyan. */
  text(s: string, x: number, z: number, size?: number, rot?: number, color?: string): void
  rect(x: number, z: number, w: number, d: number, fill?: string): void
  circle(x: number, z: number, r: number, color?: string, fill?: boolean): void
  line(pts: Array<[number, number]>, width?: number, color?: string): void
}

const textures = new Map<string, THREE.MeshStandardMaterial>()

/** Kartın üst yüzü: PCB rengi + beyaz yazılar/pedler. Doku anahtar başına bir kez çizilir. DOM yoksa düz renk. */
export function silk(g: THREE.Object3D, key: string, w: number, d: number, y: number, color: number, draw: (s: Silk) => void, at: [number, number] = [0, 0]) {
  let mat = textures.get(key)
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color, roughness: 0.72 })
    const c = typeof document === 'undefined' ? null : document.createElement('canvas')
    const x2d = c?.getContext('2d')
    if (c && x2d) {
      const k = Math.min(16, 1024 / Math.max(w, d))
      c.width = Math.round(w * k); c.height = Math.round(d * k)
      const X = (x: number) => (x + w / 2) * k, Z = (z: number) => (z + d / 2) * k
      x2d.fillStyle = `#${color.toString(16).padStart(6, '0')}`
      x2d.fillRect(0, 0, c.width, c.height)
      const white = '#eef3f6'
      draw({
        text(s, x, z, size = 1.6, rot = 0, col = white) {
          x2d.save(); x2d.translate(X(x), Z(z)); x2d.rotate(rot)
          x2d.font = `700 ${size * k}px ui-sans-serif, Arial, sans-serif`
          x2d.fillStyle = col; x2d.textAlign = 'center'; x2d.textBaseline = 'middle'
          x2d.fillText(s, 0, 0); x2d.restore()
        },
        rect(x, z, rw, rd, fill) {
          if (fill) { x2d.fillStyle = fill; x2d.fillRect(X(x - rw / 2), Z(z - rd / 2), rw * k, rd * k) }
          else { x2d.strokeStyle = white; x2d.lineWidth = 0.22 * k; x2d.strokeRect(X(x - rw / 2), Z(z - rd / 2), rw * k, rd * k) }
        },
        circle(x, z, r, col = white, fill = false) {
          x2d.beginPath(); x2d.arc(X(x), Z(z), r * k, 0, Math.PI * 2)
          if (fill) { x2d.fillStyle = col; x2d.fill() }
          else { x2d.strokeStyle = col; x2d.lineWidth = 0.22 * k; x2d.stroke() }
        },
        line(pts, width = 0.3, col = 'rgba(255,255,255,.16)') {
          x2d.strokeStyle = col; x2d.lineWidth = width * k; x2d.lineJoin = 'round'; x2d.beginPath()
          pts.forEach(([x, z], i) => (i ? x2d.lineTo(X(x), Z(z)) : x2d.moveTo(X(x), Z(z))))
          x2d.stroke()
        },
      })
      const map = new THREE.CanvasTexture(c)
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = 8
      mat.map = map
      mat.color.set(0xffffff)
    }
    textures.set(key, mat)
  }
  const m = mesh(g, geo(`sk${w},${d}`, () => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), mat, [at[0], y, at[1]])
  m.castShadow = false
  return m
}

// ---------- Elektronik parçacıkları ----------
/** Erkek pin başlığı: siyah plastik (tabanı y0'da) + kare pinler. `at`: pinlerin [x, z] yerleri. */
export function pins(g: THREE.Object3D, at: Array<[number, number]>, y0: number, len = 6) {
  for (const [x, z] of at) {
    box(g, M.black, [2.5, 2.5, 2.5], [x, y0 + 1.25, z])
    box(g, M.gold, [0.66, len, 0.66], [x, y0 + 2.5 + len / 2, z])
  }
}
/** Dişi başlık: siyah blok + her pin için kare delik. Üst yüzü y0 + h. */
export function socket(g: THREE.Object3D, x0: number, n: number, z: number, y0: number, h = 8.5) {
  const len = n * 2.54
  box(g, M.black, [len - 0.1, h, 2.5], [x0 + len / 2 - 1.27, y0 + h / 2, z])
  for (let i = 0; i < n; i++) {
    box(g, std(0x6b6455, 0.5, 0.3), [1.5, 0.1, 1.5], [x0 + i * 2.54, y0 + h + 0.02, z])
    box(g, std(0x050506, 1), [0.9, 0.12, 0.9], [x0 + i * 2.54, y0 + h + 0.04, z])
  }
}
/** Alüminyum elektrolitik kondansatör. */
export function capacitor(g: THREE.Object3D, x: number, y0: number, z: number, r: number, h: number) {
  cyl(g, M.black, r * 1.12, 0.8, [x, y0 + 0.4, z])
  cyl(g, M.silver, r, h, [x, y0 + h / 2, z])
  box(g, M.black, [r * 0.55, 0.1, r * 1.5], [x + r * 0.5, y0 + h + 0.05, z])
}
/** Küçük SMD direnç/kondansatör. */
export function smd(g: THREE.Object3D, x: number, y0: number, z: number, along: 'x' | 'z' = 'x', body: THREE.Material = M.chip) {
  const s = (l: number, h: number, w: number): P => (along === 'x' ? [l, h, w] : [w, h, l])
  box(g, body, s(1.2, 0.55, 0.9), [x, y0 + 0.28, z])
  for (const d of [-0.8, 0.8]) box(g, M.silver, s(0.45, 0.5, 0.9), along === 'x' ? [x + d, y0 + 0.25, z] : [x, y0 + 0.25, z + d])
}
/** Entegre: gövde + iki yanda (quad ise dört yanda) bacaklar. */
export function chip(g: THREE.Object3D, x: number, y0: number, z: number, lx: number, lz: number, h: number, legs: number, quad = false) {
  box(g, M.chip, [lx, h, lz], [x, y0 + 0.35 + h / 2, z])
  cyl(g, std(0x55575c, 0.6), 0.45, 0.08, [x - lx / 2 + 1, y0 + 0.37 + h, z + lz / 2 - 1], 'y', 10)
  for (let i = 0; i < legs; i++) {
    const t = (i + 0.5) / legs - 0.5
    for (const s of [-1, 1]) {
      box(g, M.silver, [0.45, 0.35, 1], [x + t * lx, y0 + 0.4, z + s * (lz / 2 + 0.5)])
      if (quad) box(g, M.silver, [1, 0.35, 0.45], [x + s * (lx / 2 + 0.5), y0 + 0.4, z + t * lz])
    }
  }
}
/** Mavi ayarlı direnç (trimpot), pirinç vidalı. */
export function trimpot(g: THREE.Object3D, x: number, y0: number, z: number) {
  box(g, plastic(0x2a75e6), [6.2, 4.6, 6.2], [x, y0 + 2.3, z])
  cyl(g, M.brass, 1.9, 0.5, [x, y0 + 4.8, z], 'y', 16)
  box(g, M.black, [3, 0.15, 0.6], [x, y0 + 5.07, z])
  box(g, M.black, [0.6, 0.15, 3], [x, y0 + 5.07, z])
}

// ---------- Birleştirme ----------
interface Baked { meshes: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material; shadow: boolean }>; lines: THREE.LineSegments[] }
const vmats = new Map<string, THREE.MeshStandardMaterial>()

/**
 * Ham modeli az sayıda ağa indirger: düz renkli malzemeler köşe rengine yazılıp pürüz/metal sınıfına göre,
 * dokulu ve saydam olanlar malzemesine göre birleşir.
 */
function bake(raw: THREE.Group, splitY?: number): Baked {
  raw.updateMatrixWorld(true)
  const buckets = new Map<string, { list: THREE.BufferGeometry[]; material: THREE.Material; shadow: boolean }>()
  const lines: THREE.LineSegments[] = []
  const center = new THREE.Vector3()
  raw.traverse((o) => {
    if (o instanceof THREE.LineSegments) { lines.push(o); return }
    if (!(o instanceof THREE.Mesh)) return
    const src = o.material as THREE.MeshStandardMaterial
    const flat = src.type === 'MeshStandardMaterial' && !src.map && !src.transparent
    // `splitY`: bu yüksekliğin üstündekiler ayrı ağda kalır (arenadaki rover servo başlığını ayırır)
    const high = splitY !== undefined && new THREE.Box3().setFromObject(o).getCenter(center).y > splitY
    const key = (flat ? `v${src.roughness},${src.metalness}` : src.uuid) + (high ? '^' : '')
    let b = buckets.get(key)
    if (!b) {
      let material: THREE.Material = src
      if (flat) {
        const vkey = `${src.roughness},${src.metalness}`
        let v = vmats.get(vkey)
        if (!v) { v = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: src.roughness, metalness: src.metalness }); vmats.set(vkey, v) }
        material = v
      }
      b = { list: [], material, shadow: o.castShadow }
      buckets.set(key, b)
    }
    const base = o.geometry as THREE.BufferGeometry
    // dizinli tutulur: köşe sayısı (bellek, telefon) düşük kalır
    const geometry = base.index ? base.clone() : mergeVertices(base)
    geometry.clearGroups()
    geometry.applyMatrix4(o.matrixWorld)
    if (flat) {
      const n = geometry.getAttribute('position').count, col = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) col.set([src.color.r, src.color.g, src.color.b], i * 3)
      geometry.setAttribute('color', new THREE.BufferAttribute(col, 3))
    }
    b.list.push(geometry)
  })
  const meshes = [...buckets.values()].map((b) => {
    const geometry = mergeGeometries(b.list, false)!
    for (const g of b.list) g.dispose()
    return { geometry, material: b.material, shadow: b.shadow }
  })
  return { meshes, lines }
}

const baked = new Map<string, Baked>()

/** Anahtara göre bir kez kurulup birleştirilen modelin yeni bir kopyası (geometri/malzeme paylaşılır). */
export function assemble(key: string, build: (g: THREE.Group) => void, splitY?: number): THREE.Group {
  let b = baked.get(key)
  if (!b) {
    const raw = new THREE.Group()
    build(raw)
    b = bake(raw, splitY)
    baked.set(key, b)
  }
  const g = new THREE.Group()
  for (const { geometry, material, shadow } of b.meshes) mesh(g, geometry, material).castShadow = shadow
  for (const l of b.lines) g.add(l.clone())
  return g
}

/** Metal ve plastik yüzeyler yansısın diye yordamsal ortam haritası. Dönen işlev serbest bırakır. */
export function applyEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene, intensity = 0.22): () => void {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const target = pmrem.fromScene(room, 0.04)
  scene.environment = target.texture
  // ortam ışığı eklendiği kadar dolgu ışığı kısılır, açık zemin patlamasın
  scene.traverse((l) => {
    if (l instanceof THREE.HemisphereLight) l.intensity *= 0.45
    if (l instanceof THREE.DirectionalLight) l.intensity *= 0.85
  })
  scene.environmentIntensity = intensity
  room.dispose()
  pmrem.dispose()
  return () => { scene.environment = null; target.dispose() }
}
