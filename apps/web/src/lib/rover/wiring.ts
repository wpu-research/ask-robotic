// Rover kablolaması: öğrencinin devre tuvalinde kurduğu bağlantılardan pin haritası, kontrol listesi ve
// simülasyona yansıyan hatalar çıkarılır. Ters bağlanan motor ters döner, bağlı olmayan sensör simülasyonda yoktur.
import { analyzeCircuit } from '@ask/sim'
import type { Circuit, PartType, PinRef } from '@/lib/lab/contract'
import { addPart, addWire } from '@/lib/lab/ops'
import { ROBOT_PROFILES, type RobotProfile } from '@/lib/mikro/robot'
import { PIN_ROLES, type PinRole, type RoverPins, type WiringResult } from './contract'

/** Tuvale hazır konan rover parçaları (kimlik, tür, konum). Kabloları öğrenci bağlar. */
const LAYOUT: Array<[string, PartType, number, number]> = [
  ['uno', 'uno', 470, 250],
  ['surucu', 'l298n', 170, 250],
  ['pil', 'battery', 30, 470],
  ['motorSolOn', 'dcmotor', 20, 60], ['motorSolArka', 'dcmotor', 20, 170],
  ['motorSagOn', 'dcmotor', 20, 600], ['motorSagArka', 'dcmotor', 140, 640],
  ['servo', 'servo', 820, 40], ['mesafe', 'hcsr04', 640, 40],
  ['cizgiSol', 'irobstacle', 1010, 200], ['cizgiSag', 'irobstacle', 1010, 330],
  ['tampon', 'button', 820, 600],
  ['ldrSol', 'ldr', 980, 470], ['ldrSag', 'ldr', 1080, 470], ['dirSol', 'resistor', 980, 560], ['dirSag', 'resistor', 1080, 560],
  ['imu', 'mpu6050', 640, 600], ['buzzer', 'buzzer', 340, 640], ['led', 'led', 470, 660], ['dirLed', 'resistor', 560, 680],
]

/** Kablosuz başlangıç devresi: parçaların kimlikleri sabittir (denetleyici bunlara bakar). */
export function starterRoverCircuit(): Circuit {
  let c: Circuit = { parts: [], wires: [] }
  for (const [id, type, x, y] of LAYOUT) {
    const r = addPart(c, type, x, y)
    c = { ...r.circuit, parts: r.circuit.parts.map((p) => (p.id === r.part.id ? { ...p, id } : p)) }
  }
  return c
}

const PWM = new Set(['D3', 'D5', 'D6', 'D9', 'D10', 'D11'])
const ANALOG = new Set(['A0', 'A1', 'A2', 'A3'])
const UNO_IO = ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5']

