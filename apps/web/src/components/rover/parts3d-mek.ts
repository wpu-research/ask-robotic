// Mekanik parçalar (mm): akrilik katlar, TT redüktörlü motor, 65 mm teker, 2×18650 yuvası, pirinç ara parça,
// SG90 servo (+ HC-SR04'lü sensör kafası) ve mikro anahtarlı tampon.
import * as THREE from 'three'
import { DIM_2WD } from '@/lib/rover/kits/ortak-2wd'
import { PIN_MM } from '@/lib/rover/wiring3d'
import { M, box, cyl, geo, lead, mesh, plastic, roundHole, roundedOutline, silk, std, type P } from './parts3d-ortak'
import { hcsr04 } from './parts3d-kart'

const edgeMat = new THREE.LineBasicMaterial({ color: 0x9fb8c2 })

// ---------- Akrilik katlar ----------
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

function deck(g: THREE.Group, key: string, slots: () => THREE.Path[]) {
  const shape = geo(key, () => {
    const s = roundedOutline(125, 75, 18)
    for (const x of [-116, 116]) for (const z of [-64, 64]) s.holes.push(roundHole(x, z, 1.7))
    // şasideki sıra sıra M3 delikleri
    for (const x of [-100, -80, -35, 35, 80]) for (const z of [-55, -20, 20, 55]) s.holes.push(roundHole(x, z, 1.6))
    s.holes.push(...slots())
    const e = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 8 })
    e.rotateX(-Math.PI / 2)
    e.translate(0, -3, 0)
    return e
  })
  mesh(g, shape, M.acrylic)
  g.add(new THREE.LineSegments(geo(`${key}-edge`, () => new THREE.EdgesGeometry(shape, 30)), edgeMat))
}

// Alt kat: kablo yarığı + motor braket yarıkları
export function deckAlt(g: THREE.Group) {
  deck(g, 'deck-alt', () => {
    const holes = [rectHole(0, 0, 60, 10)]
    for (const x of [-72, -58, 58, 72]) for (const z of [-70.2, -47.8, 47.8, 70.2]) holes.push(rectHole(x, z, 12, 3))
    return holes
  })
}

// Üst kat: kablo yarığı + servo yarığı
export function deckUst(g: THREE.Group) {
  deck(g, 'deck-ust', () => [rectHole(-25, 0, 50, 10), rectHole(103, 0, 24, 13)])
}

// ---------- 2WD kit şasisi (tek kat, 200 × 140 × 3): motor kulağı yarıkları + sarhoş teker delikleri ----------
/** `casterX`: sarhoş teker deliklerinin yeri; `extra`: kite özgü ek M3 delikleri [x, z] (braket, kıskaç, tampon). */
export function sasi2wd(g: THREE.Group, o: { casterX?: number; extra?: ReadonlyArray<readonly [number, number]> } = {}) {
  const D = DIM_2WD, casterX = o.casterX ?? D.casterX, extra = o.extra ?? []
  const key = o.casterX === undefined && !extra.length ? 'sasi-2wd' : `sasi-2wd:${casterX}:${extra.join(';')}`
  const shape = geo(key, () => {
    const s = roundedOutline(D.len / 2, D.wid / 2, 22)
    for (const side of [-1, 1]) {
      for (const t of [-1, 1]) s.holes.push(rectHole(D.tabX, side * D.motorZ + t * D.tabZ, 24.4, 3.2))
      for (const dx of [-1, 1]) s.holes.push(roundHole(casterX + dx * D.casterHole[0], side * D.casterHole[1], 1.7))
      for (const x of [-88, -20, 0, 20, 70, 88]) s.holes.push(roundHole(x, side * 45, 1.6))
      s.holes.push(roundHole(82, side * 21, 1.7))
    }
    s.holes.push(rectHole(12, 0, 34, 10))
    for (const [x, z] of extra) s.holes.push(roundHole(x, -z, 1.7))
    const e = new THREE.ExtrudeGeometry(s, { depth: D.thick, bevelEnabled: false, curveSegments: 8 })
    e.rotateX(-Math.PI / 2)
    e.translate(0, -D.thick, 0)
    return e
  })
  mesh(g, shape, M.acrylic)
  g.add(new THREE.LineSegments(geo(`${key}-edge`, () => new THREE.EdgesGeometry(shape, 30)), edgeMat))
}

