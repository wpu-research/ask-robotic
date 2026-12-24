// Çizgi izleyen robotun 3B verisi (three.js'siz): montaj tezgâhı ve "açılmış robot" kablolama tezgâhı. Arena yok.
import type { PartType } from '@/lib/lab/contract'
import type { BenchSeat, KitBench3D, KitWiring3D, Place, Vec3 } from '../../kit3d'
import { DIM_2WD as D } from '../ortak-2wd'
import { ORDER } from './assembly'

type StepId = (typeof ORDER)[number]

export const PART_KINDS = ['sasi-2wd', 'tt-motor-alt', 'teker', 'sarhos-teker', 'ir-direkli', 'pil-yuva', 'uno', 'l298n', 'led-kart', 'buzzer'] as const
type PartKind = (typeof PART_KINDS)[number]

const PI = Math.PI
/** Alt yüze takılanların yerel başlangıcı plakanın alt yüzüdür. */
const UNDER = -D.thick

const S = (kind: PartKind, step: StepId, pos: Vec3, rotY: number, mat: [number, number], matY = 0, matRotX?: number): BenchSeat<PartKind, StepId> =>
  ({ kind, step, pos, rotY, mat, matRotY: 0, matY, matRotX })

/** Anahtarlar assembly.ts SLOTS ile aynı. */
export const SEATS: Record<string, BenchSeat<PartKind, StepId>> = {
  'govde': S('sasi-2wd', 'sasi', [0, 0, 0], 0, [-190, -115], D.thick),
  // motor gövdesi öne uzanır (rotY π), mil arkada
  'ic-sol-arka': S('tt-motor-alt', 'motorlar', [D.axleX, D.motorY, -D.motorZ], PI, [-230, 0]),
  'ic-sag-arka': S('tt-motor-alt', 'motorlar', [D.axleX, D.motorY, D.motorZ], PI, [-130, 0]),
  'dis-sol-arka': S('teker', 'tekerler', [D.axleX, D.axleY, -D.wheelZ], 0, [-45, -150], 17, PI / 2),
  'dis-sag-arka': S('teker', 'tekerler', [D.axleX, D.axleY, D.wheelZ], 0, [30, -150], 17, PI / 2),
  // matta ters durur (teker yukarıda)
  'alt-on-orta': S('sarhos-teker', 'sarhos-teker', [D.casterX, UNDER, 0], 0, [-50, -20], 0, PI),
  'burun-sol': S('ir-direkli', 'sensorler', [82, UNDER, -21], 0, [-250, 75], 0, PI),
  'burun-sag': S('ir-direkli', 'sensorler', [82, UNDER, 21], 0, [-190, 75], 0, PI),
  // pil yuvası enine durur, anahtarı arkaya bakar
  'ust-arka': S('pil-yuva', 'pil', [-72, 0, 0], -PI / 2, [-80, 80]),
  'ust-orta': S('uno', 'arduino', [-8, 0, 0], 0, [-225, 150]),
  'ust-on': S('l298n', 'surucu', [52, 0, 0], 0, [-130, 150]),
  'kose-on': S('led-kart', 'led', [86, 0, -52], 0, [-70, 150]),
  'kose-arka': S('buzzer', 'buzzer', [-84, 0, 58], 0, [-35, 150]),
}

export const CIZGI_BENCH: KitBench3D = {
  partKinds: PART_KINDS,
  seats: SEATS,
  mat: { w: 640, d: 440 },
  assemblyAt: [150, 20],
  carryHeight: -D.ground + 60,
  support(slot): StepId | null {
    const step = SEATS[slot].step
    if (step === 'sasi') return null
    return step === 'tekerler' ? 'motorlar' : 'sasi'
  },
  // şasi mata konur; sonra alttan parça takılabilsin diye kalkar (motorlar mata değer), tekerlerle zemine oturur
  bodyLift: (done) => (done.includes('tekerler') ? -D.ground : done.includes('sasi') ? -D.motorY : D.thick),
  explode(seat): Vec3 {
    if (seat.kind === 'sasi-2wd') return [0, 0, 0]
    if (seat.kind === 'teker') return [0, 0, Math.sign(seat.pos[2]) * 45]
    return seat.pos[1] < 0 ? [0, -28, 0] : [0, 45, 0]
  },
  ready: { tr: 'Çizgi izleyen robotun hazır.', en: 'Your line follower is built.' },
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
  cizgiSol: P('irobstacle', 280, -170, 'Sol çizgi', 'Left line'),
  cizgiSag: P('irobstacle', 280, 170, 'Sağ çizgi', 'Right line'),
  buzzer: P('buzzer', -40, 190, 'Buzzer', 'Buzzer'),
  led: P('led', 40, 190, 'LED', 'LED'),
  dirLed: P('resistor', 110, 190, 'LED direnci', 'LED resistor'),
}

export const CIZGI_WIRING: KitWiring3D = {
  places: PLACES,
  board: { w: 760, d: 520 },
  // LED seri direnci kit listesindeki gibi 220 Ω
  resistorOhms: { dirLed: 220 },
  defaultOhms: 220,
}
