// Kıskaçlı robot kablolaması: devre tuvalindeki bağlantılardan pin haritası, kontrol listesi ve simülasyon profili.
import { analyzeCircuit } from '@ask/sim'
import type { Circuit, PartType, PinRef } from '@/lib/lab/contract'
import { addPart, addWire } from '@/lib/lab/ops'
import { ROBOT_PROFILES, type RobotProfile } from '@/lib/mikro/robot'
import type { KitWiring } from '../../kit'

export const KISKAC_PIN_ROLES = ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB', 'TRIG', 'ECHO', 'SERVO', 'COLOR', 'BUMPER'] as const
type Role = (typeof KISKAC_PIN_ROLES)[number]

export const KISKAC_DEFAULT_PINS: Record<Role, string> = {
  ENA: 'D5', IN1: 'D7', IN2: 'D8', IN3: 'D4', IN4: 'D2', ENB: 'D6', TRIG: 'D12', ECHO: 'D11', SERVO: 'D9', COLOR: 'A0', BUMPER: 'D3',
}

const LAYOUT: Array<[string, PartType, number, number]> = [
  ['uno', 'uno', 470, 250],
  ['surucu', 'l298n', 170, 250],
  ['pil', 'battery', 30, 470],
  ['motorSol', 'dcmotor', 20, 90], ['motorSag', 'dcmotor', 20, 600],
  ['mesafe', 'hcsr04', 640, 40], ['servo', 'servo', 840, 40],
  ['renk', 'irobstacle', 920, 260], ['tampon', 'button', 820, 560],
]

/** Kablosuz başlangıç devresi: parça kimlikleri sabittir (denetleyici bunlara bakar). */
export function starterKiskacCircuit(): Circuit {
  let c: Circuit = { parts: [], wires: [] }
  for (const [id, type, x, y] of LAYOUT) {
    const r = addPart(c, type, x, y)
    c = { ...r.circuit, parts: r.circuit.parts.map((p) => (p.id === r.part.id ? { ...p, id } : p)) }
  }
  return c
}

/** Önerilen bağlantılar (öğretmen anahtarı). */
const WIRES: Array<[string, string]> = [
  ['pil.+', 'surucu.12V'], ['pil.-', 'surucu.GND'], ['surucu.GND', 'uno.GND'], ['surucu.5V', 'uno.5V'],
  ['motorSol.M1', 'surucu.OUT1'], ['motorSol.M2', 'surucu.OUT2'], ['motorSag.M1', 'surucu.OUT3'], ['motorSag.M2', 'surucu.OUT4'],
  ['surucu.ENA', 'uno.D5'], ['surucu.IN1', 'uno.D7'], ['surucu.IN2', 'uno.D8'], ['surucu.IN3', 'uno.D4'], ['surucu.IN4', 'uno.D2'], ['surucu.ENB', 'uno.D6'],
  ['mesafe.VCC', 'uno.5V'], ['mesafe.GND', 'uno.GND2'], ['mesafe.TRIG', 'uno.D12'], ['mesafe.ECHO', 'uno.D11'],
  ['servo.SIG', 'uno.D9'], ['servo.VCC', 'uno.5V'], ['servo.GND', 'uno.GND2'],
  ['renk.VCC', 'uno.5V'], ['renk.GND', 'uno.GND3'], ['renk.OUT', 'uno.A0'],
  ['tampon.A', 'uno.D3'], ['tampon.B', 'uno.GND'],
]
const ref = (s: string): PinRef => { const i = s.lastIndexOf('.'); return { part: s.slice(0, i), pin: s.slice(i + 1) } }

export function referenceKiskacCircuit(): Circuit {
  let c = starterKiskacCircuit()
  for (const [a, b] of WIRES) { const r = addWire(c, ref(a), ref(b)); if (r) c = r.circuit }
  return c
}

const PWM = new Set(['D3', 'D5', 'D6', 'D9', 'D10', 'D11'])
const UNO_IO = ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5']