/** Şasi altına takılan TT motor: braket yerine plakanın yarıklarından geçen iki akrilik kulak (yerel y 25 = plaka üstü). */
export function ttMotorAlt(g: THREE.Group) {
  ttMotor(g, false)
  for (const z of [-DIM_2WD.tabZ, DIM_2WD.tabZ]) {
    box(g, M.acrylic, [24, 24, 3], [-10, 13, z])
    for (const x of [-18, -3]) cyl(g, M.silver, 2.75, 1.6, [x, 5, z + Math.sign(z) * 2.3], 'z', 6)
  }
}

// ---------- Döner sarhoş teker: pirinç ara parçalar + rulmanlı tabla + çatal + teker ----------
/** Yerel başlangıç bağlantı yüzü (plakanın alt yüzü); en alt nokta -drop (küçük tekerli kitte daha kısa çatal). */
export function sarhosTeker(g: THREE.Group, drop: number = DIM_2WD.casterDrop) {
  const [hx, hz] = DIM_2WD.casterHole, r = 12.5, axle = r - drop, trail = -6
  for (const x of [-hx, hx]) for (const z of [-hz, hz]) {
    cyl(g, M.brass, 2.8, 12, [x, -6, z], 'y', 6)
    cyl(g, M.silver, 1.5, DIM_2WD.thick, [x, DIM_2WD.thick / 2, z], 'y', 12)
    cyl(g, M.silver, 2.7, 1.5, [x, DIM_2WD.thick + 0.75, z], 'y', 16)
  }
  box(g, M.steel, [32, 2, 26], [0, -13, 0])
  cyl(g, M.silver, 9, 2.4, [0, -15.2, 0], 'y', 28)
  box(g, M.steel, [18, 1.6, 15], [trail / 2, -17.2, 0])
  for (const z of [-6.4, 6.4]) box(g, M.steel, [9, -17 - axle + 4, 1.4], [trail, (-17 + axle - 4) / 2, z])
  cyl(g, M.rubber, r, 9, [trail, axle, 0], 'z', 32)
  cyl(g, M.white, 7, 9.4, [trail, axle, 0], 'z', 24)
  cyl(g, M.silver, 1.8, 16, [trail, axle, 0], 'z', 12)
}

// ---------- TT redüktörlü motor ----------
/** Yandan görünüşü (XY) verilen şekli z yönünde kalınlaştırır, hafif pahlı. */
function slab(g: THREE.Group, key: string, mat: THREE.Material, make: () => THREE.Shape, depth: number, p: P) {
  mesh(g, geo(key, () => {
    const e = new THREE.ExtrudeGeometry(make(), { depth: depth - 1, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 1, curveSegments: 10 })
    e.translate(0, 0, -(depth - 1) / 2)
    return e
  }), mat, p)
}

