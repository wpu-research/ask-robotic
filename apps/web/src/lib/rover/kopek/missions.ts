// Robot köpek dönem sonu görevleri: her tür tohumdan kişiye özel sahne üretir. Aynı tohum → aynı sahne.
import { rectWalls } from '../../arena/geometry'
import { usesBlocks, type GoalCtx, type MikroGoal } from '../../mikro/goals'
import { b, cmp, ifThen, onStart, project } from '../../mikro/program'
import type { DriveBase, RobotScene } from '../../mikro/robot'
import { distance, move } from '../../mikro/robot-missions'
import type { PBlock } from '../../mikro/types'
import { kitRng, type KitMission, type KitTask, type TaskLevel, type Text } from '../kit'

export const KOPEK_TASK_KINDS = ['yuru', 'engel', 'rampa'] as const
export type KopekKind = (typeof KOPEK_TASK_KINDS)[number]
export const KOPEK_TASK_TITLES: Record<string, Text> = {
  yuru: { tr: 'Düz yürüyüş', en: 'Straight walk' },
  engel: { tr: 'Engelden dolaşan köpek', en: 'Walk around the obstacle' },
  rampa: { tr: 'Rampada denge', en: 'Balance on the ramp' },
}

// ---------------- blok kısayolları ----------------
export const gait = (type: 'trot' | 'walk' | 'crawl', p: number) => b('kp_gait', { f: { GAIT: type }, i: { P: p } })
export const kturn = (deg: number, dir: 'left' | 'right' = 'left') => b('kp_turn', { f: { DIR: dir }, i: { DEG: deg } })
export const pose = (p: 'otur' | 'kalk' | 'dur') => b('kp_pose', { f: { POSE: p } })
export const tilt = (axis: 'pitch' | 'roll' = 'pitch') => b('kp_tilt', { f: { AXIS: axis } })
const until = (cond: PBlock, body: PBlock[] = []) => b('controls_whileUntil', { f: { MODE: 'UNTIL' }, i: { BOOL: cond }, s: { DO: body } })

const r2 = (v: number) => Math.round(v * 100) / 100
const robotOf = (c: GoalCtx): DriveBase | null => c.sim?.robot ?? null
const goal = (id: string, text: string, check: (r: DriveBase) => boolean, hint?: string): MikroGoal =>
  ({ id, text, hint, check: (c) => { const r = robotOf(c); return !!r && check(r) } })

const BLOCKS = ['mk_on_start', 'mk_forever', 'mk_pause', 'mk_show_number', 'mk_show_icon', 'mk_clear', 'mk_play_note',
  'kp_gait', 'kp_turn', 'kp_pose', 'kp_leg', 'kp_tilt', 'rb_move', 'rb_turn', 'rb_stop', 'rb_speed', 'rb_distance', 'rb_heading', 'rb_reset', 'rb_beep',
  'controls_if', 'controls_whileUntil', 'controls_repeat_ext', 'controls_for', 'logic_compare', 'logic_operation', 'logic_negate', 'logic_boolean',
  'math_number', 'math_arithmetic', 'math_random_int', 'math_single', 'math_round', 'variables_get', 'variables_set', 'math_change', 'procedures_defnoreturn', 'procedures_callnoreturn']

const box = (id: string, title: string, w: number, h: number, o: Partial<RobotScene> = {}): RobotScene => ({
  id, title, width: w, height: h, walls: rectWalls(0, 0, w, h), lines: [], patches: [], zones: [], pose: { x: 0.3, y: h / 2, theta: 0 }, ...o,
})
/** İzden en büyük yan sapma (m). */
const maxDev = (r: DriveBase, y0: number) => Math.max(Math.abs(r.y - y0), ...r.trail.map(([, y]) => Math.abs(y - y0)))
const base = (t: KitTask, kind: KopekKind) => ({ id: `kopek-${kind}-${t.seed}`, task: t, chapter: 'donem-sonu' as const, profile: 'rover' as const, title: KOPEK_TASK_TITLES[kind].tr })