export function analyzeKiskacWiring(circuit: Circuit | null): KitWiring {
  const c = circuit ?? starterKiskacCircuit()
  const A = analyzeCircuit(c)
  const has = (id: string) => c.parts.some((p) => p.id === id)
  const uno = c.parts.find((p) => p.type === 'uno')?.id ?? 'uno'
  const same = (a: string, b: string) => has(ref(a).part) && has(ref(b).part) && A.sameNet(ref(a), ref(b))
  const toUno = (r: string): string | null => {
    if (!has(ref(r).part)) return null
    const hits = UNO_IO.filter((pin) => A.sameNet(ref(r), { part: uno, pin }))
    return hits.length === 1 ? hits[0] : null
  }
  const v5 = (r: string) => same(r, `${uno}.5V`)
  const gnd = (r: string) => same(r, `${uno}.GND`)
  const checks: KitWiring['checks'] = []
  const chk = (id: string, ok: boolean, tr: string, en: string) => { checks.push({ id, ok, tr, en }); return ok }

  // ---- güç ----
  const power = chk('guc', same('pil.+', 'surucu.12V') && same('pil.-', 'surucu.GND'), 'Pil sürücünün 12V ve GND girişine bağlı', 'Battery connected to the driver 12V and GND')
  const common = chk('ortak-toprak', same('surucu.GND', `${uno}.GND`), 'Sürücü ile Arduino\'nun toprakları (GND) ortak', 'Driver and Arduino share ground (GND)')
  const logic = chk('arduino-guc', same('surucu.5V', `${uno}.5V`) || same('pil.+', `${uno}.VIN`), 'Arduino beslemesi var (sürücü 5V → 5V ya da pil → VIN)', 'Arduino is powered (driver 5V → 5V or battery → VIN)')
  const powered = power && common && logic

  // ---- pinler ----
  const source: Record<Role, string> = {
    ENA: 'surucu.ENA', IN1: 'surucu.IN1', IN2: 'surucu.IN2', IN3: 'surucu.IN3', IN4: 'surucu.IN4', ENB: 'surucu.ENB',
    TRIG: 'mesafe.TRIG', ECHO: 'mesafe.ECHO', SERVO: 'servo.SIG', COLOR: 'renk.OUT', BUMPER: 'tampon.A',
  }
  const pins = Object.fromEntries(KISKAC_PIN_ROLES.map((r) => [r, toUno(source[r])])) as Record<Role, string | null>
  const used = new Map<string, Role[]>()
  for (const r of KISKAC_PIN_ROLES) { const p = pins[r]; if (p) used.set(p, [...(used.get(p) ?? []), r]) }
  const clash = [...used.entries()].filter(([, rs]) => rs.length > 1)
  chk('cakisma', clash.length === 0, clash.length ? `Aynı pine iki bağlantı: ${clash.map(([p, rs]) => `${p} (${rs.join(', ')})`).join('; ')}` : 'Her pin tek bir işte kullanılıyor',
    clash.length ? `Two connections on one pin: ${clash.map(([p, rs]) => `${p} (${rs.join(', ')})`).join('; ')}` : 'Every pin has a single job')
  for (const [, rs] of clash) for (const r of rs) pins[r] = null

  // ---- motorlar ----
  const side = (m: string, a: string, b: string) => {
    const dir = same(`${m}.M1`, `surucu.${a}`) && same(`${m}.M2`, `surucu.${b}`) ? 1 : same(`${m}.M1`, `surucu.${b}`) && same(`${m}.M2`, `surucu.${a}`) ? -1 : 0
    return { wired: dir !== 0, invert: dir === -1 }
  }
  const L = side('motorSol', 'OUT1', 'OUT2'), R = side('motorSag', 'OUT3', 'OUT4')
  chk('motor-sol', L.wired, 'Sol motor OUT1/OUT2\'ye bağlı', 'Left motor on OUT1/OUT2')
  chk('motor-sag', R.wired, 'Sağ motor OUT3/OUT4\'e bağlı', 'Right motor on OUT3/OUT4')
  const control = (id: string, en: Role, a: Role, b: Role, tr: string, eng: string) => {
    const bad = !!pins[en] && !PWM.has(pins[en]!)
    return chk(id, !!pins[en] && !!pins[a] && !!pins[b] && !bad,
      bad ? `${en} bir PWM pinine (~) bağlanmalı; ${pins[en]} PWM değil` : `${tr} taraf denetimi: ${en} (PWM), ${a}, ${b} Arduino'ya bağlı`,
      bad ? `${en} must go to a PWM pin (~); ${pins[en]} is not` : `${eng} control: ${en} (PWM), ${a}, ${b} to the Arduino`)
  }
  const ctlL = control('surucu-sol', 'ENA', 'IN1', 'IN2', 'Sol', 'Left')
  const ctlR = control('surucu-sag', 'ENB', 'IN3', 'IN4', 'Sağ', 'Right')
  const okL = powered && L.wired && ctlL, okR = powered && R.wired && ctlR

  // ---- sensörler ve kıskaç ----
  const sensors: string[] = []
  if (chk('mesafe', v5('mesafe.VCC') && gnd('mesafe.GND') && !!pins.TRIG && !!pins.ECHO, 'Mesafe sensörü: VCC 5V, GND, TRIG ve ECHO dijital pinlerde', 'Distance sensor: VCC 5V, GND, TRIG and ECHO on digital pins')) sensors.push('distance')
  if (chk('servo', v5('servo.VCC') && gnd('servo.GND') && !!pins.SERVO, 'Kıskaç servosu: kırmızı 5V, kahverengi GND, turuncu sinyal bir pine', 'Gripper servo: red 5V, brown GND, orange signal to a pin') && powered) sensors.push('gripper')
  if (chk('renk', v5('renk.VCC') && gnd('renk.GND') && !!pins.COLOR && /^A[0-5]$/.test(pins.COLOR), 'Renk sensörü (isteğe bağlı): VCC 5V, GND, OUT analog pine (A0-A5)', 'Colour sensor (optional): VCC 5V, GND, OUT to an analog pin (A0-A5)')) sensors.push('color')
  if (chk('tampon', !!pins.BUMPER && gnd('tampon.B'), 'Tampon anahtarı: bir uç pine, öteki GND\'ye', 'Bumper switch: one side to a pin, the other to GND')) sensors.push('force')

  return { pins, sensors, driveOk: okL && okR, checks, invertL: L.invert, invertR: R.invert, deadL: !okL, deadR: !okR }
}

/** Kablolamaya göre profil. 'color' burada kıskacın içindeki sensördür (zemin rengi okuyan sensör yoktur). */
export function kiskacProfile(w: KitWiring): RobotProfile {
  return {
    ...ROBOT_PROFILES.kiskac,
    title: 'Senin kıskaçlı robotun',
    sensors: (['distance', 'gripper', 'force'] as const).filter((s) => w.sensors.includes(s)),
    noHeldColor: !w.sensors.includes('color'),
    invertL: !!w.invertL, invertR: !!w.invertR,
    deadL: !!w.deadL, deadR: !!w.deadR,
  }
}
