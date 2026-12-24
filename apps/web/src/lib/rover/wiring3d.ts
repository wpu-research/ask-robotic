// 3B kablolama tezgâhının saf verisi (three.js'siz, test edilebilir): parçaların tezgâhtaki yeri, her pinin parça-yerel
// konumu, kablo yolu, kablo renkleri ve ekranda en yakın pin. Birim mm; +x rover'ın önü, +y yukarı, +z rover'ın sağı.
// Yerleşim "açılmış rover": UNO ve L298N ortada, motorlar dört köşede, pil arkada, sensörler önde ve yanlarda.
import type { Circuit, PartType, PinRef } from '@/lib/lab/contract'
import type { Vec3 } from './bench3d'

export interface Place { type: PartType; x: number; z: number; rotY: number; tr: string; en: string }

const P = (type: PartType, x: number, z: number, tr: string, en: string, rotY = 0): Place => ({ type, x, z, rotY, tr, en })
const PI = Math.PI

/** wiring.ts LAYOUT'taki parça kimlikleri. */
export const PLACES: Record<string, Place> = {
  uno: P('uno', -95, 0, 'Arduino Uno', 'Arduino Uno'),
  surucu: P('l298n', 155, 0, 'L298N sürücü', 'L298N driver'),
  pil: P('battery', -325, 0, 'Pil', 'Battery', PI),
  motorSolOn: P('dcmotor', 228, -215, 'Sol ön motor', 'Front left motor'),
  motorSagOn: P('dcmotor', 228, 215, 'Sağ ön motor', 'Front right motor'),
  motorSolArka: P('dcmotor', -285, -215, 'Sol arka motor', 'Rear left motor', PI),
  motorSagArka: P('dcmotor', -285, 215, 'Sağ arka motor', 'Rear right motor', PI),
  mesafe: P('hcsr04', 335, -105, 'Mesafe sensörü', 'Distance sensor', PI / 2),
  servo: P('servo', 350, 20, 'Servo', 'Servo'),
  tampon: P('button', 345, 115, 'Tampon', 'Bumper'),
  cizgiSol: P('irobstacle', 345, -220, 'Sol çizgi', 'Left line'),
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

type Pins = Record<string, Vec3>

/** Modellerin tezgâhtaki büyütmesi: pin aralığı en az 8 mm olsun, küçük parçalar tanınsın. */
export const PART_SCALE: Partial<Record<PartType, number>> = {
  uno: 3.6, l298n: 3.3, battery: 1.5, dcmotor: 1.6, servo: 3.2, hcsr04: 3.2, irobstacle: 3.3,
  button: 2.4, ldr: 3, resistor: 3.5, mpu6050: 3.6, buzzer: 3, led: 3,
}

/** `names` sırasıyla, x ya da z boyunca `pitch` (mm) aralıklı pin sırası; ilki `from`. */
function row(names: string[], axis: 'x' | 'z', from: number, y: number, other: number, pitch = 2.54): Pins {
  return Object.fromEntries(names.map((n, i) => {
    const t = Math.round((from + i * pitch) * 100) / 100
    return [n, axis === 'x' ? [t, y, other] : [other, y, t]] as [string, Vec3]
  }))
}

/**
 * Pin uçlarının GERÇEK parça üzerindeki yeri (mm, büyütülmemiş model çerçevesi). Modeller (components/rover/parts3d*)
 * pin başlığını/klemensi/bacağı buraya çizer, sahne de aynı sayıları büyütüp kullanır.
 * Pin adları packages/sim sözleşmesindeki PINS ile aynı.
 */
export const PIN_MM: Partial<Record<PartType, Pins>> = {
  uno: {
    // UNO R3: USB -x'te, dijital sıra -z kenarında (D7-D8 arası geniş boşluk), güç ve analog +z kenarında
    GND3: [-7.87, 14.1, -24.13],
    ...row(['D13', 'D12', 'D11', 'D10', 'D9', 'D8'], 'x', -5.33, 14.1, -24.13),
    ...row(['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'], 'x', 11.43, 14.1, -24.13),
    ...row(['3V3', '5V', 'GND', 'GND2', 'VIN'], 'x', 1.27, 14.1, 24.13),
    ...row(['A0', 'A1', 'A2', 'A3', 'A4', 'A5'], 'x', 16.51, 14.1, 24.13),
  },
  l298n: {
    // 12V-GND-5V vidalı klemensi ve ENA..ENB başlığı aynı kenarda; OUT klemensleri iki yanda
    ...row(['12V', 'GND', '5V'], 'z', -12, 14.8, -17.5, 5),
    ...row(['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'], 'z', 3.2, 12.6, -19),
    OUT1: [-3, 14.8, -17.5], OUT2: [2, 14.8, -17.5], OUT3: [-3, 14.8, 17.5], OUT4: [2, 14.8, 17.5],
  },
  battery: { '+': [-48, 8, -5], '-': [-48, 8, 5] },
  dcmotor: { M1: [-57.5, 11, -6], M2: [-57.5, 11, 6] },
  // servonun kablosunun ucundaki 3'lü soket: turuncu (sinyal), kırmızı, kahverengi
  servo: row(['SIG', 'VCC', 'GND'], 'z', -2.54, 4.5, -24),
  // tezgâhta sırtüstü yatar, pinler alt kenardan dışarı: karta bakınca soldan sağa VCC TRIG ECHO GND
  hcsr04: row(['VCC', 'TRIG', 'ECHO', 'GND'], 'z', -3.81, 2.8, -15),
  irobstacle: row(['VCC', 'OUT', 'GND', 'AO'], 'z', -3.81, 10.1, -14),
  button: { A: [-6, 5, -7], B: [-6, 5, 7] },
  ldr: { '1': [-3.8, 4, 0], '2': [3.8, 4, 0] },
  resistor: { '1': [-6.3, 3, 0], '2': [6.3, 3, 0] },
  // GY-521 başlık sırası: VCC GND SCL SDA (sonra XDA XCL AD0 INT)
  mpu6050: row(['VCC', 'GND', 'SCL', 'SDA'], 'x', -8.89, 12.1, -6.5),
  buzzer: { '+': [-7.4, 2, 0], '-': [7.4, 2, 0] },
  led: { A: [-3, 3, 0], K: [3, 3, 0] },
}

/** Parça türüne göre pin uçları (parça-yerel, tezgâh ölçeğinde). */
export const PIN_LOCAL: Partial<Record<PartType, Pins>> = Object.fromEntries(
  (Object.entries(PIN_MM) as Array<[PartType, Pins]>).map(([type, pins]) => {
    const k = PART_SCALE[type]!
    return [type, Object.fromEntries(Object.entries(pins).map(([n, [x, y, z]]) => [n, [x * k, y * k, z * k] as Vec3]))]
  }),
)

/** Pin adının parça dışına doğru yazılacağı yön [x, z] (parça-yerel). */
export function labelDir(type: PartType, pin: string): [number, number] {
  const z = PIN_MM[type]?.[pin]?.[2] ?? 0
  if (type === 'uno' || (type === 'l298n' && pin.startsWith('OUT'))) return [0, Math.sign(z)]
  if (type === 'mpu6050') return [0, -1]
  if (type === 'ldr' || type === 'resistor' || type === 'led' || type === 'buzzer') return [0, 1]
  return [-1, 0]
}

/** Parçanın tezgâhta kapladığı alan (yerel; model + pinler + pin adları): [minX, maxX, minZ, maxZ]. */
export const FOOTPRINT: Partial<Record<PartType, [number, number, number, number]>> = {
  uno: [-142, 126, -114, 114],
  l298n: [-96, 74, -94, 94],
  battery: [-76, 60, -32, 40],
  dcmotor: [-114, 20, -46, 46],
  servo: [-108, 56, -26, 26],
  hcsr04: [-76, 36, -74, 74],
  irobstacle: [-72, 55, -26, 26],
  button: [-34, 36, -26, 28],
  ldr: [-16, 16, -12, 18],
  resistor: [-28, 28, -7, 18],
  mpu6050: [-40, 40, -48, 30],
  buzzer: [-28, 28, -20, 20],
  led: [-14, 14, -11, 18],
}

/** y ekseni etrafında dönüş (three.js ile aynı yön). */
function rotate([x, y, z]: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a)
  return [x * c + z * s, y, -x * s + z * c]
}