export function ttMotor(g: THREE.Group, bracket: boolean) {
  const yellow = plastic(0xf5b81c), seam = std(0xc08a0c, 0.6)
  // dişli kutusu: çıkış mili x=0'da, ön uç yuvarlak
  slab(g, 'tt-box', yellow, () => {
    const s = new THREE.Shape()
    s.moveTo(-28, -9.2)
    s.lineTo(2, -9.2)
    s.absarc(2, 0, 9.2, -Math.PI / 2, Math.PI / 2, false)
    s.lineTo(-28, 9.2)
    s.closePath()
    for (const y of [-6.2, 6.2]) s.holes.push(roundHole(6, y, 1.6))
    return s
  }, 18.6, [0, 11, 0])
  box(g, seam, [39, 0.5, 18.9], [-8.8, 11, 0])
  for (const z of [-9.4, 9.4]) {
    cyl(g, yellow, 4.6, 0.8, [0, 11, z], 'z', 24)
    for (const x of [-9, -23]) for (const y of [5.5, 16.5]) cyl(g, seam, 1.3, 0.4, [x, y, z], 'z', 12)
    cyl(g, yellow, 2, 1.6, [-11.5, 11, z * 1.06], 'z', 16)
  }
  // çift D kesimli beyaz mil
  for (const s of [-1, 1]) {
    cyl(g, M.white, 2.7, 7, [0, 11, s * 12.5], 'z', 20)
    box(g, M.white, [3.7, 5.3, 9], [0, 11, s * 20.5])
  }
  // motor: boyun + yanları düz metal kutu + beyaz arka kapak + lehim uçları
  box(g, yellow, [4, 20.4, 18], [-29.5, 11, 0])
  mesh(g, geo('tt-can', () => {
    const s = new THREE.Shape()
    const a = Math.acos(7.5 / 10)
    s.absarc(0, 0, 10, -Math.PI / 2 + a, Math.PI / 2 - a, false)
    s.absarc(0, 0, 10, Math.PI / 2 + a, Math.PI * 1.5 - a, false)
    s.closePath()
    const e = new THREE.ExtrudeGeometry(s, { depth: 22, bevelEnabled: false, curveSegments: 16 })
    e.rotateY(Math.PI / 2)
    return e
  }), M.silver, [-53.5, 11, 0])
  for (const z of [-7.6, 7.6]) box(g, std(0x3a3d42, 0.5), [9, 6, 0.2], [-43, 11, z])
  cyl(g, M.white, 7.4, 3, [-55, 11, 0], 'x', 24)
  cyl(g, M.brass, 2, 1, [-56.6, 11, 0], 'x', 14)
  for (const [x, y, z] of Object.values(PIN_MM.dcmotor!)) {
    box(g, M.copper, [2.6, 4.2, 0.8], [x + 0.6, y, z])
    cyl(g, M.silver, 0.9, 1, [x, y, z], 'z', 10)
  }
  // motoru kutuya bağlayan şeffaf kelepçe
  box(g, M.acrylic, [1.5, 21, 19.4], [-33, 11, 0])
  if (!bracket) return
  for (const z of [-11.2, 11.2]) box(g, M.acrylic, [24, 24, 3], [-10, 12, z])
  for (const x of [-18, -3]) {
    cyl(g, M.silver, 1.5, 28, [x, 4, 0], 'z', 12)
    for (const z of [-13.8, 13.8]) cyl(g, M.silver, 2.75, 2, [x, 4, z], 'z', 6)
  }
}

// ---------- 65 mm teker ----------
function ring(key: string, outer: number, holes: () => THREE.Path[], depth: number): THREE.BufferGeometry {
  return geo(key, () => {
    const s = new THREE.Shape()
    s.absarc(0, 0, outer, 0, Math.PI * 2, false)
    s.holes.push(...holes())
    const e = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 20 })
    e.translate(0, 0, -depth / 2)
    return e
  })
}
const rectPath = (w: number, h: number): THREE.Path =>
  new THREE.Path().moveTo(-w / 2, -h / 2).lineTo(-w / 2, h / 2).lineTo(w / 2, h / 2).lineTo(w / 2, -h / 2).lineTo(-w / 2, -h / 2)

