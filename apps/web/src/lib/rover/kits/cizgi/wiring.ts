// Çizgi izleyen robotun kablolaması: devre tuvalinden pin haritası, kontrol listesi ve simülasyona yansıyan hatalar.
import { analyzeCircuit } from '@ask/sim'
import type { Circuit, PartType, PinRef } from '@/lib/lab/contract'
import { addPart, addWire } from '@/lib/lab/ops'
import { ROBOT_PROFILES, type RobotProfile, type RobotSensor } from '@/lib/mikro/robot'
import type { KitWiring } from '../../kit'

export const PIN_ROLES = ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB', 'LINE_L', 'LINE_R', 'BUZZER', 'LED'] as const
type Role = (typeof PIN_ROLES)[number]
export const DEFAULT_PINS: Record<Role, string | null> = {
  ENA: 'D5', IN1: 'D7', IN2: 'D8', IN3: 'D4', IN4: 'D2', ENB: 'D6', LINE_L: 'A0', LINE_R: 'A1', BUZZER: 'D10', LED: 'D13',
}

const LAYOUT: Array<[string, PartType, number, number]> = [
  ['uno', 'uno', 470, 250],
  ['surucu', 'l298n', 170, 250],
  ['pil', 'battery', 30, 470],
  ['motorSol', 'dcmotor', 20, 60], ['motorSag', 'dcmotor', 20, 600],
  ['cizgiSol', 'irobstacle', 860, 200], ['cizgiSag', 'irobstacle', 860, 330],
  ['buzzer', 'buzzer', 340, 640], ['led', 'led', 470, 660], ['dirLed', 'resistor', 560, 680],
]

const WIRES: Array<[string, string]> = [
  ['pil.+', 'surucu.12V'], ['pil.-', 'surucu.GND'], ['surucu.GND', 'uno.GND'], ['surucu.5V', 'uno.5V'],
  ['motorSol.M1', 'surucu.OUT1'], ['motorSol.M2', 'surucu.OUT2'], ['motorSag.M1', 'surucu.OUT3'], ['motorSag.M2', 'surucu.OUT4'],
  ['surucu.ENA', 'uno.D5'], ['surucu.IN1', 'uno.D7'], ['surucu.IN2', 'uno.D8'], ['surucu.IN3', 'uno.D4'], ['surucu.IN4', 'uno.D2'], ['surucu.ENB', 'uno.D6'],
  ['cizgiSol.VCC', 'uno.5V'], ['cizgiSol.GND', 'uno.GND2'], ['cizgiSol.OUT', 'uno.A0'],
  ['cizgiSag.VCC', 'uno.5V'], ['cizgiSag.GND', 'uno.GND3'], ['cizgiSag.OUT', 'uno.A1'],
  ['buzzer.+', 'uno.D10'], ['buzzer.-', 'uno.GND'],
  ['led.A', 'dirLed.1'], ['dirLed.2', 'uno.D13'], ['led.K', 'uno.GND'],
]

const ref = (s: string): PinRef => { const i = s.lastIndexOf('.'); return { part: s.slice(0, i), pin: s.slice(i + 1) } }
const PWM = new Set(['D3', 'D5', 'D6', 'D9', 'D10', 'D11'])
const UNO_IO = ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5']

/** Kablosuz başlangıç devresi: parça kimlikleri sabittir (denetleyici bunlara bakar). */
export function starterCircuit(): Circuit {
  let c: Circuit = { parts: [], wires: [] }
  for (const [id, type, x, y] of LAYOUT) {
    const r = addPart(c, type, x, y)
    c = { ...r.circuit, parts: r.circuit.parts.map((p) => (p.id === r.part.id ? { ...p, id } : p)) }
  }
  return c
}

export function referenceCircuit(): Circuit {
  let c = starterCircuit()
  for (const [a, b] of WIRES) { const r = addWire(c, ref(a), ref(b)); if (r) c = r.circuit }
  return c
}