/** Önerilen bağlantılar (öğretmen anahtarı ve "ipucu" için). [a, b] = [parça.pin, parça.pin] */
export const REFERENCE_WIRES: Array<[string, string]> = [
  ['pil.+', 'surucu.12V'], ['pil.-', 'surucu.GND'], ['surucu.GND', 'uno.GND'], ['surucu.5V', 'uno.5V'],
  ['motorSolOn.M1', 'surucu.OUT1'], ['motorSolOn.M2', 'surucu.OUT2'], ['motorSolArka.M1', 'surucu.OUT1'], ['motorSolArka.M2', 'surucu.OUT2'],
  ['motorSagOn.M1', 'surucu.OUT3'], ['motorSagOn.M2', 'surucu.OUT4'], ['motorSagArka.M1', 'surucu.OUT3'], ['motorSagArka.M2', 'surucu.OUT4'],
  ['surucu.ENA', 'uno.D5'], ['surucu.IN1', 'uno.D7'], ['surucu.IN2', 'uno.D8'], ['surucu.IN3', 'uno.D4'], ['surucu.IN4', 'uno.D2'], ['surucu.ENB', 'uno.D6'],
  ['mesafe.VCC', 'uno.5V'], ['mesafe.GND', 'uno.GND2'], ['mesafe.TRIG', 'uno.D12'], ['mesafe.ECHO', 'uno.D11'],
  ['servo.SIG', 'uno.D9'], ['servo.VCC', 'uno.5V'], ['servo.GND', 'uno.GND2'],
  ['cizgiSol.VCC', 'uno.5V'], ['cizgiSol.GND', 'uno.GND3'], ['cizgiSol.OUT', 'uno.A0'],
  ['cizgiSag.VCC', 'uno.5V'], ['cizgiSag.GND', 'uno.GND3'], ['cizgiSag.OUT', 'uno.A1'],
  ['tampon.A', 'uno.D3'], ['tampon.B', 'uno.GND'],
  ['ldrSol.1', 'uno.5V'], ['ldrSol.2', 'uno.A2'], ['dirSol.1', 'uno.A2'], ['dirSol.2', 'uno.GND'],
  ['ldrSag.1', 'uno.5V'], ['ldrSag.2', 'uno.A3'], ['dirSag.1', 'uno.A3'], ['dirSag.2', 'uno.GND'],
  ['imu.VCC', 'uno.5V'], ['imu.GND', 'uno.GND'], ['imu.SDA', 'uno.A4'], ['imu.SCL', 'uno.A5'],
  ['buzzer.+', 'uno.D10'], ['buzzer.-', 'uno.GND'],
  ['led.A', 'dirLed.1'], ['dirLed.2', 'uno.D13'], ['led.K', 'uno.GND'],
]
const ref = (s: string): PinRef => { const i = s.lastIndexOf('.'); return { part: s.slice(0, i), pin: s.slice(i + 1) } }

/** Bütün önerilen kabloları bağlanmış devre (testler ve öğretmen için). */
export function referenceRoverCircuit(): Circuit {
  let c = starterRoverCircuit()
  for (const [a, b] of REFERENCE_WIRES) { const r = addWire(c, ref(a), ref(b)); if (r) c = r.circuit }
  return c
}

type Check = WiringResult['checks'][number]

