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
  uno: P('uno', -70, 0, 'Arduino Uno', 'Arduino Uno'),
  surucu: P('l298n', 125, 0, 'L298N sürücü', 'L298N driver'),
  pil: P('battery', -262, 0, 'Pil', 'Battery', PI),
  motorSolOn: P('dcmotor', 190, -180, 'Sol ön motor', 'Front left motor'),
  motorSagOn: P('dcmotor', 190, 180, 'Sağ ön motor', 'Front right motor'),
  motorSolArka: P('dcmotor', -240, -180, 'Sol arka motor', 'Rear left motor', PI),
  motorSagArka: P('dcmotor', -240, 180, 'Sağ arka motor', 'Rear right motor', PI),
  mesafe: P('hcsr04', 265, -50, 'Mesafe sensörü', 'Distance sensor'),
  servo: P('servo', 265, 30, 'Servo', 'Servo'),
  tampon: P('button', 262, 80, 'Tampon', 'Bumper'),
  cizgiSol: P('irobstacle', 275, -125, 'Sol çizgi', 'Left line'),
  cizgiSag: P('irobstacle', 275, 125, 'Sağ çizgi', 'Right line'),
  buzzer: P('buzzer', -115, -165, 'Buzzer', 'Buzzer'),
  led: P('led', -60, -165, 'LED', 'LED'),
  dirLed: P('resistor', -5, -165, 'LED direnci', 'LED resistor'),
  ldrSol: P('ldr', 45, -165, 'Sol LDR', 'Left LDR'),
  dirSol: P('resistor', 90, -165, 'Sol direnç', 'Left resistor', PI / 2),
  imu: P('mpu6050', -90, 165, 'MPU6050', 'MPU6050'),
  ldrSag: P('ldr', 45, 165, 'Sağ LDR', 'Right LDR'),
  dirSag: P('resistor', 90, 165, 'Sağ direnç', 'Right resistor', PI / 2),
}

type Pins = Record<string, Vec3>

/** `names` sırasıyla, x boyunca ya da z boyunca eşit aralıklı pin sırası. */
function row(names: string[], axis: 'x' | 'z', from: number, to: number, y: number, other: number): Pins {
  return Object.fromEntries(names.map((n, i) => {
    const t = from + ((to - from) * i) / (names.length - 1)
    return [n, axis === 'x' ? [t, y, other] : [other, y, t]] as [string, Vec3]
  }))
}

/** Parça türüne göre pin uçları (parça-yerel). Pin adları packages/sim sözleşmesindeki PINS ile aynı. */
export const PIN_LOCAL: Partial<Record<PartType, Pins>> = {
  uno: {
    // gerçek karttaki gibi: USB arkada, dijital sıra sol kenarda (D0 öne doğru), güç ve analog sağ kenarda
    ...row(['D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'], 'x', -42, 96, 46, -72),
    ...row(['VIN', 'GND3', 'GND2', 'GND', '5V', '3V3', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'], 'x', -36, 96, 46, 72),
  },
  l298n: {
    ...row(['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'], 'z', -27.5, 27.5, 38, -44),
    ...row(['12V', 'GND', '5V'], 'z', -14, 14, 43, 46),
    OUT1: [-27, 43, -46], OUT2: [1, 43, -46], OUT3: [-27, 43, 46], OUT4: [1, 43, 46],
  },
  battery: { '+': [-72, 22, -12], '-': [-72, 22, 12] },
  dcmotor: { M1: [-84, 30, -14], M2: [-84, 30, 14] },
  servo: row(['SIG', 'VCC', 'GND'], 'z', -12, 12, 12, -20),
  hcsr04: row(['VCC', 'TRIG', 'ECHO', 'GND'], 'z', -16.5, 16.5, 10, -19),
  irobstacle: row(['VCC', 'OUT', 'GND', 'AO'], 'z', -15, 15, 34, -31),
  button: { A: [-14, 16, -12], B: [-14, 16, 12] },
  ldr: { '1': [-11, 12, 0], '2': [11, 12, 0] },
  resistor: { '1': [-22, 10, 0], '2': [22, 10, 0] },
  mpu6050: row(['VCC', 'GND', 'SDA', 'SCL'], 'x', -16.5, 16.5, 27, -17),
  buzzer: { '+': [-22, 9, 0], '-': [22, 9, 0] },
  led: { A: [-9, 9, 0], K: [9, 9, 0] },
}

/** Parçanın tezgâhta kapladığı alan (yerel; model + pinler): [minX, maxX, minZ, maxZ]. */
export const FOOTPRINT: Partial<Record<PartType, [number, number, number, number]>> = {
  uno: [-104, 104, -81, 81],
  l298n: [-56, 56, -56, 56],
  battery: [-76, 55, -29, 37],
  dcmotor: [-88, 16, -29, 29],
  servo: [-24, 22, -20, 20],
  hcsr04: [-23, 17, -36, 36],
  irobstacle: [-36, 36, -20, 20],
  button: [-18, 28, -23, 23],
  ldr: [-15, 15, -11, 11],
  resistor: [-26, 26, -7, 7],
  mpu6050: [-28, 28, -22, 22],
  buzzer: [-26, 26, -15, 15],
  led: [-13, 13, -9, 9],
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
 * İki uç arasında yukarı kavisli kablo yolu (kontrol noktaları). Uçlar pinlerin tam üstündedir;
 * `stackA/B` aynı pindeki sıra numarasıdır: her yeni kablo biraz yana ve yukarı sapar.
 */
export function wirePath(a: Vec3, b: Vec3, stackA = 0, stackB = 0): Vec3[] {
  const dist = Math.hypot(b[0] - a[0], b[2] - a[2])
  const top = Math.max(a[1], b[1]) + 22 + Math.min(70, dist * 0.18) + (stackA + stackB) * 6
  const lift = (p: Vec3, n: number): Vec3 => {
    const ang = n * 2.4, r = n ? 4.5 : 0
    return [p[0] + Math.cos(ang) * r, p[1] + 16 + n * 6, p[2] + Math.sin(ang) * r]
  }
  const la = lift(a, stackA), lb = lift(b, stackB)
  const spread = ((stackA + stackB) % 5) * 4
  return [a, la, [(la[0] + lb[0]) / 2 + spread, top, (la[2] + lb[2]) / 2 + spread], lb, b]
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
