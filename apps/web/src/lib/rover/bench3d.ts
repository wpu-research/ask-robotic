// 3B montaj tezgâhının saf verisi (three.js'siz, test edilebilir): her yuvanın parça türü, rover üzerindeki oturma
// noktası ve mattaki başlangıç yeri. Birim: milimetre. Eksenler: +x rover'ın önü, +y yukarı, +z rover'ın sağı.
// Rover çerçevesinin başlangıcı: alt katın üst yüzünün merkezi.
import { STEPS, type SlotId } from './assembly'
import { ASSEMBLY_STEPS, type AssemblyStepId } from './contract'

export const PART_KINDS = [
  'deck-alt', 'deck-ust', 'tt-motor', 'teker', 'pil-yuva', 'ara-parca', 'uno', 'l298n', 'servo-mesafe',
  'ir-cizgi', 'tcs34725', 'tampon', 'ldr', 'mpu6050', 'buzzer',
] as const
export type PartKind = (typeof PART_KINDS)[number]

export type Vec3 = [number, number, number]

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

export interface Seat {
  kind: PartKind
  step: AssemblyStepId
  /** Rover çerçevesinde oturma noktası (parçanın yerel başlangıcı buraya gelir). */
  pos: Vec3
  /** Oturduğunda y ekseni etrafında dönüş (radyan). */
  rotY: number
  /** Mat üzerindeki başlangıç yeri [x, z] (mat merkezine göre) ve dönüşü. */
  mat: [number, number]
  matRotY: number
  /** Matta yatık durması gereken parçalar (teker): x ekseni etrafında dönüş. */
  matRotX?: number
  /** Matta parçanın yerel başlangıcının mattan yüksekliği. */
  matY: number
}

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

  'motor-sol-on': S('tt-motor', 'motorlar', [70, 0, -52], 0, [-345, -30]),
  'motor-sag-on': S('tt-motor', 'motorlar', [70, 0, 52], 0, [-255, -30]),
  'motor-sol-arka': S('tt-motor', 'motorlar', [-70, 0, -52], PI, [-345, 30], PI),
  'motor-sag-arka': S('tt-motor', 'motorlar', [-70, 0, 52], PI, [-255, 30], PI),

  'teker-sol-on': S('teker', 'tekerler', [70, DIM.axleY, -93], 0, [-150, -35], 0, 13, PI / 2),
  'teker-sag-on': S('teker', 'tekerler', [70, DIM.axleY, 93], 0, [-75, -35], 0, 13, PI / 2),
  'teker-sol-arka': S('teker', 'tekerler', [-70, DIM.axleY, -93], 0, [-150, 40], 0, 13, PI / 2),
  'teker-sag-arka': S('teker', 'tekerler', [-70, DIM.axleY, 93], 0, [-75, 40], 0, 13, PI / 2),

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

export const SLOT_IDS = Object.keys(SEATS) as SlotId[]

/** Yuvanın takılabilmesi için önce yerinde olması gereken adım (taşıyıcı parça). */
export function supportOf(slot: SlotId): AssemblyStepId | null {
  if (slot === 'alt-plaka') return null
  if (slot === 'ust-plaka') return 'ara-parca'
  return SEATS[slot].pos[1] >= DIM.upperTop ? 'ust-kat' : 'alt-kat'
}

/** Adımın yuvaları (her yuvaya bir parça). */
export const slotsOf = (step: AssemblyStepId): SlotId[] => STEPS[step].slots as SlotId[]

/** Gövdenin mattan yüksekliği: tekerler takılana kadar alt kat matın üstünde durur, sonra tekerlerin üstüne kalkar. */
export const bodyLift = (done: readonly string[]): number => (done.includes('tekerler') ? DIM.lift : 0) + DIM.deck.thick

/** Rover çerçevesindeki noktanın mat (dünya) koordinatı. */
export const toWorld = (p: Vec3, done: readonly string[]): Vec3 => [p[0] + ASSEMBLY_AT[0], p[1] + bodyLift(done), p[2] + ASSEMBLY_AT[1]]

/**
 * Bırakma noktasına en yakın boş yuva. `points`: yuvaların ekran koordinatı (piksel); `px`,`py`: işaretçi.
 * Eşik dışında yuva yoksa null (parça mata geri döner, hata sayılmaz).
 */
export function nearestSlot(points: Array<{ slot: SlotId; x: number; y: number }>, px: number, py: number, maxPx = 64): SlotId | null {
  let best: SlotId | null = null, bestD = maxPx * maxPx
  for (const p of points) {
    const d = (p.x - px) ** 2 + (p.y - py) ** 2
    if (d < bestD) { bestD = d; best = p.slot }
  }
  return best
}

/** Bırakılabilir (boş ve taşıyıcısı takılı) yuvalar. `filled`: bu adımda şimdiden dolu yuvalar. */
export function openSlots(done: readonly string[], filled: readonly string[]): SlotId[] {
  return SLOT_IDS.filter((s) => {
    if (filled.includes(s) || done.includes(SEATS[s].step)) return false
    const sup = supportOf(s)
    return sup === null || done.includes(sup)
  })
}

export const STEP_ORDER = ASSEMBLY_STEPS
