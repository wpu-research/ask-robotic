// Robot köpeğin 3B verisi (three.js'siz): montaj tezgâhı ve "açılmış robot" kablolama tezgâhı. Arena yok.
// Birim mm; +x ön, +y yukarı, +z sağ; başlangıç üst gövde plakasının üst yüzünün merkezi. Kit verisinde ölçü yoktur:
// SG90 ve kart ölçüleri gerçek, gövde ve bacak ölçüleri tipik 8 servolu köpek değerleridir.
import type { PartType } from '@/lib/lab/contract'
import type { BenchSeat, KitBench3D, KitWiring3D, Place, Vec3 } from '../kit3d'
import { SERVO_IDS } from '../kopek/model'

const deg = Math.PI / 180
const thigh = 50, shank = 56, thighA = 30 * deg, shankA = 27 * deg, footR = 6
/** Diz ve ayak merkezi, kalça eksenine göre [x, y]: uyluk geriye, alt bacak öne eğik; ayak kalçanın altına düşer. */
const knee: [number, number] = [-thigh * Math.sin(thighA), -thigh * Math.cos(thighA)]
const foot: [number, number] = [knee[0] + shank * Math.sin(shankA), knee[1] - shank * Math.cos(shankA)]
const hipY = -10

export const DIM_KOPEK = {
  len: 160, wid: 80, thick: 3,
  /** İki plaka arası boşluk: yatık SG90 (12,4 mm) araya sığar. */
  gap: 14,
  /** Kalça ekseni; servo gövdesinin iç ucu `servoZ`, uyluk plakasının iç yüzü `legZ`. */
  hipX: 58, hipY, servoZ: 21, legZ: 48,
  thigh, shank, thighA, shankA, footR, knee, foot,
  /** Ara parça delikleri. */
  posts: [[-74, -34], [-74, 34], [0, -34], [0, 34], [74, -34], [74, 34]] as ReadonlyArray<readonly [number, number]>,
  ground: hipY + foot[1] - footR,
} as const
const D = DIM_KOPEK
const UNDER = -2 * D.thick - D.gap

export const PART_KINDS = ['kopek-govde', 'kalca-servo', 'kalca-servo-ters', 'bacak-sol', 'bacak-sag', 'pil-yuva-alt', 'buck-alt', 'uno', 'pca9685', 'mpu6050', 'kopek-bas', 'buzzer'] as const
type PartKind = (typeof PART_KINDS)[number]
const PI = Math.PI

const S = (kind: PartKind, step: string, pos: Vec3, rotY: number, mat: [number, number], matY = 0, matRotX?: number): BenchSeat<PartKind> =>
  ({ kind, step, pos, rotY, mat, matRotY: 0, matY, matRotX })

/** Anahtarlar kopek/model.ts SLOTS ile aynı. */
export const SEATS: Record<string, BenchSeat<PartKind>> = {
  govde: S('kopek-govde', 'govde', [0, 0, 0], 0, [-285, -175], D.gap + 2 * D.thick),
  // mil dışa bakar; servo gövdesi eksenden gövdenin ortasına doğru uzanır
  'kalca-sol-on': S('kalca-servo-ters', 'kalca', [D.hipX, D.hipY, -D.servoZ], PI, [-150, -205], 6.3),
  'kalca-sag-on': S('kalca-servo', 'kalca', [D.hipX, D.hipY, D.servoZ], 0, [-100, -205], 6.3),
  'kalca-sol-arka': S('kalca-servo', 'kalca', [-D.hipX, D.hipY, -D.servoZ], PI, [-150, -160], 6.3),
  'kalca-sag-arka': S('kalca-servo-ters', 'kalca', [-D.hipX, D.hipY, D.servoZ], 0, [-100, -160], 6.3),
  // matta yan yatar
  'bacak-sol-on': S('bacak-sol', 'bacak', [D.hipX, D.hipY, -D.legZ], 0, [-330, -95], 12.5, -PI / 2),
  'bacak-sag-on': S('bacak-sag', 'bacak', [D.hipX, D.hipY, D.legZ], 0, [-180, 5], 12.5, PI / 2),
  'bacak-sol-arka': S('bacak-sol', 'bacak', [-D.hipX, D.hipY, -D.legZ], 0, [-255, -95], 12.5, -PI / 2),
  'bacak-sag-arka': S('bacak-sag', 'bacak', [-D.hipX, D.hipY, D.legZ], 0, [-105, 5], 12.5, PI / 2),
  'alt-orta': S('pil-yuva-alt', 'pil', [0, UNDER, 0], 0, [-310, 65], 0, PI),
  'alt-arka': S('buck-alt', 'regulator', [-63, UNDER, 0], 0, [-225, 65], 0, PI),
  'ust-arka': S('uno', 'arduino', [-46.5, 0, 0], 0, [-155, 65]),
  'ust-on': S('pca9685', 'pca', [26, 0, 0], PI / 2, [-75, 65]),
  'ust-orta': S('mpu6050', 'imu', [0, 0, 0], PI / 2, [-330, 145]),
  bas: S('kopek-bas', 'mesafe', [66, 0, 0], 0, [-260, 150]),
  'ust-arka-kose': S('buzzer', 'buzzer', [-56, 0, 33.6], 0, [-200, 145], 3),
}

