// Kıskaçlı robotun mekanik parçaları (mm): SG90 sürüşlü iki dişli kıskaç ve braketi, braketli HC-SR04, renk sensörü,
// 2WD ortak parçalarının bu kite özgü ayarları (56 mm teker, kısa sarhoş teker, alttan pil yuvası, ek delikli şasi).
// Ölçüler tipik SG90 kıskaç setine göredir; kit verisinde ölçü yoktur.
import * as THREE from 'three'
import { DIM_KISKAC as D } from '@/lib/rover/kits/kiskac/three'
import * as K from './parts3d-kart'
import * as Mk from './parts3d-mek'
import { M, assemble, box, cyl, geo, mesh, plastic, roundHole, roundedOutline, std, type P } from './parts3d-ortak'

export type KiskacKind = 'sasi-kiskac' | 'teker-56' | 'sarhos-teker-kisa' | 'pil-yuva-alt' | 'mesafe-braket' | 'kiskac-mek' | 'ir-renk'
export const PARTS_KISKAC: readonly KiskacKind[] = ['sasi-kiskac', 'teker-56', 'sarhos-teker-kisa', 'pil-yuva-alt', 'mesafe-braket', 'kiskac-mek', 'ir-renk']

export const KISKAC_BUILDERS: Record<KiskacKind, (g: THREE.Group) => void> = {
  'sasi-kiskac': (g) => Mk.sasi2wd(g, { casterX: D.casterX, extra: D.holes }),
  // ortak teker modeli, çapı 56 mm'ye indirilmiş (genişlik aynı)
  'teker-56': (g) => {
    const wheel = new THREE.Group()
    Mk.teker(wheel)
    wheel.scale.set(D.wheelR / 32.5, D.wheelR / 32.5, 1)
    g.add(wheel)
  },
  'sarhos-teker-kisa': (g) => Mk.sarhosTeker(g, D.casterDrop),
  // yerel başlangıç plakanın alt yüzü: yuva ters asılır
  'pil-yuva-alt': (g) => {
    const flip = new THREE.Group()
    Mk.pilYuvaUctan(flip)
    flip.rotation.x = Math.PI
    g.add(flip)
  },
  'mesafe-braket': (g) => {
    box(g, M.black, [14, 1.5, 40], [-5, 0.75, 0])
    for (const z of [-17, 17]) {
      box(g, M.black, [1.5, 9, 5], [-1.6, 5.5, z])
      cyl(g, M.silver, 2.6, 1.2, [-9, 2.1, z], 'y', 16)
    }
    K.hcsr04(g)
  },
  // bütün içerik alt düğümlerde (addFingers): servo, taşıyıcı plaka, braket ayakları, parmaklar
  'kiskac-mek': () => {},
  // TCRT'li modül dik durur: bileşenler +x'e (tutulan küpe), uzun kenarı z boyunca; üstte plakaya giden dil
  'ir-renk': (g) => {
    const board = new THREE.Group()
    K.irModule(board, 2.5)
    board.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)))
    board.position.x = -2
    g.add(board)
    box(g, M.black, [2, 5, 8], [-1, 8.5, 0])
  },
}

const KENAR = new THREE.LineBasicMaterial({ color: 0x9fb8c2 })
const PLASTIK = plastic(0xf0701c), DISLI = plastic(0xffa62b), KANAL = std(0x3a3d44, 0.9)

/** Kapalı XY yolu + delikler, z'de `depth` kalınlığında ve hafif pahlı (z ortalı). */
function levha(key: string, pts: Array<[number, number]>, holes: Array<[number, number, number]>, depth: number): THREE.BufferGeometry {
  return geo(key, () => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
    for (const [x, y, r] of holes) s.holes.push(roundHole(x, y, r))
    const e = new THREE.ExtrudeGeometry(s, { depth: depth - 0.8, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 1, curveSegments: 12 })
    e.translate(0, 0, -(depth - 0.8) / 2)
    return e
  })
}

/** Noktalardan geçen yumuşak eğri (kolun dış ve iç kenarı). */
const egri = (pts: Array<[number, number]>): Array<[number, number]> =>
  new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(18).map((p) => [p.x, p.y])

/** Taşıyıcı plaka (yerel başlangıç: şasi alt yüzü, dişli eksenlerinin ortası). Şeffaf: altındaki dişliler üstten görünür. */
function govde(g: THREE.Group) {
  const shape = geo('kiskac-plaka', () => {
    const s = roundedOutline(25, 31, 6)
    const e = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 8 })
    return e.rotateX(-Math.PI / 2).translate(-7, -16, 0)
  })
  mesh(g, shape, M.acrylic)
  g.add(new THREE.LineSegments(geo('kiskac-plaka-kenar', () => new THREE.EdgesGeometry(shape, 30)), KENAR))
  // serbest dişlinin mili ve vidası (öbür dişliyi servo çevirir)
  cyl(g, M.silver, 2.8, 1.4, [0, -12.3, D.gearZ], 'y', 16)
}