export function teker(g: THREE.Group) {
  // lastik: yuvarlak omuzlu profil + balık sırtı diş
  mesh(g, geo('tyre', () => new THREE.LatheGeometry(
    [[25, -12.6], [28.5, -13], [30.6, -11.6], [31.4, -8], [31.5, 8], [30.6, 11.6], [28.5, 13], [25, 12.6], [25, -12.6]].map(([x, y]) => new THREE.Vector2(x, y)), 48,
  ).rotateX(Math.PI / 2)), M.rubber)
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) {
    const a = ((i + (s > 0 ? 0.35 : 0)) / 26) * Math.PI * 2
    const t = box(g, M.rubber, [1.4, 2.6, 10], [Math.cos(a) * 31.2, Math.sin(a) * 31.2, s * 5.4])
    t.rotation.set(0, 0, a)
    t.rotateX(s * 0.5)
  }
  // sarı jant: dış çember, altı açıklıklı yüz, göbek
  const yellow = plastic(0xf7c51e)
  mesh(g, ring('rim-outer', 25.4, () => [roundHole(0, 0, 21.5)], 22), yellow)
  mesh(g, ring('rim-face', 21.6, () => {
    const holes = [roundHole(0, 0, 3)]
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, w = 0.34
      const p = new THREE.Path()
      p.absarc(0, 0, 18.5, a - w, a + w, false)
      p.absarc(0, 0, 9.5, a + w * 0.75, a - w * 0.75, true)
      p.closePath()
      holes.push(p)
    }
    return holes
  }, 6), yellow)
  // göbek iki yana uzanır: milin ucu içine girer (sağ ve sol teker aynı parça)
  mesh(g, ring('hub', 6.8, () => [rectPath(3.9, 5.5)], 34), yellow)
  for (const z of [-17, 17]) cyl(g, M.silver, 1.5, 0.6, [0, 0, z], 'z', 12)
}

// ---------- 2'li 18650 yuvası + piller + anahtar ----------
export function pilYuva(g: THREE.Group) { pilGovde(g, false) }
/** Anahtarı yan yüz yerine ön uçta: iki motorun arasına sığan dar yuva (alttan takılan kitler). */
export function pilYuvaUctan(g: THREE.Group) { pilGovde(g, true) }

function pilGovde(g: THREE.Group, endSwitch: boolean) {
  const body = M.black
  box(g, body, [77, 2, 41], [0, 1, 0])
  for (const z of [-19.5, 19.5]) box(g, body, [77, 13, 2], [0, 8.5, z])
  for (const x of [-37.5, 37.5]) box(g, body, [2, 17, 41], [x, 10.5, 0])
  box(g, body, [73, 9, 1.2], [0, 6.5, 0])
  const spring = geo('spring', () => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 80; i++) {
      const t = i / 80, a = t * Math.PI * 2 * 4.5, r = 4.2 - t * 2
      pts.push(new THREE.Vector3(t * 4.4, Math.sin(a) * r, Math.cos(a) * r))
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.45, 6, false)
  })
  for (const [i, z] of [-9.9, 9.9].entries()) {
    const d = i ? -1 : 1 // piller birbirine ters takılır
    const cell = std(0x1f8a4c, 0.3, 0.1)
    cyl(g, cell, 9.2, 62, [d * 0.5, 11.2, z], 'x', 32)
    for (const x of [-29, 29]) cyl(g, std(0xe8edf0, 0.4), 9.25, 1, [x + d * 0.5, 11.2, z], 'x', 32)
    cyl(g, M.silver, 6.4, 0.5, [d * 31.7, 11.2, z], 'x', 24)
    cyl(g, M.silver, 2.8, 1.8, [d * 32.4, 11.2, z], 'x', 20)
    cyl(g, M.silver, 7, 0.5, [-d * 30.6, 11.2, z], 'x', 24)
    silk(g, `cell${d}`, 42, 6, 20.42, 0x1f8a4c, (s) => {
      s.text('18650 3.7V Li-ion', 0, 0, 3.4); s.text(d > 0 ? '−' : '+', -18.5, 0, 4.5); s.text(d > 0 ? '+' : '−', 18.5, 0, 4.5)
    }, [d * 0.5, z])
    // bir uçta yaylı, öbür uçta düz kontak
    const coil = mesh(g, spring, M.steel, [-d * 36.2, 11.2, z])
    if (d < 0) coil.rotation.y = Math.PI
    box(g, M.steel, [0.6, 9, 8], [d * 36.2, 11.2, z])
  }
  // yan (ya da uç) anahtar
  if (endSwitch) {
    box(g, M.black, [4.5, 7, 11], [40.6, 10, 0])
    box(g, M.silver, [0.3, 3.6, 6], [42.95, 10, 0])
    box(g, M.white, [1.4, 3, 2.6], [43.5, 10, -1.4])
  } else {
    box(g, M.black, [11, 7, 4.5], [12, 10, 22.4])
    box(g, M.silver, [6, 3.6, 0.3], [12, 10, 24.75])
    box(g, M.white, [2.6, 3, 1.4], [10.6, 10, 25.3])
  }
  // kırmızı / siyah kablolar ve uçları
  for (const [n, color] of [['+', 0xd32f2f], ['-', 0x141414]] as const) {
    const [x, y, z] = PIN_MM.battery![n]
    lead(g, std(color, 0.45), [[-38, 5, z * 0.5], [-43, 6, z * 0.8], [x + 2.5, y, z]], 1)
    box(g, M.black, [4, 3.4, 3.4], [x + 2, y, z])
    cyl(g, M.gold, 0.7, 1, [x - 0.2, y, z], 'x', 8)
  }
}