export function analyzeWiring(circuit: Circuit | null): KitWiring {
  const c = circuit ?? starterCircuit()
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
  const checks: KitWiring['checks'] = []
  const chk = (id: string, ok: boolean, tr: string, en: string) => { checks.push({ id, ok, tr, en }); return ok }

  const power = chk('guc', same('pil.+', 'surucu.12V') && same('pil.-', 'surucu.GND'), 'Pil sürücünün 12V ve GND girişine bağlı', 'Battery connected to the driver 12V and GND')
  const common = chk('ortak-toprak', same('surucu.GND', `${uno}.GND`), 'Sürücü ile Arduino\'nun toprakları (GND) ortak', 'Driver and Arduino share ground (GND)')
  const logic = chk('arduino-guc', same('surucu.5V', `${uno}.5V`) || same('pil.+', `${uno}.VIN`), 'Arduino beslemesi var (sürücü 5V → 5V ya da pil → VIN)', 'Arduino is powered (driver 5V → 5V or battery → VIN)')

  const pins = Object.fromEntries(PIN_ROLES.map((r) => [r, null])) as Record<Role, string | null>
  const role = (r: Role, from: string, via?: PartType[]) => { pins[r] = toUno(from, via) }
  role('ENA', 'surucu.ENA'); role('IN1', 'surucu.IN1'); role('IN2', 'surucu.IN2')
  role('IN3', 'surucu.IN3'); role('IN4', 'surucu.IN4'); role('ENB', 'surucu.ENB')
  role('LINE_L', 'cizgiSol.OUT'); role('LINE_R', 'cizgiSag.OUT'); role('BUZZER', 'buzzer.+'); role('LED', 'led.A', ['resistor'])

  // aynı Uno pinine iki rol: ikisi de geçersiz
  const used = new Map<string, Role[]>()
  for (const r of PIN_ROLES) { const p = pins[r]; if (p) used.set(p, [...(used.get(p) ?? []), r]) }
  const clash = [...used.entries()].filter(([, rs]) => rs.length > 1)
  const list = clash.map(([p, rs]) => `${p} (${rs.join(', ')})`).join('; ')
  chk('cakisma', clash.length === 0, clash.length ? `Aynı pine iki bağlantı: ${list}` : 'Her pin tek bir işte kullanılıyor',
    clash.length ? `Two connections on one pin: ${list}` : 'Every pin has a single job')
  for (const [, rs] of clash) for (const r of rs) pins[r] = null

  const dir = (m: string, a: string, b: string) => (same(`${m}.M1`, `surucu.${a}`) && same(`${m}.M2`, `surucu.${b}`) ? 1 : same(`${m}.M1`, `surucu.${b}`) && same(`${m}.M2`, `surucu.${a}`) ? -1 : 0)
  const L = dir('motorSol', 'OUT1', 'OUT2'), R = dir('motorSag', 'OUT3', 'OUT4')
  const mL = chk('motor-sol', L !== 0, 'Sol motor OUT1/OUT2\'ye bağlı', 'Left motor on OUT1/OUT2')
  const mR = chk('motor-sag', R !== 0, 'Sağ motor OUT3/OUT4\'e bağlı', 'Right motor on OUT3/OUT4')
  const ctl = (id: string, en: Role, a: Role, b: Role, tr: string, eng: string) => {
    const bad = !!pins[en] && !PWM.has(pins[en]!)
    return chk(id, !!pins[en] && !!pins[a] && !!pins[b] && !bad,
      bad ? `${en} bir PWM pinine (~) bağlanmalı; ${pins[en]} PWM değil` : `${tr} taraf denetimi: ${en} (PWM), ${a}, ${b} Arduino'ya bağlı`,
      bad ? `${en} must go to a PWM pin (~); ${pins[en]} is not` : `${eng} control: ${en} (PWM), ${a}, ${b} to the Arduino`)
  }
  const cL = ctl('surucu-sol', 'ENA', 'IN1', 'IN2', 'Sol', 'Left')
  const cR = ctl('surucu-sag', 'ENB', 'IN3', 'IN4', 'Sağ', 'Right')
  const powered = power && common && logic

  const sensors: RobotSensor[] = []
  const line = (s: string) => v5(`${s}.VCC`) && gnd(`${s}.GND`)
  if (chk('cizgi', line('cizgiSol') && line('cizgiSag') && !!pins.LINE_L && !!pins.LINE_R, 'İki çizgi sensörü: VCC, GND ve OUT bir pine', 'Both line sensors: VCC, GND and OUT to a pin')) sensors.push('line')
  if (chk('buzzer', !!pins.BUZZER && gnd('buzzer.-'), 'Buzzer: + bir pine, - GND\'ye', 'Buzzer: + to a pin, - to GND')) sensors.push('buzzer')
  chk('led', !!pins.LED && gnd('led.K'), 'LED: dirençle bir pine, kısa bacak (K) GND\'ye', 'LED: through a resistor to a pin, short leg (K) to GND')

  return { pins, invertL: L === -1, invertR: R === -1, sensors, driveOk: powered && mL && mR && cL && cR, checks }
}

/** Gezgin gövdesinden türetilir: bağlı olmayan sensör yok, motor hataları sürüşe yansır. */
export function profile(w: KitWiring): RobotProfile {
  const ok = (id: string) => w.checks.find((c) => c.id === id)?.ok ?? false
  const powered = ok('guc') && ok('ortak-toprak') && ok('arduino-guc')
  return {
    ...ROBOT_PROFILES.gezgin,
    title: 'Senin çizgi robotun',
    sensors: w.sensors as RobotSensor[],
    invertL: w.invertL === true, invertR: w.invertR === true,
    deadL: !(powered && ok('motor-sol') && ok('surucu-sol')),
    deadR: !(powered && ok('motor-sag') && ok('surucu-sag')),
  }
}