export function analyzeRoverWiring(circuit: Circuit | null): WiringResult {
  const c = circuit ?? starterRoverCircuit()
  const A = analyzeCircuit(c)
  const has = (id: string) => c.parts.some((p) => p.id === id)
  const uno = c.parts.find((p) => p.type === 'uno')?.id ?? 'uno'
  const same = (a: string, b: string) => has(ref(a).part) && has(ref(b).part) && A.sameNet(ref(a), ref(b))
  const toUno = (r: string, via?: PartType[]): string | null => {
    const p = ref(r)
    if (!has(p.part)) return null
    const hits = UNO_IO.filter((pin) => (via ? A.connected(p, { part: uno, pin }, via) : A.sameNet(p, { part: uno, pin })))
    return hits.length === 1 ? hits[0] : null
  }
  const v5 = (r: string) => same(r, `${uno}.5V`)
  const gnd = (r: string) => same(r, `${uno}.GND`)
  const checks: Check[] = []
  const chk = (id: string, ok: boolean, tr: string, en: string) => { checks.push({ id, ok, tr, en }); return ok }

  // ---- güç ----
  const power = chk('guc', same('pil.+', 'surucu.12V') && same('pil.-', 'surucu.GND'), 'Pil sürücünün 12V ve GND girişine bağlı', 'Battery connected to the driver 12V and GND')
  const common = chk('ortak-toprak', same('surucu.GND', `${uno}.GND`), 'Sürücü ile Arduino\'nun toprakları (GND) ortak', 'Driver and Arduino share ground (GND)')
  const logic = chk('arduino-guc', same('surucu.5V', `${uno}.5V`) || same('pil.+', `${uno}.VIN`), 'Arduino beslemesi var (sürücü 5V → 5V ya da pil → VIN)', 'Arduino is powered (driver 5V → 5V or battery → VIN)')

  // ---- pinler ----
  const pins = Object.fromEntries(PIN_ROLES.map((r) => [r, null])) as RoverPins
  const role = (r: PinRole, from: string, via?: PartType[]) => { pins[r] = toUno(from, via) }
  role('ENA', 'surucu.ENA'); role('IN1', 'surucu.IN1'); role('IN2', 'surucu.IN2')
  role('IN3', 'surucu.IN3'); role('IN4', 'surucu.IN4'); role('ENB', 'surucu.ENB')
  role('TRIG', 'mesafe.TRIG'); role('ECHO', 'mesafe.ECHO'); role('SERVO', 'servo.SIG')
  role('LINE_L', 'cizgiSol.OUT'); role('LINE_R', 'cizgiSag.OUT'); role('BUMPER', 'tampon.A')
  role('LDR_L', 'ldrSol.2'); role('LDR_R', 'ldrSag.2'); role('BUZZER', 'buzzer.+'); role('LED', 'led.A', ['resistor'])
  role('SDA', 'imu.SDA'); role('SCL', 'imu.SCL')
  // aynı Uno pinine iki rol: ikisi de geçersiz
  const used = new Map<string, PinRole[]>()
  for (const r of PIN_ROLES) { const p = pins[r]; if (p) used.set(p, [...(used.get(p) ?? []), r]) }
  const clash = [...used.entries()].filter(([, rs]) => rs.length > 1)
  chk('cakisma', clash.length === 0, clash.length ? `Aynı pine iki bağlantı: ${clash.map(([p, rs]) => `${p} (${rs.join(', ')})`).join('; ')}` : 'Her pin tek bir işte kullanılıyor',
    clash.length ? `Two connections on one pin: ${clash.map(([p, rs]) => `${p} (${rs.join(', ')})`).join('; ')}` : 'Every pin has a single job')
  for (const [, rs] of clash) for (const r of rs) pins[r] = null

  // ---- motorlar ----
  const side = (a: string, b: string, m1: string, m2: string) => {
    const dir = (m: string) => (same(`${m}.M1`, `surucu.${a}`) && same(`${m}.M2`, `surucu.${b}`) ? 1 : same(`${m}.M1`, `surucu.${b}`) && same(`${m}.M2`, `surucu.${a}`) ? -1 : 0)
    const d1 = dir(m1), d2 = dir(m2)
    return { wired: d1 !== 0 && d2 !== 0, agree: d1 === d2, invert: d1 === -1 && d2 === -1 }
  }
  const L = side('OUT1', 'OUT2', 'motorSolOn', 'motorSolArka'), R = side('OUT3', 'OUT4', 'motorSagOn', 'motorSagArka')
  chk('motor-sol', L.wired && L.agree, L.wired && !L.agree ? 'Sol motorlar birbirine ters bağlı: biri ileri, öteki geri döner' : 'Sol iki motor OUT1/OUT2\'ye bağlı', L.wired && !L.agree ? 'Left motors are wired opposite to each other' : 'Both left motors on OUT1/OUT2')
  chk('motor-sag', R.wired && R.agree, R.wired && !R.agree ? 'Sağ motorlar birbirine ters bağlı: biri ileri, öteki geri döner' : 'Sağ iki motor OUT3/OUT4\'e bağlı', R.wired && !R.agree ? 'Right motors are wired opposite to each other' : 'Both right motors on OUT3/OUT4')
  const ctlL = chk('surucu-sol', !!pins.ENA && !!pins.IN1 && !!pins.IN2 && PWM.has(pins.ENA!), pins.ENA && !PWM.has(pins.ENA) ? `ENA bir PWM pinine (~) bağlanmalı; ${pins.ENA} PWM değil` : 'Sol taraf denetimi: ENA (PWM), IN1, IN2 Arduino\'ya bağlı',
    pins.ENA && !PWM.has(pins.ENA) ? `ENA must go to a PWM pin (~); ${pins.ENA} is not` : 'Left control: ENA (PWM), IN1, IN2 to the Arduino')
  const ctlR = chk('surucu-sag', !!pins.ENB && !!pins.IN3 && !!pins.IN4 && PWM.has(pins.ENB!), pins.ENB && !PWM.has(pins.ENB) ? `ENB bir PWM pinine (~) bağlanmalı; ${pins.ENB} PWM değil` : 'Sağ taraf denetimi: ENB (PWM), IN3, IN4 Arduino\'ya bağlı',
    pins.ENB && !PWM.has(pins.ENB) ? `ENB must go to a PWM pin (~); ${pins.ENB} is not` : 'Right control: ENB (PWM), IN3, IN4 to the Arduino')
  const powered = power && common && logic
  const okL = powered && L.wired && L.agree && ctlL, okR = powered && R.wired && R.agree && ctlR

  // ---- sensörler ----
  const sensors: WiringResult['sensors'] = []
  if (chk('mesafe', v5('mesafe.VCC') && gnd('mesafe.GND') && !!pins.TRIG && !!pins.ECHO, 'Mesafe sensörü: VCC 5V, GND, TRIG ve ECHO dijital pinlerde', 'Distance sensor: VCC 5V, GND, TRIG and ECHO on digital pins')) sensors.push('distance')
  if (chk('servo', v5('servo.VCC') && gnd('servo.GND') && !!pins.SERVO, 'Servo: kırmızı 5V, kahverengi GND, turuncu sinyal bir pine', 'Servo: red 5V, brown GND, orange signal to a pin')) sensors.push('servo')
  const line = (s: string) => v5(`${s}.VCC`) && gnd(`${s}.GND`)
  if (chk('cizgi', line('cizgiSol') && line('cizgiSag') && !!pins.LINE_L && !!pins.LINE_R, 'İki çizgi sensörü: VCC, GND ve OUT bir pine', 'Both line sensors: VCC, GND and OUT to a pin')) sensors.push('line')
  if (chk('tampon', !!pins.BUMPER && gnd('tampon.B'), 'Tampon anahtarı: bir uç pine, öteki GND\'ye', 'Bumper switch: one side to a pin, the other to GND')) sensors.push('force')
  const ldr = (s: string, pin: string | null, r: string) => !!pin && ANALOG.has(pin) && v5(`${s}.1`) && same(`${r}.1`, `${uno}.${pin}`) && gnd(`${r}.2`)
  const ldrOk = ldr('ldrSol', pins.LDR_L, 'dirSol') && ldr('ldrSag', pins.LDR_R, 'dirSag')
  if (chk('ldr', ldrOk, 'Işık algılayıcılar: LDR 5V ile analog pin (A0-A3) arasında, direnç analog pinden GND\'ye (gerilim bölücü)', 'Light sensors: LDR between 5V and an analog pin (A0-A3), resistor from that pin to GND (voltage divider)')) sensors.push('ldr')
  const i2c = (v5('imu.VCC') || same('imu.VCC', `${uno}.3V3`)) && gnd('imu.GND') && pins.SDA === 'A4' && pins.SCL === 'A5'
  if (chk('i2c', i2c, 'I2C hattı: MPU6050 (ve renk sensörü) SDA → A4, SCL → A5', 'I2C bus: MPU6050 (and color sensor) SDA → A4, SCL → A5')) sensors.push('gyro', 'color')
  if (chk('buzzer', !!pins.BUZZER && gnd('buzzer.-'), 'Buzzer: + bir pine, - GND\'ye', 'Buzzer: + to a pin, - to GND')) sensors.push('buzzer')
  chk('led', !!pins.LED && gnd('led.K'), 'LED: dirençle bir pine, kısa bacak (K) GND\'ye', 'LED: through a resistor to a pin, short leg (K) to GND')

  return { pins, invertL: L.invert, invertR: R.invert, sensors, driveOk: okL && okR, checks }
  // not: okL/okR ayrı ayrı profile yansır (roverProfile)
}

/** Kablolamaya göre rover profili: bağlı olmayan sensör yok sayılır, motor hataları sürüşe yansır. */
export function roverProfile(w: WiringResult): RobotProfile {
  const base = ROBOT_PROFILES.rover
  const ok = (id: string) => w.checks.find((c) => c.id === id)?.ok ?? false
  const powered = ok('guc') && ok('ortak-toprak') && ok('arduino-guc')
  return {
    ...base,
    title: 'Senin rover\'ın',
    sensors: base.sensors.filter((s) => (w.sensors as string[]).includes(s)),
    invertL: w.invertL, invertR: w.invertR,
    deadL: !(powered && ok('motor-sol') && ok('surucu-sol')),
    deadR: !(powered && ok('motor-sag') && ok('surucu-sag')),
  }
}