/** Pinin tezgâhtaki konumu; bilinmeyen parça ya da pin için null. */
export function pinWorld(partId: string, pin: string): Vec3 | null {
  const p = PLACES[partId]
  const local = p && PIN_LOCAL[p.type]?.[pin]
  if (!p || !local) return null
  const [x, y, z] = rotate(local, p.rotY)
  return [p.x + x, y, p.z + z]
}

/** Parçanın tezgâh düzlemindeki kutusu: [minX, maxX, minZ, maxZ]. */
export function partBounds(partId: string): [number, number, number, number] | null {
  const p = PLACES[partId]
  const f = p && FOOTPRINT[p.type]
  if (!p || !f) return null
  const a = rotate([f[0], 0, f[2]], p.rotY), b = rotate([f[1], 0, f[3]], p.rotY)
  return [p.x + Math.min(a[0], b[0]), p.x + Math.max(a[0], b[0]), p.z + Math.min(a[2], b[2]), p.z + Math.max(a[2], b[2])]
}

/** Her kablonun iki ucunda, aynı pine daha önce giren kablo sayısı (üst üste binmesin diye). */
export function wireStacks(wires: Circuit['wires']): Array<[number, number]> {
  const seen = new Map<string, number>()
  const take = (r: PinRef) => {
    const key = `${r.part}.${r.pin}`, n = seen.get(key) ?? 0
    seen.set(key, n + 1)
    return n
  }
  return wires.map((w) => [take(w.a), take(w.b)])
}

