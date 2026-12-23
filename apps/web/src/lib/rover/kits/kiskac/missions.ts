// Kıskaçlı robot görevleri: taşı, renge göre ayıkla, engelin arkasına teslim et. Sahne tohumdan kişiye özel üretilir
// (aynı tohum → aynı sahne). Simülasyon düzlemsel olduğundan küp üst üste konamaz (bu yüzden "kule" görevi yok).
import { rectWalls } from '@/lib/arena/geometry'
import { usesBlocks, type GoalCtx, type MikroGoal } from '@/lib/mikro/goals'
import { b, cmp, ifThen, onStart, project, repeat, whileLoop } from '@/lib/mikro/program'
import type { DriveBase, FloorColor, RobotScene } from '@/lib/mikro/robot'
import { distance, grip, heldIs, motors, move, stopMotors, turn } from '@/lib/mikro/robot-missions'
import type { PBlock } from '@/lib/mikro/types'
import { kitRng, type KitMission, type KitTask, type TaskLevel, type Text } from '../../kit'

export const KISKAC_KINDS = ['tasi', 'ayikla', 'teslim'] as const
type Kind = (typeof KISKAC_KINDS)[number]
export const KISKAC_TITLES: Record<Kind, Text> = {
  tasi: { tr: 'Küpü hedefe taşı', en: 'Carry the cube to the target' },
  ayikla: { tr: 'Renge göre ayıkla', en: 'Sort by colour' },
  teslim: { tr: 'Engelin arkasına teslimat', en: 'Delivery behind the barrier' },
}
const PRACTICE_SEEDS: Record<Kind, number> = { tasi: 111, ayikla: 222, teslim: 333 }

const BASE = ['mk_on_start', 'mk_forever', 'mk_pause', 'mk_show_number', 'mk_show_icon', 'mk_clear', 'mk_play_note', 'rb_stop', 'rb_speed', 'rb_motors', 'rb_move', 'rb_turn',
  'rb_distance', 'rb_grip', 'rb_holding', 'rb_held_is', 'rb_pressed',
  'controls_if', 'controls_whileUntil', 'controls_repeat_ext', 'controls_for', 'logic_compare', 'logic_operation', 'logic_negate', 'logic_boolean',
  'math_number', 'math_arithmetic', 'variables_get', 'variables_set', 'math_change', 'procedures_defnoreturn', 'procedures_callnoreturn']

const robotOf = (c: GoalCtx): DriveBase | null => c.sim?.robot ?? null
const goal = (id: string, text: string, check: (r: DriveBase) => boolean, hint?: string): MikroGoal =>
  ({ id, text, hint, check: (c) => { const r = robotOf(c); return !!r && check(r) } })
const box = (id: string, title: string, w: number, h: number, o: Partial<RobotScene>): RobotScene => ({
  id, title, width: w, height: h, walls: rectWalls(0, 0, w, h), lines: [], patches: [], zones: [], pose: { x: 0.25, y: h / 2, theta: 0 }, ...o,
})
const on = (r: DriveBase, id: string, color: FloorColor) => r.held !== id && r.objectFloor(id) === color
const away = (r: DriveBase, id: string) => Math.hypot(r.x - r.object(id)!.x, r.y - r.object(id)!.y) > 0.13
/** Küpe yanaş (3 cm kala) ve tut. */
const fetch = (): PBlock[] => [motors(30, 30), whileLoop(cmp('GT', distance(), 3), []), stopMotors(), grip('close')]
const r2 = (v: number) => Math.round(v * 100) / 100
/** 5 cm adımlarla rastgele uzunluk. */
const step5 = (R: ReturnType<typeof kitRng>, lo: number, hi: number) => R.int(lo / 5, hi / 5) * 5

type Side = 'left' | 'right'
const other = (s: Side): Side => (s === 'left' ? 'right' : 'left')
const sign = (s: Side) => (s === 'left' ? 1 : -1)
const SIDE_TR: Record<Side, string> = { left: 'sola', right: 'sağa' }
const COLORS = [['kirmizi', 'kırmızı', 'red'], ['mavi', 'mavi', 'blue'], ['yesil', 'yeşil', 'green']] as const

