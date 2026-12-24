// Kıskaçlı robotun 3B verisi (three.js'siz): montaj tezgâhı ve "açılmış robot" kablolama tezgâhı. Arena yok.
import type { PartType } from '@/lib/lab/contract'
import type { BenchSeat, KitBench3D, KitWiring3D, Place, Vec3 } from '../../kit3d'
import { DIM_2WD as D } from '../ortak-2wd'

/** Kit verisindeki teker 56 mm; gerisi tipik değer (küp: simülasyonun 4 cm küpü). Şasi çerçevesinde mm. */
const wheelR = 28
const ground = D.axleY - wheelR

export const DIM_KISKAC = {
  wheelR, ground,
  casterX: 62,
  casterDrop: -D.thick - ground,
  cube: 40,
  /** Kıskaç dişli eksenlerinin x'i ve ±z'si (dişli yarıçapı = gearZ: iki dişli kavrar). */
  pivotX: 122, gearZ: 13,
  /** Kıskaç braketinin şasi delikleri ve tampon vidası. */
  holes: [[96, -27], [96, 27], [90, 12]] as ReadonlyArray<readonly [number, number]>,
} as const

export const PART_KINDS = ['sasi-kiskac', 'tt-motor-alt', 'teker-56', 'sarhos-teker-kisa', 'pil-yuva-alt', 'uno', 'l298n', 'mesafe-braket', 'kiskac-mek', 'ir-renk', 'tampon'] as const
type PartKind = (typeof PART_KINDS)[number]
type StepId = string

const PI = Math.PI
const UNDER = -D.thick

const S = (kind: PartKind, step: StepId, pos: Vec3, rotY: number, mat: [number, number], matY = 0, matRotX?: number): BenchSeat<PartKind> =>
  ({ kind, step, pos, rotY, mat, matRotY: 0, matY, matRotX })

/** Anahtarlar assembly.ts SLOTS ile aynı. */
export const SEATS: Record<string, BenchSeat<PartKind>> = {
  'sasi-yeri': S('sasi-kiskac', 'sasi', [0, 0, 0], 0, [-200, -145], D.thick),
  // motor gövdesi öne uzanır (rotY π), mil arkada
  'motor-sol': S('tt-motor-alt', 'motorlar', [D.axleX, D.motorY, -D.motorZ], PI, [-240, -30]),
  'motor-sag': S('tt-motor-alt', 'motorlar', [D.axleX, D.motorY, D.motorZ], PI, [-150, -30]),
  'teker-sol': S('teker-56', 'tekerler', [D.axleX, D.axleY, -D.wheelZ], 0, [-55, -180], 17, PI / 2),
  'teker-sag': S('teker-56', 'tekerler', [D.axleX, D.axleY, D.wheelZ], 0, [-55, -115], 17, PI / 2),
  'on-destek': S('sarhos-teker-kisa', 'sarhos-teker', [DIM_KISKAC.casterX, UNDER, 0], 0, [-70, -40], 4.5, PI),
  // alt yüzde, iki motorun arasında; anahtarı öne bakar
  'alt-orta': S('pil-yuva-alt', 'pil', [-3, UNDER, 0], 0, [-260, 40], 0, PI),
  'ust-arka': S('uno', 'arduino', [-60, 0, 0], 0, [-140, 45]),
  'ust-orta': S('l298n', 'surucu', [2, 0, 0], 0, [-55, 45]),
  'ust-on': S('mesafe-braket', 'mesafe', [82, 0, 0], 0, [-130, 140]),
  burun: S('kiskac-mek', 'kiskac', [DIM_KISKAC.pivotX, UNDER, 0], 0, [-260, 155], 34),
  // parmakların dibinde, TCRT küpün arka yüzüne bakar
  'parmak-arasi': S('ir-renk', 'renk', [DIM_KISKAC.pivotX + 15, -30, 0], 0, [-65, 140], 7),
  // kıskaç braketinin üstünde, servonun yanında
  'burun-alti': S('tampon', 'tampon', [92, -13.5, 12], 0, [-75, 190]),
}

export const KISKAC_BENCH: KitBench3D = {
  partKinds: PART_KINDS,
  seats: SEATS,
  mat: { w: 700, d: 460 },
  assemblyAt: [105, 20],
  carryHeight: -ground + 60,
  support(slot): string | null {
    const step = SEATS[slot].step
    if (step === 'sasi') return null
    if (step === 'tekerler') return 'motorlar'
    return step === 'renk' ? 'kiskac' : 'sasi'
  },
  // şasi mata konur; sonra alttan parça takılabilsin diye kalkar, tekerlerle zemine oturur
  bodyLift: (done) => (done.includes('tekerler') ? -ground : done.includes('sasi') ? -D.motorY : D.thick),
  explode(seat): Vec3 {
    if (seat.kind === 'sasi-kiskac') return [0, 0, 0]
    if (seat.kind === 'teker-56') return [0, 0, Math.sign(seat.pos[2]) * 45]
    if (seat.kind === 'kiskac-mek') return [45, -20, 0]
    if (seat.kind === 'ir-renk') return [85, -20, 0]
    return seat.pos[1] < 0 ? [0, -28, 0] : [0, 45, 0]
  },
  ready: { tr: 'Kıskaçlı robotun hazır.', en: 'Your gripper robot is built.' },
}

// ---------------- kablolama tezgâhı ----------------
const P = (type: PartType, x: number, z: number, tr: string, en: string, rotY = 0): Place => ({ type, x, z, rotY, tr, en })

/** Anahtarlar wiring.ts LAYOUT'taki parça kimlikleri. */
export const PLACES: Record<string, Place> = {
  uno: P('uno', -60, 0, 'Arduino Uno', 'Arduino Uno'),
  surucu: P('l298n', 170, 0, 'L298N sürücü', 'L298N driver'),
  pil: P('battery', -290, 0, 'Pil', 'Battery', PI),
  motorSol: P('dcmotor', -250, -190, 'Sol motor', 'Left motor', PI),
  motorSag: P('dcmotor', -250, 190, 'Sağ motor', 'Right motor', PI),
  mesafe: P('hcsr04', 320, -105, 'Mesafe sensörü', 'Distance sensor', PI / 2),
  servo: P('servo', 330, -215, 'Kıskaç servosu', 'Gripper servo'),
  renk: P('irobstacle', 320, 50, 'Renk sensörü', 'Colour sensor'),
  tampon: P('button', 310, 160, 'Tampon', 'Bumper'),
}

export const KISKAC_WIRING: KitWiring3D = {
  places: PLACES,
  board: { w: 800, d: 520 },
  // devrede direnç yok
  resistorOhms: {},
  defaultOhms: 220,
}