// ---------- M3 pirinç ara parça (altıgen) + vida başları ----------
export function araParca(g: THREE.Group) {
  cyl(g, M.brass, 3, 45, [0, 22.5, 0], 'y', 6)
  for (const y of [-1, 46]) {
    const s = y < 0 ? -1 : 1
    cyl(g, M.silver, 2.9, 0.5, [0, y - s * 0.75, 0], 'y', 20)
    cyl(g, M.silver, 2.6, 1.5, [0, y + s * 0.1, 0], 'y', 20)
    for (const [a, b] of [[3, 0.6], [0.6, 3]]) box(g, std(0x3b3f46, 0.6), [a, 0.2, b], [0, y + s * 0.85, 0])
  }
}

// ---------- SG90 mikro servo (22,8 × 12,2 × 22,7) ----------
/** Gövde, flanş, dişli kapağı ve beyaz kol. Gövde tabanı y=0, çıkış mili x=5; kol z ya da x boyunca. */
/** `armAlong` null: kolsuz (kıskaçta mile dişli takılır). */
export function sg90Body(g: THREE.Group, armAlong: 'x' | 'z' | null) {
  const blue = std(0x1f66d6, 0.3)
  box(g, blue, [23, 22.5, 12.4], [0, 11.25, 0])
  for (const y of [5, 18.5]) box(g, std(0x123f8a, 0.4), [23.1, 0.3, 12.5], [0, y, 0])
  box(g, blue, [32.4, 2.4, 12.2], [0, 17.2, 0])
  for (const x of [-14, 14]) {
    cyl(g, std(0x0b1c3d, 0.8), 1.2, 2.5, [x, 17.2, 0], 'y', 12)
    box(g, std(0x0b1c3d, 0.8), [2.4, 2.5, 1.4], [x + Math.sign(x) * 1.4, 17.2, 0])
  }
  // etiket
  box(g, std(0xe9edf2, 0.5), [17, 8, 0.15], [0, 11, 6.25])
  box(g, std(0x1f66d6, 0.4), [13, 1.6, 0.2], [0, 12.4, 6.27])
  box(g, std(0x222a36, 0.5), [9, 1, 0.2], [0, 9.4, 6.27])
  cyl(g, blue, 6, 4.2, [5, 24.4, 0], 'y', 32)
  cyl(g, blue, 2.8, 4.2, [-1.5, 24.4, 0], 'y', 20)
  cyl(g, M.white, 2.4, 3, [5, 28, 0], 'y', 20)
  if (!armAlong) return
  // beyaz tek taraflı kol + delikleri
  const arm = new THREE.Group()
  arm.position.set(5, 29.6, 0)
  if (armAlong === 'x') arm.rotation.y = Math.PI / 2
  cyl(arm, M.white, 3.8, 1.8, [0, 0, 0], 'y', 24)
  box(arm, M.white, [5, 1.5, 17], [0, 0, 8.5])
  cyl(arm, M.white, 2.5, 1.5, [0, 0, 17], 'y', 20)
  for (let i = 0; i < 5; i++) cyl(arm, std(0x8d8a82, 0.8), 0.8, 0.1, [0, 0.8, 6 + i * 2.6], 'y', 10)
  cyl(arm, M.steel, 1.8, 0.8, [0, 1.2, 0], 'y', 14)
  box(arm, M.black, [2.4, 0.2, 0.5], [0, 1.65, 0])
  g.add(arm)
}

