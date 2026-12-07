// Drone blokları: Blockly blok tanımları (JSON), araç kutusu ve renkler. Blockly'ye bağımlılık yok (saf veri), testlenebilir.
import type { Lang } from './types'

/** Kategori renkleri (okunaklı, yeterince koyu: beyaz yazı üstünde AA). */
export const COLOURS = { fly: '#1f78d1', move: '#0f8a6a', turn: '#a15cd6', time: '#c27a00', loop: '#d1561f', logic: '#3e6fd9', math: '#5b4bd6', sense: '#0c7f94', vars: '#b13a6b' } as const

export const CUSTOM_BLOCKS = ['drone_takeoff', 'drone_land', 'drone_forward', 'drone_back', 'drone_left', 'drone_right', 'drone_up', 'drone_down', 'drone_turn', 'drone_wait', 'drone_altitude', 'drone_position'] as const

type Json = Record<string, unknown>

const MSG = {
  tr: {
    takeoff: 'kalk %1 m', land: 'in', forward: 'ileri git %1 m', back: 'geri git %1 m', left: 'sola git %1 m', right: 'sağa git %1 m', up: 'yüksel %1 m', down: 'alçal %1 m',
    turn: '%1 dön %2 derece', turnR: 'sağa', turnL: 'sola', wait: 'bekle %1 sn', alt: 'irtifa (m)', pos: 'konum %1 (m)',
    posX: 'x (doğu)', posY: 'y (kuzey)',
    tip: {
      takeoff: 'Drone yerden belirtilen irtifaya kalkar.', land: 'Drone yavaşça iner ve motorlar durur.', move: 'Drone, baktığı yöne göre bu kadar metre gider.', up: 'Drone dikey olarak hareket eder.',
      turn: 'Drone’un burnu (gövdesi) döner; sonraki "ileri git" bloğu yeni yöne gider.', wait: 'Drone olduğu yerde bu kadar saniye bekler.', alt: 'Drone’un şu anki yüksekliği, metre.', pos: 'Drone’un yatay konumu, metre.',
    },
    cat: { fly: 'Uçuş', move: 'Hareket', time: 'Zaman', loop: 'Tekrar', logic: 'Eğer', math: 'Sayı', sense: 'Okuyucu', vars: 'Değişken' },
  },
  en: {
    takeoff: 'take off %1 m', land: 'land', forward: 'fly forward %1 m', back: 'fly back %1 m', left: 'fly left %1 m', right: 'fly right %1 m', up: 'climb %1 m', down: 'descend %1 m',
    turn: 'turn %1 %2 degrees', turnR: 'right', turnL: 'left', wait: 'wait %1 s', alt: 'altitude (m)', pos: 'position %1 (m)',
    posX: 'x (east)', posY: 'y (north)',
    tip: {
      takeoff: 'The drone climbs from the ground to this altitude.', land: 'The drone lands gently and the motors stop.', move: 'The drone flies this many metres relative to where it is facing.', up: 'The drone moves vertically.',
      turn: 'The drone’s nose (body) rotates; the next "fly forward" goes in the new direction.', wait: 'The drone hovers in place for this many seconds.', alt: 'The drone’s current height, metres.', pos: 'The drone’s horizontal position, metres.',
    },
    cat: { fly: 'Flight', move: 'Move', time: 'Time', loop: 'Repeat', logic: 'If', math: 'Numbers', sense: 'Readers', vars: 'Variables' },
  },
} as const

const numIn = (name: string) => ({ type: 'input_value', name, check: 'Number' })

export function blockDefs(lang: Lang): Json[] {
  const m = MSG[lang]
  const stmt = (type: string, message0: string, colour: string, tooltip: string, args: Json[] = []): Json => ({
    type, message0, args0: args, previousStatement: null, nextStatement: null, colour, tooltip, inputsInline: true,
  })
  const mv = (type: string, message: string) => stmt(type, message, COLOURS.move, m.tip.move, [numIn('M')])
  return [
    stmt('drone_takeoff', m.takeoff, COLOURS.fly, m.tip.takeoff, [numIn('M')]),
    { type: 'drone_land', message0: m.land, previousStatement: null, nextStatement: null, colour: COLOURS.fly, tooltip: m.tip.land },
    mv('drone_forward', m.forward), mv('drone_back', m.back), mv('drone_left', m.left), mv('drone_right', m.right),
    stmt('drone_up', m.up, COLOURS.move, m.tip.up, [numIn('M')]), stmt('drone_down', m.down, COLOURS.move, m.tip.up, [numIn('M')]),
    stmt('drone_turn', m.turn, COLOURS.turn, m.tip.turn, [{ type: 'field_dropdown', name: 'DIR', options: [[m.turnR, 'RIGHT'], [m.turnL, 'LEFT']] }, numIn('DEG')]),
    stmt('drone_wait', m.wait, COLOURS.time, m.tip.wait, [numIn('S')]),
    { type: 'drone_altitude', message0: m.alt, output: 'Number', colour: COLOURS.sense, tooltip: m.tip.alt },
    { type: 'drone_position', message0: m.pos, args0: [{ type: 'field_dropdown', name: 'AXIS', options: [[m.posX, 'X'], [m.posY, 'Y']] }], output: 'Number', colour: COLOURS.sense, tooltip: m.tip.pos },
  ]
}

const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } })
const blk = (type: string, inputs?: Record<string, unknown>, extra?: Json) => ({ kind: 'block', type, ...(inputs ? { inputs } : {}), ...extra })

/** Araç kutusu: kategori başına renkli bloklar. Değişkenler dinamik kategori (VARIABLE). */
export function toolbox(lang: Lang): Json {
  const m = MSG[lang]
  const cat = (name: string, colour: string, contents: unknown[], extra: Json = {}) => ({ kind: 'category', name, colour, contents, ...extra })
  return {
    kind: 'categoryToolbox',
    contents: [
      cat(m.cat.fly, COLOURS.fly, [blk('drone_takeoff', { M: num(1) }), blk('drone_land')]),
      cat(m.cat.move, COLOURS.move, [
        blk('drone_forward', { M: num(1) }), blk('drone_back', { M: num(1) }), blk('drone_left', { M: num(1) }), blk('drone_right', { M: num(1) }),
        blk('drone_up', { M: num(0.5) }), blk('drone_down', { M: num(0.5) }), blk('drone_turn', { DEG: num(90) }),
      ]),
      cat(m.cat.time, COLOURS.time, [blk('drone_wait', { S: num(2) }), blk('text_print', { TEXT: { shadow: { type: 'text', fields: { TEXT: lang === 'en' ? 'hello' : 'merhaba' } } } })]),
      cat(m.cat.loop, COLOURS.loop, [blk('controls_repeat_ext', { TIMES: num(4) }), blk('controls_whileUntil')]),
      cat(m.cat.logic, COLOURS.logic, [blk('controls_if'), blk('controls_if', undefined, { extraState: { hasElse: true } }), blk('logic_compare', { A: num(0), B: num(0) }), blk('logic_operation'), blk('logic_negate'), blk('logic_boolean')]),
      cat(m.cat.math, COLOURS.math, [blk('math_number'), blk('math_arithmetic', { A: num(1), B: num(1) })]),
      cat(m.cat.sense, COLOURS.sense, [blk('drone_altitude'), blk('drone_position', undefined, { fields: { AXIS: 'X' } }), blk('drone_position', undefined, { fields: { AXIS: 'Y' } })]),
      cat(m.cat.vars, COLOURS.vars, [], { custom: 'VARIABLE' }),
    ],
  }
}
