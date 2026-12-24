// 4WD Arduino rover kitinin 15 parçasının yordamsal 3B modelleri (dış model/doku yok). Birim mm.
// Eksenler: +x ön, +y yukarı, +z sağ. Her parçanın yerel başlangıcı bench3d.ts'teki yuva noktasına oturur.
import * as THREE from 'three'
import type { PartKind } from '@/lib/rover/bench3d'

// ---------- Paylaşılan malzemeler ----------
const std = (color: number, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness })

const M = {
  acrylic: new THREE.MeshPhysicalMaterial({ color: 0xdff1f5, roughness: 0.12, transparent: true, opacity: 0.34, depthWrite: false }),
  black: std(0x16171a, 0.55),
  rubber: std(0x1c1c1e, 0.95),
  yellow: std(0xf2b01e, 0.5),
  white: std(0xf1eee4, 0.5),
  silver: std(0xc9ced6, 0.35, 0.6),
  brass: std(0xc9a227, 0.35, 0.8),
  copper: std(0xb8733a, 0.4, 0.7),
  teal: std(0x0f7f8a),
  red: std(0xc62828),
  pcbBlue: std(0x1f5fbf),
  imuBlue: std(0x1f4fb0),
  servoBlue: std(0x2563c9, 0.4),
  terminal: std(0x1e63c9, 0.5),
  cell: std(0x2f6fd6, 0.35, 0.15),
  purple: std(0x6a3fb5),
  orange: std(0xd98a3a, 0.45),
  trace: std(0x4a2a12, 0.7),
  beige: std(0xd8c29a),
  wireRed: std(0xd32f2f, 0.5),
  lensBlue: new THREE.MeshStandardMaterial({ color: 0x5aa7ff, roughness: 0.15, transparent: true, opacity: 0.7 }),
  ledRed: std(0xff5a4a, 0.3),
  ledGreen: std(0x52d66a, 0.3),
}
const edgeMat = new THREE.LineBasicMaterial({ color: 0x9fb8c2 })

// ---------- Geometri önbelleği ----------
const cache = new Map<string, THREE.BufferGeometry>()
function geo(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key)
  if (!g) { g = make(); cache.set(key, g) }
  return g
}

type Axis = 'x' | 'y' | 'z'
type P = [number, number, number]

function mesh(g: THREE.Group, geometry: THREE.BufferGeometry, mat: THREE.Material, p: P = [0, 0, 0]): THREE.Mesh {
  const m = new THREE.Mesh(geometry, mat)
  m.position.set(...p)
  m.castShadow = true
  m.receiveShadow = true
  g.add(m)
  return m
}

/** Kutu: boyut [x, y, z], merkez p. */
const box = (g: THREE.Group, mat: THREE.Material, [sx, sy, sz]: P, p: P) =>
  mesh(g, geo(`b${sx},${sy},${sz}`, () => new THREE.BoxGeometry(sx, sy, sz)), mat, p)

/** Silindir: yarıçap r, boy h, verilen eksen boyunca, merkez p. */
function cyl(g: THREE.Group, mat: THREE.Material, r: number, h: number, p: P, axis: Axis = 'y', seg = 24): THREE.Mesh {
  return mesh(g, geo(`c${r},${h},${axis},${seg}`, () => {
    const c = new THREE.CylinderGeometry(r, r, h, seg)
    if (axis === 'x') c.rotateZ(-Math.PI / 2)
    if (axis === 'z') c.rotateX(Math.PI / 2)
    return c
  }), mat, p)
}

/** Aşağı bakan yarım küre (LED kubbesi). */
const dome = (g: THREE.Group, mat: THREE.Material, r: number, p: P) =>
  mesh(g, geo(`d${r}`, () => new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), mat, p)