interface Def { info: KitMission['info']; intro: Text; goals: MikroGoal[]; en: Record<string, { text: string; hint?: string }>; scene: () => RobotScene; runMs: number; solution: PBlock[] }

// =====================================================================
// 1) Küpü taşı
// =====================================================================
function tasi(t: KitTask): Def {
  const R = kitRng(t.seed)
  const W = 2, H = 1.6, y0 = H / 2
  const lise = t.level === 'lise'
  const cube = r2(R.range(0.65, 0.95))
  const side: Side = R.next() < 0.5 ? 'left' : 'right'
  const D = step5(R, 25, 45)
  const E = lise ? step5(R, 20, 40) : 0
  const [color, colorTr, colorEn] = COLORS[R.int(0, 2)]
  // küp tutulduğunda robot küpün yaklaşık 11 cm gerisinde, küp robot merkezinin 10 cm önündedir
  const rx = cube - 0.11
  const tx = lise ? rx + E / 100 + 0.1 : rx
  const ty = y0 + sign(side) * (D / 100 + (lise ? 0 : 0.1))
  const whereTr = lise ? `${SIDE_TR[side]} ${D} cm, sonra ileri ${E} cm` : `${SIDE_TR[side]} ${D} cm`
  const whereEn = lise ? `${D} cm to the ${side}, then ${E} cm forward` : `${D} cm to the ${side}`
  return {
    info: { taraf: SIDE_TR[side], yana: D, ...(lise ? { ileri: E } : {}) },
    intro: {
      tr: `Robotun önünde bir ${colorTr} küp var. Mesafe sensörüyle küpe yanaş, kıskaçla tut ve sarı teslim alanına götür: ${whereTr}. Küpü bırak, en az 15 cm geri çekil ve dur.`,
      en: `There is a ${colorEn} cube ahead. Approach it with the distance sensor, grab it and take it to the yellow area: ${whereEn}. Release it, back off at least 15 cm and stop.`,
    },
    scene: () => box('kiskac-tasi', KISKAC_TITLES.tasi.tr, W, H, {
      patches: [{ x1: r2(tx - 0.11), y1: r2(ty - 0.09), x2: r2(tx + 0.11), y2: r2(ty + 0.09), color: 'sari' }],
      objects: [{ id: 'kup', x: cube, y: y0, color }],
    }),
    runMs: 30000,
    goals: [
      usesBlocks('kiskac', 'Kıskaç ve mesafe bloklarını kullan', ['rb_grip', 'rb_distance']),
      goal('tasi', 'Küpü sarı alana bırak', (r) => on(r, 'kup', 'sari'), `Mesafe 3 cm'nin altına inene kadar git, kıskacı kapat, ${SIDE_TR[side]} 90 dön, ${D} cm git${lise ? `, ters yöne 90 dön, ${E} cm git` : ''}, kıskacı aç.`),
      goal('geri', 'Küpten geri çekil ve çarpmadan dur', (r) => on(r, 'kup', 'sari') && away(r, 'kup') && r.stopped && r.collisions === 0),
    ],
    en: {
      kiskac: { text: 'Use the gripper and distance blocks' },
      tasi: { text: 'Drop the cube on the yellow area', hint: `Drive until the distance is under 3 cm, close the gripper, turn ${side} 90, drive ${D} cm${lise ? `, turn back 90, drive ${E} cm` : ''}, open the gripper.` },
      geri: { text: 'Back away from the cube and stop without crashing' },
    },
    solution: [...fetch(), turn(90, side), move(D), ...(lise ? [turn(90, other(side)), move(E)] : []), grip('open'), move(15, 'back')],
  }
}

