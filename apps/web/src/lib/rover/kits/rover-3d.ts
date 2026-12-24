// 4WD rover'ın 3B verisi (three.js'siz): montaj tezgâhı (yuvalar, ölçüler, taşıyıcı/patlatma kuralları), 2B şema kutuları
// ve kablolama tezgâhı yerleşimi. Birim mm; +x rover'ın önü, +y yukarı, +z sağ; başlangıç alt katın üst yüzünün merkezi.
import type { PartType } from '@/lib/lab/contract'
import type { SlotId } from '../assembly'
import type { AssemblyStepId } from '../contract'
import type { BenchSeat, KitBench3D, KitWiring3D, Place, Vec3 } from '../kit3d'

export const PART_KINDS = [
  'deck-alt', 'deck-ust', 'tt-motor', 'teker', 'pil-yuva', 'ara-parca', 'uno', 'l298n', 'servo-mesafe',
  'ir-cizgi', 'tcs34725', 'tampon', 'ldr', 'mpu6050', 'buzzer',
] as const
export type PartKind = (typeof PART_KINDS)[number]

/** Ölçüler (mm). Parça modelleri (components/rover/parts3d.ts) aynı sayıları kullanır. */
export const DIM = {
  deck: { len: 250, wid: 150, thick: 3 },
  /** Üst katın üst yüzü, rover çerçevesinde. */
  upperTop: 48,
  standoff: 45,
  axleY: 11,
  wheelR: 32.5,
  /** Tekerler takılınca gövde bu kadar yükselir (alt katın alt yüzü mattan ne kadar yukarıda). */
  lift: 18.5,
  mat: { w: 820, d: 520 },
} as const

export type Seat = BenchSeat<PartKind, AssemblyStepId>

const U = DIM.upperTop
const UNDER = -DIM.deck.thick
const PI = Math.PI

// Mat düzeni: sol tarafta parçalar serili, sağ tarafta (ASSEMBLY) rover kurulur.
export const ASSEMBLY_AT: [number, number] = [235, 40]

const S = (kind: PartKind, step: AssemblyStepId, pos: Vec3, rotY: number, mat: [number, number], matRotY = 0, matY = 0, matRotX?: number): Seat =>
  ({ kind, step, pos, rotY, mat, matRotY, matY, matRotX })

export const SEATS: Record<SlotId, Seat> = {
  'alt-plaka': S('deck-alt', 'alt-kat', [0, 0, 0], 0, [-255, -165], 0, DIM.deck.thick),
  'ust-plaka': S('deck-ust', 'ust-kat', [0, U, 0], 0, [10, -165], 0, DIM.deck.thick),

  'motor-sol-on': S('tt-motor', 'motorlar', [70, 0, -59], 0, [-345, -30]),
  'motor-sag-on': S('tt-motor', 'motorlar', [70, 0, 59], 0, [-255, -30]),
  'motor-sol-arka': S('tt-motor', 'motorlar', [-70, 0, -59], PI, [-345, 30], PI),
  'motor-sag-arka': S('tt-motor', 'motorlar', [-70, 0, 59], PI, [-255, 30], PI),

  'teker-sol-on': S('teker', 'tekerler', [70, DIM.axleY, -92], 0, [-150, -35], 0, 13, PI / 2),
  'teker-sag-on': S('teker', 'tekerler', [70, DIM.axleY, 92], 0, [-75, -35], 0, 13, PI / 2),
  'teker-sol-arka': S('teker', 'tekerler', [-70, DIM.axleY, -92], 0, [-150, 40], 0, 13, PI / 2),
  'teker-sag-arka': S('teker', 'tekerler', [-70, DIM.axleY, 92], 0, [-75, 40], 0, 13, PI / 2),

  'pil-yuvasi': S('pil-yuva', 'pil', [-45, 0, 0], 0, [-10, 130]),

  'ara-sol-on': S('ara-parca', 'ara-parca', [116, 0, -64], 0, [-360, 105]),
  'ara-sag-on': S('ara-parca', 'ara-parca', [116, 0, 64], 0, [-340, 105]),
  'ara-sol-arka': S('ara-parca', 'ara-parca', [-116, 0, -64], 0, [-320, 105]),
  'ara-sag-arka': S('ara-parca', 'ara-parca', [-116, 0, 64], 0, [-300, 105]),

  'arduino-yuva': S('uno', 'arduino', [-78, U, 0], 0, [-205, 130]),
  'surucu-yuva': S('l298n', 'surucu', [45, U, 0], 0, [-275, 150]),
  'imu-orta': S('mpu6050', 'imu', [0, U, 0], 0, [-345, 160]),
  'servo-on': S('servo-mesafe', 'servo-mesafe', [103, U, 0], 0, [-110, 130]),
  'ldr-sol': S('ldr', 'ldr', [114, U, -60], 0, [-345, 205]),
  'ldr-sag': S('ldr', 'ldr', [114, U, 60], 0, [-315, 205]),
  'buzzer-arka': S('buzzer', 'buzzer', [-112, U, 60], 0, [-280, 205]),

  // Alt yüze takılanlar: yerel başlangıç parçanın üst yüzüdür, gövde aşağı sarkar. Matta ters çevrili durur (bileşenler
  // yukarıda, tanınsın diye); yuvaya takılırken alta döner.
  'cizgi-sol': S('ir-cizgi', 'cizgi', [100, UNDER, -30], 0, [-240, 205], 0, 0, PI),
  'cizgi-sag': S('ir-cizgi', 'cizgi', [100, UNDER, 30], 0, [-195, 205], 0, 0, PI),
  'renk-orta': S('tcs34725', 'renk', [0, UNDER, 0], 0, [-150, 205], 0, 0, PI),
  'tampon-on': S('tampon', 'tampon', [118, 0, 0], 0, [-105, 205]),
}

