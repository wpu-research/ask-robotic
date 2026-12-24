// Kıskaçlı robotun mekanik parçaları (mm): SG90 sürüşlü iki dişli kıskaç ve braketi, braketli HC-SR04, renk sensörü,
// 2WD ortak parçalarının bu kite özgü ayarları (56 mm teker, kısa sarhoş teker, alttan pil yuvası, ek delikli şasi).
// Ölçüler tipik SG90 kıskaç setine göredir; kit verisinde ölçü yoktur.
import * as THREE from 'three'
import { DIM_KISKAC as D } from '@/lib/rover/kits/kiskac/three'
import * as K from './parts3d-kart'
import * as Mk from './parts3d-mek'
import { M, assemble, box, cyl, std, type P } from './parts3d-ortak'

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

/** Taşıyıcı plaka (yerel başlangıç: şasi alt yüzü, dişli eksenlerinin ortası). */
function govde(g: THREE.Group) {
  box(g, M.black, [50, 3, 62], [-7, -14.5, 0])
  for (const z of [-D.gearZ, D.gearZ]) {
    cyl(g, M.silver, 2.8, 1.4, [0, -12.3, z], 'y', 16)
  }
}

/** Plakayı şasinin altına asan ayak (L braket). */
function ayak(g: THREE.Group) {
  box(g, M.steel, [8, 13, 2], [-26, -6.5, 0])
  box(g, M.steel, [8, 1.5, 5], [-26, -0.75, 0])
  cyl(g, M.silver, 2.6, 1.6, [-26, -16.8, 0], 'y', 6)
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
  const mat = std(0x2f3237, 0.45), r = D.gearZ
  cyl(g, M.steel, 1.4, 8, [0, -19, 0], 'y', 10)
  cyl(g, mat, r - 1.8, 4, [0, -18, 0], 'y', 28)
  for (let i = 0; i < 18; i++) {
    const a = ((i + (s > 0 ? 0.5 : 0)) / 18) * Math.PI * 2
    box(g, mat, [2.4, 4, 1.8], [Math.cos(a) * (r - 1.1), -18, Math.sin(a) * (r - 1.1)]).rotation.y = -a
  }
  cyl(g, M.silver, 2.4, 0.8, [0, -20.3, 0], 'y', 16)
}

/** Dişliden çeneye giden düz kol: dişlinin dış kenarından ileri (iki kolun arası renk sensörüne kalır). */
function kol(g: THREE.Group, s: -1 | 1) {
  const mat = std(0x2f3237, 0.45), z = s * D.gearZ
  box(g, mat, [68, 4, 6], [36, -18, z])
  cyl(g, M.silver, 2, 4.4, [2, -18, z], 'y', 14)
}

/** Parmağın kavrayan yüzü: koldan aşağı inen çene + kauçuk şerit. */
function ped(g: THREE.Group, s: -1 | 1) {
  const z = s * D.gearZ, inner = -s * 2.2
  const mat = std(0x2f3237, 0.45), rubber = M.rubber
  box(g, mat, [40, 14, 3], [50, -27, z])
  box(g, rubber, [38, 11, 1.6], [50, -27.5, z + inner])
  for (const x of [34, 42, 50, 58, 66]) box(g, rubber, [2, 11, 0.5], [x, -27.5, z + inner - s * 1])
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