const LEG = new Set<string>(['bacak-sol', 'bacak-sag'])
export const KOPEK_BENCH: KitBench3D = {
  partKinds: PART_KINDS,
  seats: SEATS,
  mat: { w: 760, d: 480 },
  assemblyAt: [175, 20],
  carryHeight: -D.ground + 60,
  support(slot): string | null {
    const s = SEATS[slot]
    if (s.step === 'govde') return null
    if (s.step === 'bacak') return 'kalca'
    // alttan takılanlar için gövde bacakların üstünde durmalı
    return s.pos[1] === UNDER ? 'bacak' : 'govde'
  },
  bodyLift: (done) => (done.includes('bacak') ? -D.ground : -UNDER),
  explode(seat): Vec3 {
    if (seat.kind === 'kopek-govde') return [0, 0, 0]
    if (LEG.has(seat.kind)) return [0, 0, Math.sign(seat.pos[2]) * 75]
    if (seat.step === 'kalca') return [0, 0, Math.sign(seat.pos[2]) * 38]
    if (seat.kind === 'kopek-bas') return [35, 20, 0]
    return seat.pos[1] < 0 ? [0, -30, 0] : [0, 45, 0]
  },
  ready: { tr: 'Robot köpeğin hazır.', en: 'Your robot dog is built.' },
}

// ---------------- kablolama tezgâhı ----------------
const P = (type: PartType, x: number, z: number, tr: string, en: string, rotY = 0): Place => ({ type, x, z, rotY, tr, en })
const SERVO_NAME: ReadonlyArray<[string, string]> = [
  ['0 · Sol ön kalça', '0 · Front-left hip'], ['1 · Sol ön diz', '1 · Front-left knee'], ['2 · Sağ ön kalça', '2 · Front-right hip'], ['3 · Sağ ön diz', '3 · Front-right knee'],
  ['4 · Sol arka kalça', '4 · Rear-left hip'], ['5 · Sol arka diz', '5 · Rear-left knee'], ['6 · Sağ arka kalça', '6 · Rear-right hip'], ['7 · Sağ arka diz', '7 · Rear-right knee'],
]
// üst sıra sol bacaklar, alt sıra sağ bacaklar (köpeğe yukarıdan bakar gibi: ön sağda)
const SERVO_X = [170, 345, 170, 345, -185, -10, -185, -10]

/** Anahtarlar kopek/model.ts LAYOUT'taki parça kimlikleri. */
export const PLACES: Record<string, Place> = {
  uno: P('uno', -105, 0, 'Arduino Uno', 'Arduino Uno'),
  pca: P('pca9685', 205, 0, 'PCA9685 servo sürücü', 'PCA9685 servo driver'),
  pil: P('battery', -430, 110, 'Pil (2S)', 'Battery (2S)', PI),
  reg: P('buck', -330, -40, 'Regülatör (buck 5 V)', 'Regulator (buck 5 V)'),
  ...Object.fromEntries(SERVO_IDS.map((id, i) => [id, P('servo', SERVO_X[i], i % 4 < 2 ? -235 : 245, ...SERVO_NAME[i])])),
  mesafe: P('hcsr04', 430, -40, 'Mesafe sensörü', 'Distance sensor', PI / 2),
  imu: P('mpu6050', -430, -225, 'MPU6050', 'MPU6050'),
  buzzer: P('buzzer', -400, 235, 'Buzzer', 'Buzzer'),
}

export const KOPEK_WIRING: KitWiring3D = {
  places: PLACES,
  board: { w: 1040, d: 580 },
  // devrede direnç yok
  resistorOhms: {},
  defaultOhms: 220,
}