// =====================================================================
// 2) Renge göre ayıkla
// =====================================================================
function ayikla(t: KitTask): Def {
  const R = kitRng(t.seed)
  const n = t.level === 'lise' ? 3 : 2
  const W = 2.2, H = 1.6, y0 = H / 2
  const redSide: Side = R.next() < 0.5 ? 'left' : 'right'
  const blueSide = other(redSide)
  const D = step5(R, 30, 40)
  const colors: Array<'kirmizi' | 'mavi'> = Array.from({ length: n }, () => (R.next() < 0.5 ? 'kirmizi' : 'mavi'))
  // her renkten en az bir küp olsun
  if (colors.every((c) => c === colors[0])) colors[R.int(0, n - 1)] = colors[0] === 'kirmizi' ? 'mavi' : 'kirmizi'
  let x = r2(R.range(0.55, 0.65))
  const cubes = colors.map((color, i) => {
    if (i) x = r2(x + R.range(0.4, 0.5))
    return { id: `k${i + 1}`, x, y: y0, color }
  })
  const strip = (side: Side, color: FloorColor) => {
    const cy = y0 + sign(side) * (D / 100 + 0.1)
    return { x1: 0.25, y1: r2(cy - 0.1), x2: W - 0.25, y2: r2(cy + 0.1), color }
  }
  const sort = (s: Side): PBlock[] => [turn(90, s), move(D), grip('open'), move(D, 'back'), turn(90, other(s))]
  return {
    info: { kup: n, kirmizi: SIDE_TR[redSide], mavi: SIDE_TR[blueSide], yana: D },
    intro: {
      tr: `Robotun önünde ${n} küp diziliyor. Her birini tut, rengini kıskaçtaki sensörle oku ve kendi şeridine götür: kırmızı küpler ${SIDE_TR[redSide]}, mavi küpler ${SIDE_TR[blueSide]} (${D} cm). Sonra aynı hizaya geri dön ve sıradakine git.`,
      en: `${n} cubes are lined up ahead. Grab each, read its colour with the gripper sensor and take it to its strip: red cubes to the ${redSide}, blue cubes to the ${blueSide} (${D} cm). Come back to the line and fetch the next one.`,
    },
    scene: () => box('kiskac-ayikla', KISKAC_TITLES.ayikla.tr, W, H, { patches: [strip(redSide, 'kirmizi'), strip(blueSide, 'mavi')], objects: cubes }),
    runMs: n * 20000,
    goals: [
      usesBlocks('karar', '"tutulan küp ... mi?" ve "eğer" ile karar ver', ['rb_held_is', 'controls_if']),
      ...cubes.map((c, i) => goal(c.id, `${i + 1}. küp kendi renk şeridinde`, (r) => on(r, c.id, c.color),
        `${n} kez tekrarla: küpe yanaş, tut; kırmızıysa ${SIDE_TR[redSide]}, değilse ${SIDE_TR[blueSide]} 90 dön; ${D} cm git, bırak, ${D} cm geri gel ve ters yöne dön.`)),
      goal('temiz', 'Hepsini ayıkla, hiçbir yere çarpmadan dur', (r) => r.stopped && r.collisions === 0 && cubes.every((c) => on(r, c.id, c.color))),
    ],
    en: {
      karar: { text: 'Decide with "held cube is ... ?" and "if"' },
      ...Object.fromEntries(cubes.map((c, i) => [c.id, { text: `Cube ${i + 1} is on its colour strip`, hint: `Repeat ${n} times: approach, grab; if red turn ${redSide}, else turn ${blueSide}; drive ${D}, open, back ${D} and turn back.` }])),
      temiz: { text: 'Sort them all and stop without crashing' },
    },
    solution: [repeat(n, [...fetch(), ifThen(heldIs('kirmizi'), sort(redSide), sort(blueSide))])],
  }
}