// =====================================================================
// 1) Düz yürüyüş: duvara D cm kala dur, sapma ve süre sınırı
// =====================================================================
function yuru(t: KitTask): KitMission {
  const R = kitRng(t.seed)
  const lise = t.level === 'lise'
  const H = 1.2, y0 = r2(R.range(0.5, 0.7))
  const W = r2(R.range(2.0, 2.6))
  const D = R.int(25, 50)
  const gx = r2(W - D / 100 - 0.12)
  const sapma = lise ? 8 : 12
  const dist = gx - 0.3
  const sure = Math.ceil(dist / (lise ? 0.115 : 0.095) + 1)
  const scene = (): RobotScene => box('kopek-yuru', KOPEK_TASK_TITLES.yuru.tr, W, H, {
    zones: [{ id: 'hedef', label: 'Hedef', kind: 'goal', x: gx, y: y0, r: sapma / 100 }], pose: { x: 0.3, y: y0, theta: 0 },
  })
  return {
    ...base(t, 'yuru'), info: { mesafe: D, sapma, sure },
    intro: `Robot köpek düz bir koridorda. Karşı duvara ${D} cm kalana kadar dümdüz yürü ve dur. Yoldan en çok ${sapma} cm sapabilirsin; ${sure} saniyede bitir. Hangi yürüyüş türü bu süreye yeter?`,
    en: {
      title: KOPEK_TASK_TITLES.yuru.en,
      intro: `The robot dog is in a straight corridor. Walk straight until the far wall is ${D} cm away, then stop. You may drift at most ${sapma} cm; finish within ${sure} seconds. Which gait is fast enough?`,
      goals: {
        hedef: { text: `Stop ${D} cm from the wall, inside the target` },
        sure: { text: `Finish within ${sure} seconds`, hint: 'Trot at about 70 % until the distance is below the target, then stop the dog.' },
        duz: { text: `Do not drift more than ${sapma} cm` },
      },
    },
    scene, runMs: sure * 1000 + 4000, allowedBlocks: BLOCKS,
    starter: () => project('Düz yürüyüş', [onStart()]),
    goals: [
      goal('hedef', `Duvara ${D} cm kala, hedefin içinde dur`, (r) => r.stopped && r.inZone('hedef')),
      goal('sure', `${sure} saniyede bitir`, (r) => r.visited.has('hedef') && (r.visitedAt.get('hedef') ?? Infinity) <= sure * 1000,
        'Mesafe hedefin altına inene kadar yaklaşık %70 hızla tırıs yürü, sonra köpeği durdur.'),
      goal('duz', `${sapma} cm’den fazla sapma`, (r) => r.inZone('hedef') && maxDev(r, y0) <= sapma / 100),
    ],
    solution: () => project('Düz yürüyüş', [onStart(gait('trot', 75), until(cmp('LT', distance(), D)), pose('dur'))]),
  }
}

// =====================================================================
// 2) Engelden dolaşma: yolun ortasındaki kutunun solundan dolaş, hedefte dur
// =====================================================================
function engel(t: KitTask): KitMission {
  const R = kitRng(t.seed)
  const lise = t.level === 'lise'
  const W = 2.6, H = 1.4, y0 = 0.7
  const ox = r2(R.range(0.9, 1.3)), ow = r2(R.range(0.15, lise ? 0.25 : 0.2))
  const below = r2(R.range(0.15, 0.3)), above = r2(R.range(0.05, 0.12))
  const obs: [number, number, number, number] = [ox, r2(y0 - below), r2(ox + ow), r2(y0 + above)]
  const sonD = 30
  const gx = r2(W - sonD / 100 - 0.12)
  const zr = lise ? 0.12 : 0.15
  const sure = lise ? 50 : 60
  const scene = (): RobotScene => box('kopek-engel', KOPEK_TASK_TITLES.engel.tr, W, H, {
    walls: [...rectWalls(0, 0, W, H), ...rectWalls(...obs)],
    zones: [{ id: 'hedef', label: 'Hedef', kind: 'goal', x: gx, y: y0, r: zr }], pose: { x: 0.3, y: y0, theta: 0 },
  })
  return {
    ...base(t, 'engel'), info: { genislik: Math.round(ow * 100), son: sonD, sure },
    intro: `Yolun ortasında ${Math.round(ow * 100)} cm genişliğinde bir kutu var. Köpek kutuyu görünce dursun, solundan dolaşsın ve karşı duvara ${sonD} cm kala hedefte dursun. Hiçbir yere çarpma, ${sure} saniyede bitir.`,
    en: {
      title: KOPEK_TASK_TITLES.engel.en,
      intro: `A ${Math.round(ow * 100)} cm wide box blocks the path. When the dog sees it, stop, walk around it on the left and stop at the target ${sonD} cm from the far wall. Do not hit anything; finish within ${sure} seconds.`,
      goals: {
        donus: { text: 'Turn by stepping (walk-turn block)' },
        hedef: { text: 'Stop inside the target', hint: 'Walk until the distance is under 25 cm; turn left 90, walk 40 cm, turn right 90, walk 90 cm, turn right 90, walk 40 cm, turn left 90, walk until 30 cm.' },
        temiz: { text: `No collisions, within ${sure} seconds` },
      },
    },
    scene, runMs: sure * 1000 + 2000, allowedBlocks: BLOCKS,
    starter: () => project('Engelden dolaş', [onStart()]),
    goals: [
      usesBlocks('donus', 'Adımlayarak dön (dönüş bloğu)', ['kp_turn']),
      goal('hedef', 'Hedefin içinde dur', (r) => r.stopped && r.inZone('hedef'),
        'Mesafe 25 cm’nin altına inene kadar yürü; sola 90 dön, 40 cm yürü, sağa 90 dön, 90 cm yürü, sağa 90 dön, 40 cm yürü, sola 90 dön, 30 cm kalana kadar yürü.'),
      goal('temiz', `Hiç çarpmadan, ${sure} saniyede`, (r) => r.inZone('hedef') && r.collisions === 0 && r.timeMs <= sure * 1000),
    ],
    solution: () => project('Engelden dolaş', [onStart(
      gait('trot', 60), until(cmp('LT', distance(), 25)), pose('dur'),
      kturn(90, 'left'), move(40), kturn(90, 'right'), move(90), kturn(90, 'right'), move(40), kturn(90, 'left'),
      gait('trot', 60), until(cmp('LT', distance(), sonD)), pose('dur'),
    )]),
  }
}