// ---------- Akrilik katlar ----------
function roundedOutline(hx: number, hz: number, r: number): THREE.Shape {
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

// Şekil XY'de çizilir; -90° döndürünce şekil y'si -z olur (delikler z'de simetrik ya da z=0).
function rectHole(cx: number, cz: number, lx: number, lz: number): THREE.Path {
  const p = new THREE.Path()
  p.moveTo(cx - lx / 2, -cz - lz / 2)
  p.lineTo(cx - lx / 2, -cz + lz / 2)
  p.lineTo(cx + lx / 2, -cz + lz / 2)
  p.lineTo(cx + lx / 2, -cz - lz / 2)
  p.closePath()
  return p
}
const roundHole = (cx: number, cy: number, r: number): THREE.Path => new THREE.Path().absarc(cx, cy, r, 0, Math.PI * 2, true)

function deck(g: THREE.Group, key: string, slots: () => THREE.Path[]) {
  const plate = geo(key, () => {
    const s = roundedOutline(125, 75, 18)
    for (const x of [-116, 116]) for (const z of [-64, 64]) s.holes.push(roundHole(x, z, 1.7))
    s.holes.push(...slots())
    const e = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 8 })
    e.rotateX(-Math.PI / 2)
    e.translate(0, -3, 0)
    return e
  })
  mesh(g, plate, M.acrylic)
  g.add(new THREE.LineSegments(geo(`${key}-edge`, () => new THREE.EdgesGeometry(plate, 30)), edgeMat))
}

// Alt kat: kablo yarığı + motor braket yarıkları
function deckAlt(g: THREE.Group) {
  deck(g, 'deck-alt', () => {
    const holes = [rectHole(0, 0, 60, 10)]
    for (const x of [-82, -58, 58, 82]) for (const z of [-64, -40, 40, 64]) holes.push(rectHole(x, z, 12, 3))
    return holes
  })
}

// Üst kat: kablo yarığı + servo yarığı
function deckUst(g: THREE.Group) {
  deck(g, 'deck-ust', () => [rectHole(-25, 0, 50, 10), rectHole(103, 0, 24, 13)])
}

// TT dişli motor + akrilik braket
function ttMotor(g: THREE.Group) {
  cyl(g, M.white, 2.7, 38, [0, 11, 0], 'z', 20)
  box(g, M.yellow, [36, 22, 19], [-9, 11, 0])
  box(g, M.yellow, [38, 19, 17], [-9, 11, 0])
  cyl(g, M.yellow, 5, 20, [0, 11, 0], 'z', 20)
  cyl(g, M.silver, 10, 26, [-41, 11, 0], 'x')
  cyl(g, M.white, 9, 4, [-56, 11, 0], 'x')
  for (const z of [-9.4, 9.4]) box(g, M.copper, [3, 4, 1.4], [-56, 11, z])
  for (const z of [-11.5, 11.5]) box(g, M.acrylic, [24, 24, 3], [-10, 12, z])
  for (const x of [-18, -3]) {
    cyl(g, M.silver, 1.5, 28, [x, 4, 0], 'z', 12)
    for (const z of [-14, 14]) cyl(g, M.silver, 2.75, 2, [x, 4, z], 'z', 16)
  }
}

// 65 mm teker: dişli lastik + 5 delikli sarı jant
function ring(key: string, outer: number, holes: () => THREE.Path[], depth: number): THREE.BufferGeometry {
  return geo(key, () => {
    const s = new THREE.Shape()
    s.absarc(0, 0, outer, 0, Math.PI * 2, false)
    s.holes.push(...holes())
    const e = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 24 })
    e.translate(0, 0, -depth / 2)
    return e
  })
}

function teker(g: THREE.Group) {
  mesh(g, ring('tyre', 31.5, () => [roundHole(0, 0, 24)], 26), M.rubber)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    box(g, M.rubber, [1.4, 4, 24], [Math.cos(a) * 31.8, Math.sin(a) * 31.8, 0]).rotation.z = a
  }
  mesh(g, ring('rim', 24.1, () => {
    const holes = [roundHole(0, 0, 3)]
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i / 5) * Math.PI * 2
      holes.push(roundHole(Math.cos(a) * 14.5, Math.sin(a) * 14.5, 6.5))
    }
    return holes
  }, 18), M.yellow)
  mesh(g, ring('hub', 6.5, () => [roundHole(0, 0, 3)], 22), M.yellow)
}

// 2'li 18650 yuvası + piller + anahtar
function pilYuva(g: THREE.Group) {
  box(g, M.black, [77, 2, 41], [0, 1, 0])
  for (const z of [-19.5, 19.5]) box(g, M.black, [77, 18, 2], [0, 11, z])
  for (const x of [-37.5, 37.5]) box(g, M.black, [2, 18, 37], [x, 11, 0])
  for (const z of [-9.6, 9.6]) {
    cyl(g, M.cell, 9, 65, [0, 11, z], 'x')
    for (const x of [-33.1, 33.1]) cyl(g, M.silver, x > 0 ? 3 : 6, 1.2, [x, 11, z], 'x', 20)
    for (const x of [-35.1, 35.1]) box(g, M.silver, [2.8, 6, 6], [x, 11, z])
  }
  box(g, M.black, [10, 6, 5], [12, 10, 23])
  box(g, M.silver, [3, 3, 1], [10.5, 10, 25.7])
  cyl(g, M.wireRed, 1, 12, [-44.5, 8, -4], 'x', 10)
  cyl(g, M.black, 1, 12, [-44.5, 8, 4], 'x', 10)
}

