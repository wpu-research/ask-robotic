// 4WD Arduino rover kitinin yordamsal 3B modelleri (dış model/doku yok), gerçek ölçülerle. Birim mm.
// Eksenler: +x ön, +y yukarı, +z sağ. Her parçanın yerel başlangıcı bench3d.ts'teki yuva noktasına oturur.
// Mekanik tezgâh `buildPart`, elektronik tezgâhı `buildElectronic` kullanır: ikisi de aynı model kaynağıdır
// (parts3d-ortak: araçlar, parts3d-kart: elektronik kartlar, parts3d-mek: mekanik parçalar).
import * as THREE from 'three'
import type { PartType } from '@/lib/lab/contract'
import type { PartKind } from '@/lib/rover/bench3d'
import { DIM_2WD } from '@/lib/rover/kits/ortak-2wd'
import * as K from './parts3d-kart'
import { KISKAC_BUILDERS, addFingers, type KiskacKind } from './parts3d-kiskac'
import { KOPEK_BUILDERS, type KopekKind } from './parts3d-kopek'
import * as Mk from './parts3d-mek'
import { M, assemble, cyl } from './parts3d-ortak'

export { applyEnvironment } from './parts3d-ortak'

const X = new THREE.Vector3(1, 0, 0)

/** Kartı şasiye tutan beyaz ara parça (y 0'dan `to`'ya, aşağı). */
const spacer = (g: THREE.Group, to: number) => cyl(g, M.white, 3, -to, [0, to / 2, 0], 'y', 20)

/** Alt yüze takılan kartı ters çevirir: bileşenler aşağı bakar; kartın `pcbMid` yüksekliği `pcbY`'ye gelir. */
function hang(g: THREE.Group, board: (b: THREE.Group) => void, pcbMid: number, pcbY: number) {
  const flip = new THREE.Group()
  board(flip)
  flip.quaternion.setFromAxisAngle(X, Math.PI)
  flip.position.y = pcbY + pcbMid
  g.add(flip)
}

/** 2WD kitlerin (çizgi izleyen, kıskaçlı) ortak parçaları; rover'ınkiler `PartKind`. */
export const PARTS_2WD = ['sasi-2wd', 'tt-motor-alt', 'sarhos-teker', 'ir-direkli', 'led-kart'] as const
export type MechKind = PartKind | (typeof PARTS_2WD)[number] | KiskacKind | KopekKind | 'pca9685'

/** IR kartının üst yüzey yüksekliği: en alt nokta zeminden `irClear` yukarıda kalır (kartın altı pcb'den 8,3 mm sarkar). */
const IR_PCB = -(DIM_2WD.casterDrop - DIM_2WD.irClear) + 8.3

const BUILDERS: Record<MechKind, (g: THREE.Group) => void> = {
  ...KISKAC_BUILDERS,
  ...KOPEK_BUILDERS,
  pca9685: K.pca9685,
  'sasi-2wd': Mk.sasi2wd,
  'tt-motor-alt': Mk.ttMotorAlt,
  'sarhos-teker': Mk.sarhosTeker,
  'ir-direkli': (g) => {
    cyl(g, M.brass, 3, -IR_PCB - 0.8, [0, (IR_PCB + 0.8) / 2, 0], 'y', 6)
    hang(g, (b) => K.irModule(b, 3), 2.8, IR_PCB)
  },
  'led-kart': K.ledKart,
  'deck-alt': Mk.deckAlt,
  'deck-ust': Mk.deckUst,
  'tt-motor': (g) => Mk.ttMotor(g, true),
  teker: Mk.teker,
  'pil-yuva': Mk.pilYuva,
  'ara-parca': Mk.araParca,
  uno: K.uno,
  l298n: K.l298n,
  'servo-mesafe': Mk.servoMesafe,
  'ir-cizgi': (g) => { spacer(g, -5); hang(g, (b) => K.irModule(b, 3), 2.8, -5.8) },
  tcs34725: (g) => { spacer(g, -4); hang(g, K.tcsBoard, 0.8, -4.8) },
  tampon: Mk.tampon,
  ldr: K.ldrModul,
  mpu6050: K.mpu6050,
  buzzer: (g) => K.buzzer(g, 'down'),
}

/** Parçanın modelini kurar. Birim mm. Her çağrı yeni bir Group döner (geometri/malzeme paylaşılır). */
export function buildPart(kind: MechKind): THREE.Group {
  // servo kafası (kol, braket, HC-SR04) gövdeden ayrı ağlarda kalır: arenada döner
  const g = assemble(kind, BUILDERS[kind], kind === 'servo-mesafe' ? 26 : undefined)
  // kıskaç: parmaklar ve alt parçalar ayrı düğümlerde kalır
  if (kind === 'kiskac-mek') addFingers(g)
  g.name = kind
  return g
}

