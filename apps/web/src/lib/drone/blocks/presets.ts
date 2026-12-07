// Hazır blok programları: önce izle, sonra değiştir. Her biri Blockly JSON'u; Python karşılığı python.ts'den çıkar.
import type { BlockJson, ProgramState } from './types'
import type { Sample } from '../pyodide/bridge'

type Bi = { tr: string; en: string }
export interface Preset {
  id: string
  title: Bi
  hint: Bi
  /** tasks.ts görev kimliği: varsa çalıştırma sonrası değerlendirici adımları işaretler. */
  taskId?: string
  /** Görev yoksa sahnede gösterilecek hedefler (ENU, m). */
  markers?: Array<[number, number, number]>
  state: ProgramState
}

// ---- küçük kurucular ----
const n = (v: number) => ({ shadow: { type: 'math_number', fields: { NUM: v } } })
const v = (id: string) => ({ block: { type: 'variables_get', fields: { VAR: { id } } } })
type Arg = number | { v: string }
const inp = (name: string, a: Arg) => ({ [name]: typeof a === 'number' ? n(a) : v(a.v) })
const chain = (blocks: BlockJson[]): BlockJson => {
  for (let i = blocks.length - 2; i >= 0; i--) blocks[i].next = { block: blocks[i + 1] }
  return blocks[0]
}
const takeoff = (m: Arg): BlockJson => ({ type: 'drone_takeoff', inputs: inp('M', m) })
const land = (): BlockJson => ({ type: 'drone_land' })
const forward = (m: Arg): BlockJson => ({ type: 'drone_forward', inputs: inp('M', m) })
const up = (m: Arg): BlockJson => ({ type: 'drone_up', inputs: inp('M', m) })
const wait = (s: number): BlockJson => ({ type: 'drone_wait', inputs: inp('S', s) })
const turn = (dir: 'LEFT' | 'RIGHT', deg: number): BlockJson => ({ type: 'drone_turn', fields: { DIR: dir }, inputs: inp('DEG', deg) })
const repeat = (times: number, body: BlockJson[]): BlockJson => ({ type: 'controls_repeat_ext', inputs: { ...inp('TIMES', times), DO: { block: chain(body) } } })
const setVar = (id: string, value: number): BlockJson => ({ type: 'variables_set', fields: { VAR: { id } }, inputs: { VALUE: n(value) } })
const print = (e: BlockJson): BlockJson => ({ type: 'text_print', inputs: { TEXT: { block: e } } })
const program = (blocks: BlockJson[], variables: ProgramState['variables'] = []): ProgramState => ({
  blocks: { languageVersion: 0, blocks: [{ ...chain(blocks), x: 24, y: 24 }] }, variables,
})

/** "Kapıdan geç": kapı Y yönünde 4 m'de, 1,5 m yükseklikte (ENU, m). */
export const GATE = { x: 0, y: 4, z: 1.5, tol: 0.35 }

export const PRESETS: Preset[] = [
  {
    id: 'ilk-kalkis',
    title: { tr: 'İlk kalkış', en: 'First takeoff' },
    hint: { tr: 'Kalk, 5 saniye havada kal, irtifayı yazdır, in.', en: 'Take off, hover for 5 seconds, print the altitude, land.' },
    taskId: 'hover',
    state: program([takeoff(1), wait(5), print({ type: 'drone_altitude' }), land()]),
  },
  {
    id: 'kare',
    title: { tr: 'Kare çiz', en: 'Draw a square' },
    hint: { tr: 'Doğuya dön, sonra 4 kez: ileri git, sola dön. Kenar uzunluğu bir değişken: değiştir!', en: 'Face east, then 4 times: fly forward, turn left. The side length is a variable: change it!' },
    taskId: 'square',
    state: program([setVar('kenar', 2), takeoff(1), turn('RIGHT', 90), repeat(4, [forward({ v: 'kenar' }), turn('LEFT', 90)]), land()], [{ name: 'kenar', id: 'kenar' }]),
  },
  {
    id: 'ucgen',
    title: { tr: 'Üçgen', en: 'Triangle' },
    hint: { tr: 'Eşkenar üçgen: 3 kez ileri git ve 120 derece dön.', en: 'Equilateral triangle: 3 times fly forward and turn 120 degrees.' },
    markers: [[0, 0, 1]],
    state: program([takeoff(1), repeat(3, [forward(2), turn('LEFT', 120)]), land()]),
  },
  {
    id: 'merdiven',
    title: { tr: 'Merdiven', en: 'Staircase' },
    hint: { tr: 'Her adımda 1 m ileri, 0,5 m yukarı. Basamak sayısını değiştir.', en: 'Each step: 1 m forward, 0.5 m up. Change the number of steps.' },
    markers: [[0, 4, 2.5]],
    state: program([takeoff(0.5), repeat(4, [forward(1), up(0.5)]), wait(1), land()]),
  },
  {
    id: 'kapi',
    title: { tr: 'Kapıdan geç', en: 'Fly through the gate' },
    hint: { tr: 'Kapı 4 m ileride, 1,5 m yüksekte. Önce yüksel, sonra kapıdan geç.', en: 'The gate is 4 m ahead at 1.5 m height. Climb first, then fly through.' },
    markers: [[GATE.x, GATE.y, GATE.z]],
    state: program([takeoff(1), up(0.5), forward(6), land()]),
  },
]
export const presetById = (id: string) => PRESETS.find((p) => p.id === id)

export interface GateReport { passed: boolean; minDist: number; crossed: boolean }
/** Kapı düzlemini (y = GATE.y) kesen noktanın kapı merkezine uzaklığı. */
export function gateReport(t: Sample[]): GateReport {
  let best = Infinity, crossed = false
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1], b = t[i]
    if ((a.y - GATE.y) * (b.y - GATE.y) <= 0 && a.y !== b.y) {
      const k = (GATE.y - a.y) / (b.y - a.y)
      const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k
      crossed = true
      best = Math.min(best, Math.hypot(x - GATE.x, z - GATE.z))
    }
  }
  return { passed: crossed && best <= GATE.tol, minDist: best, crossed }
}