// =====================================================================
// 3) Engelin arkasına teslimat
// =====================================================================
function teslim(t: KitTask): Def {
  const R = kitRng(t.seed)
  const W = 2, H = 1.5, y0 = H / 2
  const lise = t.level === 'lise'
  const cube = r2(R.range(0.6, 0.75))
  const side: Side = R.next() < 0.5 ? 'left' : 'right'
  const s = sign(side)
  const wallX = r2(cube + R.range(0.2, 0.3))
  // bariyer robotun hizasından dolaşılacak tarafa doğru bu kadar taşar (cm)
  const over = R.int(10, lise ? 20 : 15)
  const D = Math.ceil((over + 15) / 5) * 5
  const rx = cube - 0.11
  const E = Math.ceil(((wallX - rx) * 100 + 20) / 5) * 5
  const tx = rx + E / 100
  const ty = y0 - s * 0.1
  const barrier = rectWalls(wallX, s > 0 ? 0 : y0 - over / 100, wallX + 0.04, s > 0 ? y0 + over / 100 : H)
  const back: PBlock[] = lise ? [move(D, 'back'), turn(90, other(side)), move(E)] : [move(15, 'back')]
  return {
    info: { taraf: SIDE_TR[side], tasma: over, yana: D, ileri: E },
    intro: {
      tr: `Küpün arkasında bir bariyer var; bariyer robotun hizasından ${SIDE_TR[side]} doğru ${over} cm taşıyor. Küpü tut, bariyerin çevresinden dolaş (${SIDE_TR[side]} ${D} cm, ileri ${E} cm, sonra geri hizaya ${D} cm) ve sarı alana bırak.${lise ? ' Sonra aynı yoldan bariyerin önündeki tarafa geri dön.' : ''} Hiçbir yere çarpma.`,
      en: `There is a barrier behind the cube; it sticks out ${over} cm to the ${side} of the robot's line. Grab the cube, go around (${D} cm ${side}, ${E} cm forward, then ${D} cm back to the line) and drop it on the yellow area.${lise ? ' Then return to the near side of the barrier.' : ''} Do not hit anything.`,
    },
    scene: () => box('kiskac-teslim', KISKAC_TITLES.teslim.tr, W, H, {
      walls: [...rectWalls(0, 0, W, H), ...barrier],
      patches: [{ x1: r2(tx - 0.11), y1: r2(ty - 0.09), x2: r2(tx + 0.11), y2: r2(ty + 0.09), color: 'sari' }],
      objects: [{ id: 'kup', x: cube, y: y0, color: 'mavi' }],
    }),
    runMs: 60000,
    goals: [
      usesBlocks('kiskac', 'Kıskaç bloğunu kullan', ['rb_grip']),
      goal('teslim', 'Küpü bariyerin arkasındaki sarı alana bırak', (r) => on(r, 'kup', 'sari'), 'Küpü tut; yana dön ve git, ters yöne dön ve ileri git, yine ters yöne dön ve hizaya gel, bırak.'),
      goal('temiz', lise ? 'Bariyerin önüne geri dön, çarpmadan dur' : 'Küpten geri çekil ve çarpmadan dur',
        (r) => on(r, 'kup', 'sari') && away(r, 'kup') && r.stopped && r.collisions === 0 && (!lise || r.x < wallX - 0.08)),
    ],
    en: {
      kiskac: { text: 'Use the gripper block' },
      teslim: { text: 'Drop the cube on the yellow area behind the barrier', hint: 'Grab; turn and drive sideways, turn back and drive forward, turn again and come back to the line, release.' },
      temiz: { text: lise ? 'Return to the near side and stop without crashing' : 'Back away and stop without crashing' },
    },
    solution: [...fetch(), turn(90, side), move(D), turn(90, other(side)), move(E), turn(90, other(side)), move(D), grip('open'), ...back],
  }
}

const BUILD: Record<Kind, (t: KitTask) => Def> = { tasi, ayikla, teslim }

export function kiskacMission(t: KitTask): KitMission {
  const kind: Kind = (KISKAC_KINDS as readonly string[]).includes(t.kind) ? (t.kind as Kind) : 'tasi'
  const d = BUILD[kind](t)
  const title = KISKAC_TITLES[kind]
  return {
    id: `kiskac-${kind}-${t.seed}`, task: { ...t, robot: 'kiskac', kind }, info: d.info,
    chapter: 'donem-sonu', profile: 'kiskac', title: title.tr, intro: d.intro.tr,
    en: { title: title.en, intro: d.intro.en, goals: d.en },
    scene: d.scene, runMs: d.runMs, allowedBlocks: BASE,
    starter: () => project(title.tr, [onStart()]),
    goals: d.goals,
    solution: () => project(title.tr, [onStart(...d.solution)]),
  }
}

/** Alıştırma: her türün sabit tohumlu sürümü (herkes için aynı sahne). */
export const kiskacPractice = (level: TaskLevel = 'orta'): KitMission[] =>
  KISKAC_KINDS.map((kind) => ({ ...kiskacMission({ kind, seed: PRACTICE_SEEDS[kind], level }), id: `kiskac-${kind}` }))