/** Elektronik tezgâhındaki parçalar (devre türüne göre), büyütülmemiş mm; pin yerleri wiring3d PIN_MM ile aynı. */
const ELECTRONIC: Partial<Record<PartType, (g: THREE.Group, ohms: number) => void>> = {
  uno: K.uno,
  l298n: K.l298n,
  battery: Mk.pilYuva,
  dcmotor: (g) => Mk.ttMotor(g, false),
  servo: Mk.sg90,
  hcsr04: K.hcsr04Flat,
  irobstacle: (g) => K.irModule(g),
  button: Mk.tampon,
  ldr: K.ldrCip,
  resistor: K.resistor,
  mpu6050: K.mpu6050,
  buzzer: (g) => K.buzzer(g, 'out'),
  led: K.led,
  pca9685: K.pca9685,
  buck: K.buckModul,
}

export function buildElectronic(type: PartType, ohms = 330): THREE.Group | null {
  const build = ELECTRONIC[type]
  if (!build) return null
  const g = assemble(`e:${type}${type === 'resistor' ? ohms : ''}`, (raw) => build(raw, ohms))
  g.name = type
  return g
}

/** Parçanın yaklaşık kutusu (mm), yerel çerçevede: seçim/vurgulama için. */
export const PART_BOX: Record<MechKind, { min: [number, number, number]; max: [number, number, number] }> = {
  'sasi-2wd': { min: [-100, -3, -70], max: [100, 0, 70] },
  'tt-motor-alt': { min: [-58, 0, -28], max: [12, 25, 28] },
  'sarhos-teker': { min: [-19, -43.5, -13], max: [16, 4.5, 13] },
  'ir-direkli': { min: [-16, -35.5, -7], max: [16, 0, 7] },
  'led-kart': { min: [-7, 0, -5], max: [8, 17.2, 5] },
  'deck-alt': { min: [-125, -3, -75], max: [125, 0, 75] },
  'deck-ust': { min: [-125, -3, -75], max: [125, 0, 75] },
  'tt-motor': { min: [-58, 0, -28], max: [12, 24, 28] },
  teker: { min: [-32.5, -32.5, -17.5], max: [32.5, 32.5, 17.5] },
  'pil-yuva': { min: [-49, 0, -20.5], max: [38.5, 21, 26] },
  'ara-parca': { min: [-3, -2, -3], max: [3, 47, 3] },
  uno: { min: [-39, 0, -26.7], max: [34.3, 16.8, 26.7] },
  l298n: { min: [-22, 0, -22], max: [22, 29.6, 22] },
  'servo-mesafe': { min: [-17, 0, -25], max: [20, 52, 25] },
  'ir-cizgi': { min: [-16, -14.2, -7], max: [16, 0, 7] },
  tcs34725: { min: [-10, -7.1, -10], max: [10, 0, 10] },
  tampon: { min: [-6.5, 0, -10.5], max: [14, 10.5, 11.5] },
  ldr: { min: [-7, 0, -5], max: [8, 11, 5] },
  mpu6050: { min: [-11, 0, -8], max: [11, 12.2, 8] },
  'sasi-kiskac': { min: [-100, -3, -70], max: [100, 0, 70] },
  'teker-56': { min: [-28, -28, -17.5], max: [28, 28, 17.5] },
  'sarhos-teker-kisa': { min: [-19, -39, -13], max: [16, 4.5, 13] },
  'pil-yuva-alt': { min: [-49, -21, -20.5], max: [44.5, 0, 20.5] },
  'mesafe-braket': { min: [-12, 0, -22.5], max: [14, 22, 22.5] },
  'kiskac-mek': { min: [-32, -34.4, -33], max: [70.5, 5.4, 33] },
  'ir-renk': { min: [-2, -7, -16], max: [9.2, 11, 16] },
  'kopek-govde': { min: [-80, -21.4, -40], max: [80, 1.4, 40] },
  'kalca-servo': { min: [-21.2, -6.4, 0], max: [11.2, 6.4, 29.6] },
  'kalca-servo-ters': { min: [-11.2, -6.4, 0], max: [21.2, 6.4, 29.6] },
  'bacak-sol': { min: [-39, -99.5, -12], max: [9.5, 9.5, 23.2] },
  'bacak-sag': { min: [-39, -99.5, -23.2], max: [9.5, 9.5, 12] },
  'buck-alt': { min: [-10.6, -13.6, -21.6], max: [10.6, 0, 21.6] },
  'kopek-bas': { min: [-8, 0, -28], max: [29, 60, 28] },
  pca9685: { min: [-31.4, 0, -12.8], max: [31.4, 13.6, 12.8] },
  buzzer: { min: [-6, -3, -6], max: [6, 9.7, 6] },
}