/**
 * İki uç arasında yukarı kavisli kablo yolu (kontrol noktaları). Uçlar pinlerin tam üstündedir; kavis yüksekliği
 * kablo boyuyla artar, `stackA/B` aynı pindeki sıra numarasıdır: her yeni kablo yelpaze gibi yana ve yukarı açılır.
 */
export function wirePath(a: Vec3, b: Vec3, stackA = 0, stackB = 0): Vec3[] {
  const dx = b[0] - a[0], dz = b[2] - a[2]
  const dist = Math.hypot(dx, dz)
  // uçlara bağlı sabit küçük sapma: yan yana giden kablolar aynı yükseklikte üst üste binmesin
  const jitter = Math.abs(Math.round(a[0] * 3 + a[2] * 5 + b[0] * 7 + b[2])) % 6
  const top = Math.max(a[1], b[1]) + 24 + Math.min(105, dist * 0.2) + jitter * 7 + (stackA + stackB) * 7
  const lift = (p: Vec3, n: number): Vec3 => {
    const ang = n * 2.4, r = n ? 6 + n * 1.2 : 0
    return [p[0] + Math.cos(ang) * r, p[1] + 20 + n * 4, p[2] + Math.sin(ang) * r]
  }
  const la = lift(a, stackA), lb = lift(b, stackB)
  // tepe noktası kablonun yanına kayar: aynı hattaki kablolar ayrışır
  const bow = (jitter - 2.5) * Math.min(7, dist * 0.03) + ((stackA + stackB) % 5) * 4
  const nx = dist ? -dz / dist : 1, nz = dist ? dx / dist : 0
  return [a, la, [(la[0] + lb[0]) / 2 + nx * bow, top, (la[2] + lb[2]) / 2 + nz * bow], lb, b]
}

/** İşaretçiye en yakın pin. `points`: pinlerin ekran koordinatı (piksel); eşik dışındaysa null. */
export function nearestPin(points: Array<{ ref: PinRef; x: number; y: number }>, px: number, py: number, maxPx = 24): PinRef | null {
  let best: PinRef | null = null, bestD = maxPx * maxPx
  for (const p of points) {
    const d = (p.x - px) ** 2 + (p.y - py) ** 2
    if (d < bestD) { bestD = d; best = p.ref }
  }
  return best
}

export const CABLE_RED = '#ef4444'
export const CABLE_BLACK = '#1f2937'
/** Sinyal kablolarında sırayla kullanılan renkler. */
export const SIGNAL_COLORS = ['#eab308', '#22c55e', '#3b82f6', '#f97316', '#a855f7', '#14b8a6', '#ec4899', '#f8fafc']
export const CABLE_PALETTE: Array<{ color: string; tr: string; en: string }> = [
  { color: CABLE_RED, tr: 'Kırmızı', en: 'Red' },
  { color: CABLE_BLACK, tr: 'Siyah', en: 'Black' },
  ...[['Sarı', 'Yellow'], ['Yeşil', 'Green'], ['Mavi', 'Blue'], ['Turuncu', 'Orange'], ['Mor', 'Purple'], ['Turkuaz', 'Teal'], ['Pembe', 'Pink'], ['Beyaz', 'White']]
    .map(([tr, en], i) => ({ color: SIGNAL_COLORS[i], tr, en })),
]

const POWER = new Set(['5V', '3V3', 'VIN', 'VCC', '12V'])

/** Pin adına göre kablo rengi: besleme kırmızı, GND siyah, sinyal paletteki sıradaki renk. */
export function defaultWireColor(c: Circuit, a: PinRef, b: PinRef): string {
  const isGnd = (r: PinRef) => r.pin.startsWith('GND') || (r.pin === '-' && c.parts.find((p) => p.id === r.part)?.type === 'battery')
  const isPower = (r: PinRef) => POWER.has(r.pin) || (r.pin === '+' && c.parts.find((p) => p.id === r.part)?.type === 'battery')
  if (isGnd(a) || isGnd(b)) return CABLE_BLACK
  if (isPower(a) || isPower(b)) return CABLE_RED
  const signals = c.wires.filter((w) => w.color !== CABLE_RED && w.color !== CABLE_BLACK).length
  return SIGNAL_COLORS[signals % SIGNAL_COLORS.length]
}