const SERVO_WIRES = [0xf08a12, 0xc62828, 0x6b3f23] // sinyal, 5V, GND

/** Elektronik tezgâhındaki servo: gövdeden çıkan üçlü kablo ve ucunda soket. */
export function sg90(g: THREE.Group) {
  sg90Body(g, 'x')
  Object.values(PIN_MM.servo!).forEach(([x, y, z], i) => {
    lead(g, std(SERVO_WIRES[i], 0.45), [[-11.4, 4, (i - 1) * 1.25], [-15, 2, (i - 1) * 1.5], [-18.5, 2.4, z], [x + 2, 2.6, z]], 0.62)
    box(g, std(0x050506, 1), [1.2, 0.15, 1.2], [x, y, z])
    box(g, M.gold, [0.7, 0.2, 0.7], [x, y + 0.03, z])
  })
  box(g, M.black, [6, 4.4, 7.8], [PIN_MM.servo!.VCC[0], 2.2, 0])
}

/** Montaj: servo, üstünde U braket ve HC-SR04. */
export function servoMesafe(g: THREE.Group) {
  sg90Body(g, 'z')
  SERVO_WIRES.forEach((c, i) => lead(g, std(c, 0.45), [[-11.4, 4, (i - 1) * 1.25], [-14.5, 3, (i - 1) * 1.25], [-15, 0.6, (i - 1) * 1.25]], 0.6))
  box(g, M.black, [9.2, 1.5, 48], [0.6, 31.25, 0])
  for (const z of [-23.6, 23.6]) box(g, M.black, [9.2, 20, 1.5], [0.6, 41.5, z])
  const sonar = new THREE.Group()
  sonar.position.set(5.6, 29.9, 0)
  hcsr04(sonar)
  g.add(sonar)
}

// ---------- Tampon: kollu mikro anahtar ----------
export function tampon(g: THREE.Group) {
  box(g, M.black, [6.4, 10.2, 20], [0, 5.1, 0])
  for (const z of [-5, 5]) cyl(g, std(0x55585e, 0.7), 1.2, 6.6, [0, 3.4, z], 'x', 14)
  // bacaklar arka yüzde: COM ve NO (ortadaki NC boşta)
  for (const [x, y, z] of Object.values(PIN_MM.button!)) {
    box(g, M.brass, [3.2, 3.4, 0.6], [-4.6, y, z])
    cyl(g, std(0x050506, 1), 0.7, 0.7, [x + 0.6, y, z], 'z', 10)
  }
  box(g, M.brass, [2.6, 3.4, 0.6], [-4.4, 5, 0])
  // kırmızı buton, metal kol ve makara
  box(g, M.red, [1.6, 3, 2.4], [3.9, 5.1, 3])
  const angle = Math.atan2(8, 19)
  box(g, M.silver, [0.5, 4.2, Math.hypot(8, 19)], [7.6, 5.1, -0.5]).rotation.y = angle
  box(g, M.silver, [1.4, 4.2, 2.4], [3.8, 5.1, -9.4])
  cyl(g, M.white, 2.5, 4.4, [11.4, 5.1, 9], 'y', 24)
  cyl(g, M.steel, 0.8, 5, [11.4, 5.1, 9], 'y', 10)
}