// M3 pirinç ara parça (altıgen) + vida başları
function araParca(g: THREE.Group) {
  cyl(g, M.brass, 3, 45, [0, 22.5, 0], 'y', 6)
  for (const y of [-1, 46]) {
    cyl(g, M.silver, 2.75, 2, [0, y, 0], 'y', 20)
    box(g, M.black, [3.6, 0.3, 0.7], [0, y < 0 ? -2 : 47, 0])
  }
}

// PCB altındaki küçük ayaklar
function feet(g: THREE.Group, dx: number, dz: number, h: number) {
  for (const x of [-dx, dx]) for (const z of [-dz, dz]) cyl(g, M.white, 1.8, h, [x, h / 2, z], 'y', 12)
}

/** Pin başlığı: siyah plastik şerit + 2.54 aralıklı pinler (x ya da z boyunca). */
function header(g: THREE.Group, n: number, p: P, h: number, pin: number, along: 'x' | 'z' = 'x') {
  const len = n * 2.54
  box(g, M.black, along === 'x' ? [len, h, 2.5] : [2.5, h, len], p)
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * 2.54
    box(g, M.brass, [0.7, pin, 0.7], [p[0] + (along === 'x' ? o : 0), p[1] + (h + pin) / 2, p[2] + (along === 'z' ? o : 0)])
  }
}

// Arduino Uno
function uno(g: THREE.Group) {
  box(g, M.teal, [68.6, 1.6, 53.4], [0, 4.8, 0])
  feet(g, 30, 19, 4)
  box(g, M.silver, [12.3, 11, 12], [-28.15, 11.1, -14])
  box(g, M.black, [0.4, 6, 8], [-34.3, 11.1, -14])
  box(g, M.black, [14, 11, 9], [-27.3, 11.1, 16])
  // Dişi başlıklar: her kenarda iki parça, üstte delik çizgisi
  for (const [x, len, z] of [[-3, 22, -24], [21, 22, -24], [-3, 18, 24], [20.5, 23, 24]] as const) {
    box(g, M.black, [len, 8.5, 2.5], [x, 9.85, z])
    box(g, M.trace, [len - 2, 0.2, 0.8], [x, 14.15, z])
  }
  box(g, M.black, [35, 4, 9], [6, 8, 10])
  for (let i = 0; i < 14; i++) for (const z of [4.9, 15.1]) box(g, M.silver, [0.9, 2, 1.2], [-10.5 + i * 2.54, 6.6, z])
  box(g, M.silver, [6, 2.5, 6], [-28, 6.85, -2])
  cyl(g, M.red, 1.8, 1.2, [-28, 8.6, -2], 'y', 16)
  box(g, M.silver, [11, 3.5, 4.5], [-10, 7.35, -5])
  box(g, M.ledGreen, [2, 0.9, 1.2], [8, 6.05, -10])
  box(g, M.ledRed, [2, 0.9, 1.2], [13, 6.05, -10])
}

// L298N motor sürücü
function l298n(g: THREE.Group) {
  box(g, M.red, [43, 1.6, 43], [0, 3.8, 0])
  feet(g, 18, 18, 3)
  box(g, M.black, [23, 3, 16], [0, 6.1, 0])
  for (let i = 0; i < 6; i++) box(g, M.black, [2, 25, 16], [-10.5 + i * 4.2, 17.1, 0])
  for (const s of [-1, 1]) {
    for (const x of [-10.5, 0.5]) {
      box(g, M.terminal, [10, 10, 8], [x, 9.6, s * 17.5])
      for (const dx of [-2.5, 2.5]) cyl(g, M.silver, 1.6, 0.6, [x + dx, 14.8, s * 17.5], 'y', 12)
    }
    cyl(g, M.black, 4, 10, [16.5, 9.6, s * 12.5])
    cyl(g, M.silver, 3.2, 0.4, [16.5, 14.8, s * 12.5])
  }
  box(g, M.terminal, [8, 10, 15], [17.5, 9.6, 0])
  for (const z of [-5, 0, 5]) cyl(g, M.silver, 1.6, 0.6, [17.5, 14.8, z], 'y', 12)
  header(g, 6, [-17, 5.85, 0], 2.5, 6, 'z')
}