// =====================================================================
// 3) Rampa: eğimli bölgeden devrilmeden geç (IMU eğimine göre yürüyüş değiştir)
// =====================================================================
function rampa(t: KitTask): KitMission {
  const R = kitRng(t.seed)
  const lise = t.level === 'lise'
  const W = 3.0, H = 1.2, y0 = 0.6
  const rx = r2(R.range(0.8, 1.1)), rl = r2(R.range(0.6, 0.9))
  const deg = lise ? R.int(25, 29) : R.int(19, 23)
  const sonD = 30
  const gx = r2(W - sonD / 100 - 0.12)
  const sure = 70
  const scene = (): RobotScene => box('kopek-rampa', KOPEK_TASK_TITLES.rampa.tr, W, H, {
    ramps: [{ x1: rx, y1: 0, x2: r2(rx + rl), y2: H, deg }],
    zones: [{ id: 'hedef', label: 'Hedef', kind: 'goal', x: gx, y: y0, r: 0.15 }], pose: { x: 0.3, y: y0, theta: 0 },
  })
  return {
    ...base(t, 'rampa'), info: { egim: deg, uzunluk: Math.round(rl * 100), son: sonD, sure },
    intro: `Yolda ${Math.round(rl * 100)} cm uzunluğunda, ${deg}° eğimli bir rampa var. Tırıs hızlıdır ama bu eğimde köpeği devirir. Jiroskopla eğimi ölç: rampadayken daha kararlı bir yürüyüşe geç, düzlükte hızlan. Karşı duvara ${sonD} cm kala hedefte dur (${sure} sn).`,
    en: {
      title: KOPEK_TASK_TITLES.rampa.en,
      intro: `There is a ${Math.round(rl * 100)} cm long ramp with a ${deg}° slope. Trot is fast but tips the dog over on this slope. Measure the tilt with the gyro: switch to a steadier gait on the ramp and speed up on the flat. Stop at the target ${sonD} cm from the far wall (${sure} s).`,
      goals: {
        imu: { text: 'Use the tilt (gyro) reading' },
        ayakta: { text: 'Do not fall over' },
        hedef: { text: 'Stop inside the target', hint: 'Until the distance is under 30 cm: if the forward tilt is above 4, crawl at 100 %; otherwise trot at 70 %. Then stop.' },
      },
    },
    scene, runMs: sure * 1000 + 2000, allowedBlocks: BLOCKS,
    starter: () => project('Rampa', [onStart()]),
    goals: [
      usesBlocks('imu', 'Eğim (jiroskop) okumasını kullan', ['kp_tilt']),
      goal('ayakta', 'Devrilme', (r) => !r.fallen && r.inZone('hedef')),
      goal('hedef', 'Hedefin içinde dur', (r) => !r.fallen && r.stopped && r.inZone('hedef') && r.timeMs <= sure * 1000,
        'Mesafe 30 cm’nin altına inene kadar: öne eğim 4’ten büyükse %100 sürün, değilse %70 tırıs. Sonra dur.'),
    ],
    solution: () => project('Rampa', [onStart(
      until(cmp('LT', distance(), sonD), [ifThen(cmp('GT', tilt('pitch'), 4), [gait('crawl', 100)], [gait('trot', 70)])]),
      pose('dur'),
    )]),
  }
}

const BUILD: Record<KopekKind, (t: KitTask) => KitMission> = { yuru, engel, rampa }

export function kopekMission(t: KitTask): KitMission {
  const kind = (KOPEK_TASK_KINDS as readonly string[]).includes(t.kind) ? (t.kind as KopekKind) : 'yuru'
  return BUILD[kind]({ ...t, robot: 'kopek', kind })
}

export const KOPEK_PRACTICE_SEEDS: Record<KopekKind, number> = { yuru: 111, engel: 222, rampa: 333 }
export const kopekPractice = (level: TaskLevel): KitMission[] =>
  KOPEK_TASK_KINDS.map((kind) => ({ ...kopekMission({ robot: 'kopek', kind, seed: KOPEK_PRACTICE_SEEDS[kind], level }), id: `kopek-${kind}` }))