/** Plakayı şasinin altına asan ayak (L braket). */
function ayak(g: THREE.Group) {
  box(g, M.steel, [10, 13, 2], [-25, -6.5, 0])
  box(g, M.steel, [10, 1.5, 6], [-25, -0.75, 0])
  cyl(g, M.silver, 2.6, 1.6, [-25, -16.8, 0], 'y', 6)
}

/** SG90 mili aşağı bakar: flanşı plakanın üstüne oturur, mili sol dişliyi çevirir. */
function servo(g: THREE.Group) {
  const flip = new THREE.Group()
  Mk.sg90Body(flip, null)
  flip.rotation.x = Math.PI
  flip.position.set(-5, 5.4, -D.gearZ)
  g.add(flip)
}

/** Parmağın dişlisi ve mili (yerel başlangıç dişli ekseni). `s`: -1 sol, +1 sağ (dişler yarım adım kayık: kavrar). */
function disli(g: THREE.Group, s: -1 | 1) {
  const r = D.gearZ, n = 18, step = (Math.PI * 2) / n, off = s > 0 ? 0.5 : 0
  const profil: Array<[number, number]> = []
  for (let i = 0; i < n; i++) for (const [t, rad] of [[-0.3, r - 1.9], [-0.14, r - 0.3], [0.14, r - 0.3], [0.3, r - 1.9]]) {
    const a = (i + off + t) * step
    profil.push([Math.cos(a) * rad, Math.sin(a) * rad])
  }
  const hafif = [1, 2, 3, 4, 5].map((i): [number, number, number] => [Math.cos(i * 1.257) * 7, Math.sin(i * 1.257) * 7, 1.7])
  mesh(g, levha(`kiskac-disli${s}`, profil, hafif, 4), DISLI, [0, -18, 0]).rotation.x = -Math.PI / 2
  cyl(g, M.steel, 1.4, 8, [0, -19, 0], 'y', 10)
  cyl(g, M.silver, 2.4, 0.8, [0, -20.3, 0], 'y', 16)
}

/** Dişlinin dış yanından çıkıp dışa kavislenen, sonra çeneye düz inen kol (iki kolun arası sensöre ve küpe kalır). */
function kol(g: THREE.Group, s: -1 | 1) {
  // z dişli eksenine göre; şekil düzleminde y = s·z
  const dis = egri([[3, 11.5], [14, 17.5], [30, 19.5], [50, 18.5], [68, 15.6]])
  const ic = egri([[68, 11.8], [46, 11.8], [30, 11.6], [20, 9], [11, 4]])
  const yol = [...dis, ...ic].map(([x, z]): [number, number] => [x, -s * z])
  const delik = [[20, 13.8, 1.8], [28, 15.4, 2], [37, 15.6, 2], [46, 15.4, 1.8]].map(([x, z, r]): [number, number, number] => [x, -s * z, r])
  mesh(g, levha(`kiskac-kol${s}`, yol, delik, 4), PLASTIK, [0, -18, 0]).rotation.x = -Math.PI / 2
}

/** Parmağın kavrayan yüzü: koldan aşağı inen köşeleri kırık çene + yivli kauçuk şerit. */
function ped(g: THREE.Group, s: -1 | 1) {
  const z = s * D.gearZ, inner = -s * 2.2
  mesh(g, levha('kiskac-cene', [[30, -20], [70, -20], [70, -29], [65, -34], [38, -34], [30, -27]], [], 3), PLASTIK, [0, 0, z])
  box(g, M.rubber, [36, 11, 1.6], [50.5, -26.5, z + inner])
  for (let x = 35; x <= 66; x += 4.4) box(g, KANAL, [2.4, 11, 0.5], [x, -26.5, z + inner - s])
}

const node = (name: string, build: (g: THREE.Group) => void, at?: P) => {
  const n = assemble(`kiskac:${name}`, build)
  n.name = name
  if (at) n.position.set(...at)
  return n
}

/**
 * Kıskacın alt düğümleri. 'parmak-sol' / 'parmak-sag' düğümlerinin başlangıcı dişli eksenindedir: kapatmak için
 * sol `rotation.y = -açı`, sağ `rotation.y = +açı` (ikisi dişliyle birlikte döner). Modelde açık konumdadır.
 */
export function addFingers(g: THREE.Group) {
  g.add(node('govde', govde), node('ayak-sol', ayak, [0, 0, -27]), node('ayak-sag', ayak, [0, 0, 27]), node('servo', servo))
  for (const [name, s] of [['parmak-sol', -1], ['parmak-sag', 1]] as const) {
    const finger = new THREE.Group()
    finger.name = name
    finger.position.z = s * D.gearZ
    // dişli, kol ve çene ayrı alt düğümlerde: sınır kutuları gerçek parçaya yakın kalır
    finger.add(node(`disli-${s}`, (n) => disli(n, s)), node(`kol-${s}`, (n) => kol(n, s)), node(`ped-${s}`, (n) => ped(n, s)))
    g.add(finger)
  }
}