// SG90 servo + HC-SR04
function servoMesafe(g: THREE.Group) {
  box(g, M.servoBlue, [23, 22, 12.5], [0, 11, 0])
  box(g, M.servoBlue, [32, 2.5, 12.5], [0, 16, 0])
  for (const x of [-13.7, 13.7]) cyl(g, M.silver, 1.4, 0.6, [x, 17.5, 0], 'y', 12)
  cyl(g, M.servoBlue, 5.75, 4, [5, 24, 0])
  cyl(g, M.white, 2.5, 3, [5, 27.5, 0], 'y', 20)
  // Servo kolu + U braket
  box(g, M.white, [6, 1.5, 32], [3, 29.75, 0])
  cyl(g, M.white, 4, 1.5, [5, 29.75, 0], 'y', 20)
  box(g, M.black, [9.2, 1.5, 48], [0.6, 31.25, 0])
  for (const z of [-23.25, 23.25]) box(g, M.black, [9.2, 15, 1.5], [0.6, 39.5, z])
  // HC-SR04
  box(g, M.pcbBlue, [1.6, 20, 45], [6, 42, 0])
  for (const z of [-13, 13]) {
    cyl(g, M.silver, 8, 12, [12.8, 42, z], 'x', 28)
    cyl(g, M.black, 6.2, 0.3, [18.85, 42, z], 'x', 28)
    cyl(g, M.silver, 2, 0.3, [19, 42, z], 'x', 16)
  }
  box(g, M.silver, [2.4, 3.5, 7], [8, 48.5, 0])
  box(g, M.black, [2.5, 2.5, 10.2], [8, 34.5, 0])
  for (let i = 0; i < 4; i++) box(g, M.brass, [4, 0.7, 0.7], [11, 34.5, (i - 1.5) * 2.54])
}

// TCRT5000 çizgi sensörü (alt yüz)
function irCizgi(g: THREE.Group) {
  cyl(g, M.white, 3, 5, [0, -2.5, 0], 'y', 20)
  box(g, M.pcbBlue, [32, 1.6, 14], [0, -5.8, 0])
  box(g, M.black, [10, 5, 6], [11, -9.1, 0])
  dome(g, M.lensBlue, 1.7, [8.7, -11.6, 0])
  dome(g, M.black, 1.7, [13.3, -11.6, 0])
  box(g, M.terminal, [6, 3.5, 6], [-6.5, -3.25, 0])
  cyl(g, M.white, 1.8, 0.4, [-6.5, -1.4, 0], 'y', 16)
  box(g, M.black, [2.5, 1.5, 7.6], [-14, -4.25, 0])
  for (let i = -1; i <= 1; i++) box(g, M.brass, [0.7, 3, 0.7], [-14, -2, i * 2.54])
}

// TCS34725 renk sensörü (alt yüz)
function tcs(g: THREE.Group) {
  cyl(g, M.white, 3, 4, [0, -2, 0], 'y', 20)
  box(g, M.purple, [20, 1.6, 20], [0, -4.8, 0])
  box(g, M.black, [3, 1, 3], [0, -6.1, 0])
  box(g, M.white, [3, 1.5, 3], [5.5, -6.35, 0])
  for (let i = 0; i < 7; i++) cyl(g, M.brass, 0.8, 0.2, [-8, -5.65, (i - 3) * 2.54], 'y', 10)
}

// Tampon mikro anahtarı
function tampon(g: THREE.Group) {
  box(g, M.black, [6.5, 10, 20], [0, 5, 0])
  const angle = Math.atan2(8, 22)
  box(g, M.silver, [0.6, 4, Math.hypot(8, 22)], [7.55, 5, 0]).rotation.y = angle
  cyl(g, M.white, 2.5, 4.4, [11.5, 5, 9], 'y', 20)
  cyl(g, M.silver, 0.8, 4.8, [11.5, 5, 9], 'y', 10)
  for (const z of [-7, 0, 7]) box(g, M.silver, [0.8, 3, 2], [0, -1.5, z])
}