/** Patlatılmış görünümde üst katın yükselme payı (mm). */
const EXPLODE_UP = 70

export const ROVER_BENCH: KitBench3D = {
  partKinds: PART_KINDS,
  seats: SEATS,
  mat: DIM.mat,
  assemblyAt: ASSEMBLY_AT,
  carryHeight: DIM.upperTop + 60,
  support(slot): AssemblyStepId | null {
    if (slot === 'alt-plaka') return null
    if (slot === 'ust-plaka') return 'ara-parca'
    return SEATS[slot as SlotId].pos[1] >= DIM.upperTop ? 'ust-kat' : 'alt-kat'
  },
  // gövde tekerler takılana kadar matın üstünde durur, sonra tekerlerin üstüne kalkar
  bodyLift: (done) => (done.includes('tekerler') ? DIM.lift : 0) + DIM.deck.thick,
  explode(seat): Vec3 {
    if (seat.pos[1] >= DIM.upperTop) return [0, EXPLODE_UP + (seat.kind === 'deck-ust' ? 0 : 28), 0]
    if (seat.kind === 'teker') return [0, 0, Math.sign(seat.pos[2]) * 42]
    if (seat.pos[1] < 0) return [0, -14, 0]
    if (seat.kind === 'ara-parca') return [0, 22, 0]
    return [0, seat.kind !== 'deck-alt' ? 12 : 0, 0]
  },
  diagram: {
    labels: [
      { x: 14, y: 22, tr: 'ÜST KAT', en: 'UPPER DECK' },
      { x: 14, y: 258, tr: 'ALT KAT', en: 'LOWER DECK' },
      { x: 386, y: 258, anchor: 'end', tr: 'ÖN →', en: 'FRONT →' },
    ],
    guides: ['M82 222V332', 'M318 222V332'],
  },
  ready: { tr: 'Rover hazır.', en: 'Your rover is built.' },
}