// LDR ışık sensörü modülü
function ldr(g: THREE.Group) {
  box(g, M.pcbBlue, [14, 1.6, 10], [0, 2.8, 0])
  feet(g, 4.5, 2.5, 2)
  for (const z of [-1.5, 1.5]) box(g, M.silver, [0.5, 6, 0.5], [-1.5, 6.6, z])
  cyl(g, M.orange, 2.5, 2, [-1.5, 10.6, 0])
  for (let i = -2; i <= 2; i++) box(g, M.trace, [0.35, 0.1, i % 2 === 0 ? 3.6 : 3], [-1.5 + i * 0.7, 11.65, 0])
  for (let i = -2; i < 2; i++) box(g, M.trace, [0.7, 0.1, 0.35], [-1.15 + i * 0.7, 11.65, i % 2 === 0 ? 1.4 : -1.4])
  cyl(g, M.beige, 1.2, 5, [4.5, 4.8, 0], 'z', 14)
  cyl(g, M.trace, 1.25, 0.8, [4.5, 4.8, -0.8], 'z', 14)
  cyl(g, M.red, 1.25, 0.8, [4.5, 4.8, 0.8], 'z', 14)
}

// MPU6050 ivme/jiroskop modülü
function mpu6050(g: THREE.Group) {
  box(g, M.imuBlue, [21, 1.6, 16], [0, 2.8, 0])
  feet(g, 8, 5, 2)
  box(g, M.black, [4, 1, 4], [0, 4.1, 0])
  header(g, 8, [0, 4.85, -6.5], 2.5, 3)
  for (const x of [-7.5, 7.5]) {
    cyl(g, M.silver, 2.2, 0.2, [x, 3.65, 4.8], 'y', 16)
    cyl(g, M.black, 1.4, 0.3, [x, 3.72, 4.8], 'y', 16)
  }
}

// Aktif buzzer
function buzzer(g: THREE.Group) {
  cyl(g, M.black, 6, 9.5, [0, 4.75, 0], 'y', 28)
  cyl(g, M.trace, 1, 0.2, [0, 9.6, 0], 'y', 16)
  box(g, M.white, [2.4, 0.2, 0.6], [3.3, 9.6, 0])
  box(g, M.white, [0.6, 0.2, 2.4], [3.3, 9.6, 0])
  for (const x of [-3.2, 3.2]) box(g, M.silver, [0.7, 3, 0.7], [x, -1.5, 0])
}

const BUILDERS: Record<PartKind, (g: THREE.Group) => void> = {
  'deck-alt': deckAlt,
  'deck-ust': deckUst,
  'tt-motor': ttMotor,
  teker,
  'pil-yuva': pilYuva,
  'ara-parca': araParca,
  uno,
  l298n,
  'servo-mesafe': servoMesafe,
  'ir-cizgi': irCizgi,
  tcs34725: tcs,
  tampon,
  ldr,
  mpu6050,
  buzzer,
}

/** Parçanın modelini kurar. Birim mm. Her çağrı yeni bir Group döner (geometri/malzeme paylaşılır). */
export function buildPart(kind: PartKind): THREE.Group {
  const g = new THREE.Group()
  g.name = kind
  BUILDERS[kind](g)
  return g
}

/** Parçanın yaklaşık kutusu (mm), yerel çerçevede: seçim/vurgulama için. */
export const PART_BOX: Record<PartKind, { min: [number, number, number]; max: [number, number, number] }> = {
  'deck-alt': { min: [-125, -3, -75], max: [125, 0, 75] },
  'deck-ust': { min: [-125, -3, -75], max: [125, 0, 75] },
  'tt-motor': { min: [-58, 0, -19], max: [10, 24, 19] },
  teker: { min: [-32.5, -32.5, -13], max: [32.5, 32.5, 13] },
  'pil-yuva': { min: [-50.5, 0, -20.5], max: [38.5, 20, 26] },
  'ara-parca': { min: [-3, -2, -3], max: [3, 47, 3] },
  uno: { min: [-34.5, 0, -26.7], max: [34.3, 16.6, 26.7] },
  l298n: { min: [-21.5, 0, -21.5], max: [21.5, 29.6, 21.5] },
  'servo-mesafe': { min: [-16, 0, -24], max: [19, 52, 24] },
  'ir-cizgi': { min: [-16, -13.5, -7], max: [16, 0, 7] },
  tcs34725: { min: [-10, -7.1, -10], max: [10, 0, 10] },
  tampon: { min: [-3.25, -3, -11.5], max: [14, 10, 11.5] },
  ldr: { min: [-7, 0, -5], max: [7, 11.7, 5] },
  mpu6050: { min: [-10.5, 0, -8], max: [10.5, 9.1, 8] },
  buzzer: { min: [-6, -3, -6], max: [6, 9.7, 6] },
}