// ---------------- 2B şema (400×530 tuval) ----------------
/** Yuva kutuları: [merkez x, merkez y, en, boy]. */
export const ROVER_BOXES: Record<SlotId, [number, number, number, number]> = {
  'alt-plaka': [200, 390, 260, 180],
  'motor-sol-on': [295, 318, 64, 26], 'motor-sag-on': [295, 462, 64, 26], 'motor-sol-arka': [105, 318, 64, 26], 'motor-sag-arka': [105, 462, 64, 26],
  'teker-sol-on': [295, 283, 66, 26], 'teker-sag-on': [295, 497, 66, 26], 'teker-sol-arka': [105, 283, 66, 26], 'teker-sag-arka': [105, 497, 66, 26],
  'pil-yuvasi': [148, 390, 90, 60],
  'ara-sol-on': [318, 345, 22, 22], 'ara-sag-on': [318, 435, 22, 22], 'ara-sol-arka': [82, 345, 22, 22], 'ara-sag-arka': [82, 435, 22, 22],
  'cizgi-sol': [280, 370, 30, 28], 'cizgi-sag': [280, 410, 30, 28],
  'renk-orta': [220, 390, 32, 32],
  'tampon-on': [342, 390, 20, 110],
  'ust-plaka': [200, 130, 260, 180],
  'arduino-yuva': [125, 125, 80, 66], 'imu-orta': [193, 125, 30, 30], 'surucu-yuva': [244, 125, 50, 52], 'servo-on': [302, 130, 40, 76],
  'ldr-sol': [308, 60, 28, 24], 'ldr-sag': [308, 200, 28, 24], 'buzzer-arka': [88, 195, 26, 26],
}
/** Tepsideki parçalar kurulum sırasında değil: sırayı öğrenci bulsun. */
export const ROVER_TRAY: AssemblyStepId[] = ['ldr', 'tekerler', 'arduino', 'alt-kat', 'tampon', 'pil', 'ust-kat', 'cizgi', 'buzzer', 'motorlar', 'servo-mesafe', 'ara-parca', 'imu', 'surucu', 'renk']

// ---------------- kablolama tezgâhı: "açılmış rover" ----------------
const P = (type: PartType, x: number, z: number, tr: string, en: string, rotY = 0): Place => ({ type, x, z, rotY, tr, en })

/** wiring.ts LAYOUT'taki parça kimlikleri. */
export const PLACES: Record<string, Place> = {
  uno: P('uno', -95, 0, 'Arduino Uno', 'Arduino Uno'),
  surucu: P('l298n', 155, 0, 'L298N sürücü', 'L298N driver'),
  pil: P('battery', -325, 0, 'Pil', 'Battery', PI),
  motorSolOn: P('dcmotor', 228, -215, 'Sol ön motor', 'Front left motor'),
  motorSagOn: P('dcmotor', 228, 215, 'Sağ ön motor', 'Front right motor'),
  motorSolArka: P('dcmotor', -285, -215, 'Sol arka motor', 'Rear left motor', PI),
  motorSagArka: P('dcmotor', -285, 215, 'Sağ arka motor', 'Rear right motor', PI),
  mesafe: P('hcsr04', 335, -108, 'Mesafe sensörü', 'Distance sensor', PI / 2),
  servo: P('servo', 350, 60, 'Servo', 'Servo'),
  tampon: P('button', 345, 132, 'Tampon', 'Bumper'),
  cizgiSol: P('irobstacle', 345, -236, 'Sol çizgi', 'Left line'),
  cizgiSag: P('irobstacle', 345, 215, 'Sağ çizgi', 'Right line'),
  buzzer: P('buzzer', -128, -215, 'Buzzer', 'Buzzer'),
  led: P('led', -72, -215, 'LED', 'LED'),
  dirLed: P('resistor', -18, -215, 'LED direnci', 'LED resistor'),
  ldrSol: P('ldr', 36, -215, 'Sol LDR', 'Left LDR'),
  dirSol: P('resistor', 88, -215, 'Sol direnç', 'Left resistor', PI / 2),
  imu: P('mpu6050', -100, 220, 'MPU6050', 'MPU6050'),
  ldrSag: P('ldr', 36, 215, 'Sağ LDR', 'Right LDR'),
  dirSag: P('resistor', 88, 215, 'Sağ direnç', 'Right resistor', PI / 2),
}

/** Kablolama tezgâhının boyu (mm). */
export const BOARD = { w: 860, d: 560 }

export const ROVER_WIRING: KitWiring3D = {
  places: PLACES,
  board: BOARD,
  // LED seri direnci 330 Ω, LDR gerilim bölücüleri 10 kΩ (renk bantları buna göre)
  resistorOhms: { dirLed: 330 },
  defaultOhms: 10_000,
}
