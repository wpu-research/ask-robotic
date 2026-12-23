// Çizgi izleyen robotun görevleri: pist tohumdan üretilir (aynı tohum → aynı pist).
// İki sensör çizgiyi iki yandan kuşatır; ikisinin birden siyah görmesi enine şerit (kavşak ya da bitiş) demektir.
import { distToSeg, rectWalls } from '@/lib/arena/geometry'
import { usesBlocks, type GoalCtx, type MikroGoal } from '@/lib/mikro/goals'
import { b, changeVar, cmp, getVar, ifThen, logicOp, onStart, project, setVar } from '@/lib/mikro/program'
import type { DriveBase, RobotScene, RobotZone } from '@/lib/mikro/robot'
import { lights, lineOn, motors, move, stopMotors, turn } from '@/lib/mikro/robot-missions'
import type { PBlock } from '@/lib/mikro/types'
import { kitRng, type KitMission, type KitTask, type TaskLevel, type Text } from '../../kit'

export const KINDS = ['hizli', 'kavsak', 'kesik'] as const
type Kind = (typeof KINDS)[number]
export const TITLES: Record<Kind, Text> = {
  hizli: { tr: 'Hızlı tur', en: 'Fast lap' },
  kavsak: { tr: 'Kavşak sayan robot', en: 'Junction counter' },
  kesik: { tr: 'Kesik çizgi', en: 'Broken line' },
}

type Pt = [number, number]
// sensör aralığından (3 cm) dar: ortalanmış robot iki yanı da beyaz görür, ikisi birden siyah yalnız enine şeritte olur
const LINE_W = 0.02
const r3 = (v: number) => Math.round(v * 1000) / 1000

const BLOCKS = ['mk_on_start', 'mk_forever', 'mk_pause', 'mk_show_number', 'mk_show_icon', 'mk_clear', 'mk_play_note', 'rb_stop', 'rb_speed', 'rb_lights', 'rb_motors', 'rb_move', 'rb_turn', 'rb_line', 'rb_beep',
  'controls_if', 'controls_whileUntil', 'controls_repeat_ext', 'controls_for', 'logic_compare', 'logic_operation', 'logic_negate', 'logic_boolean',
  'math_number', 'math_arithmetic', 'math_random_int', 'math_single', 'math_round', 'variables_get', 'variables_set', 'math_change', 'procedures_defnoreturn', 'procedures_callnoreturn']

const until = (cond: PBlock, body: PBlock[]) => b('controls_whileUntil', { f: { MODE: 'UNTIL' }, i: { BOOL: cond }, s: { DO: body } })
const bar = () => logicOp('AND', lineOn('left'), lineOn('right'))
/** İki sensörlü izleme: hangi sensör çizgiyi görürse o yana düzelt, ikisi de boşsa düz. */
const follow = (fast: number, slow: number) => ifThen(lineOn('left'), [motors(slow, fast)], [ifThen(lineOn('right'), [motors(fast, slow)], [motors(fast, fast)])])

const goal = (id: string, text: string, check: (r: DriveBase) => boolean, hint?: string): MikroGoal =>
  ({ id, text, hint, check: (c: GoalCtx) => { const r = c.sim?.robot; return !!r && check(r) } })
const finished = (r: DriveBase, zone: string) => r.inZone(zone) && r.stopped && r.collisions === 0 && r.lights !== 'kapali'
const inOrder = (r: DriveBase, ids: string[]) => ids.every((id, i) => r.visitedAt.has(id) && (i === 0 || r.visitedAt.get(id)! > r.visitedAt.get(ids[i - 1])!))

const scene = (kind: Kind, w: number, h: number, o: Partial<RobotScene>): RobotScene => ({
  id: `cizgi-${kind}`, title: TITLES[kind].tr, width: w, height: h, walls: rectWalls(0, 0, w, h), lines: [], patches: [], zones: [], lineWidth: LINE_W, pose: { x: 0.3, y: h / 2, theta: 0 }, ...o,
})
/** Çizgiye dik enine şerit (bitiş ya da kavşak). */
const cross = (p: Pt, angle: number, half: number): Pt[] => [
  [r3(p[0] - Math.sin(angle) * half), r3(p[1] + Math.cos(angle) * half)],
  [r3(p[0] + Math.sin(angle) * half), r3(p[1] - Math.cos(angle) * half)],
]
const common = (t: KitTask, kind: Kind) => ({ id: `cizgi-${kind}-${t.seed}`, task: t, chapter: 'donem-sonu' as const, profile: 'gezgin' as const, title: TITLES[kind].tr, allowedBlocks: BLOCKS })

// =====================================================================
// 1) Hızlı tur: kapalı pist, süre sınırı
// =====================================================================
function hizli(t: KitTask): KitMission {
  const R = kitRng(t.seed)
  const W = 2.4, H = 1.8
  const lise = t.level === 'lise'
  const rx = R.range(0.75, 0.9), ry = R.range(0.5, 0.6)
  const k = R.int(2, 3), amp = R.range(0.02, lise ? 0.07 : 0.045), phase = R.range(0, Math.PI * 2)
  const N = 180
  const at = (i: number): Pt => {
    const th = -Math.PI / 2 + (2 * Math.PI * i) / N
    const s = 1 + amp * Math.cos(k * th + phase)
    return [r3(W / 2 + rx * s * Math.cos(th)), r3(H / 2 + ry * s * Math.sin(th))]
  }
  const loop = Array.from({ length: N + 1 }, (_, i) => at(i % N))
  const angle = (i: number) => { const a = at((i - 1 + N) % N), c = at((i + 1) % N); return Math.atan2(c[1] - a[1], c[0] - a[0]) }
  const length = loop.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - loop[i][0], p[1] - loop[i][1]), 0)
  const limit = Math.ceil(length / (lise ? 0.19 : 0.15))
  // başlangıç bitiş şeridinin hemen ilerisinde
  const startI = 5, endI = N - 4
  const start = at(startI), end = at(endI)
  const zone = (id: string, label: string, kind: RobotZone['kind'], p: Pt): RobotZone => ({ id, label, kind, x: p[0], y: p[1], r: 0.1 })
  const zones = [...[0.25, 0.5, 0.75].map((f, i) => zone(`k${i + 1}`, String(i + 1), 'checkpoint', at(Math.round(f * N)))), zone('bitis', 'bitiş', 'goal', end)]
  const onTrack = (r: DriveBase) => r.trail.every(([x, y]) => loop.slice(1).some((p, i) => distToSeg(x, y, ...loop[i], ...p) < 0.09))
  const cm = Math.round(length * 100)
  return {
    ...common(t, 'hizli'),
    info: { uzunluk: cm, sure: limit },
    intro: `Kapalı pist ${cm} cm uzunluğunda. 1, 2, 3 numaralı noktalardan geçip bitiş şeridine en çok ${limit} saniyede ulaş; şeritte (iki sensör de siyah) dur ve LED'i yak. Pistten ayrılma. Oransal kontrol fikri: hata küçükse az, büyükse çok düzelt; hız ve düzeltme miktarını deneyerek ayarla.`,
    en: {
      title: TITLES.hizli.en,
      intro: `The closed track is ${cm} cm long. Pass points 1, 2, 3 and reach the finish bar within ${limit} seconds; stop on the bar (both sensors black) and turn the LED on. Stay on the track. Proportional idea: correct a little for a small error, more for a big one; tune speed and correction by trial.`,
      goals: {
        sensor: { text: 'Use the line sensors' },
        pist: { text: 'Pass points 1 → 2 → 3 without leaving the track' },
        sure: { text: `Stop at the finish within ${limit} s and turn the LED on`, hint: 'Repeat until both sensors are black: if left sees the line turn left, if right sees it turn right, otherwise go straight. Raise the speed step by step.' },
      },
    },
    scene: () => scene('hizli', W, H, { lines: [loop, cross(end, angle(endI), 0.07)], zones, pose: { x: start[0], y: start[1], theta: angle(startI) } }),
    runMs: (limit + 8) * 1000,
    starter: () => project('Hızlı tur', [onStart()]),
    goals: [
      usesBlocks('sensor', 'Çizgi sensörlerini kullan', ['rb_line']),
      goal('pist', 'Pistten ayrılmadan 1 → 2 → 3 noktalarından geç', (r) => inOrder(r, ['k1', 'k2', 'k3']) && onTrack(r)),
      goal('sure', `Bitişte en çok ${limit} saniyede dur ve LED'i yak`, (r) => finished(r, 'bitis') && inOrder(r, ['k1', 'k2', 'k3', 'bitis']) && r.visitedAt.get('bitis')! <= limit * 1000,
        'İki sensör de siyah görene kadar tekrarla: sol çizgiyi görürse sola, sağ görürse sağa, yoksa düz git. Hızı adım adım artır.'),
    ],
    solution: () => project('Hızlı tur', [onStart(
      until(bar(), [follow(70, 20)]),
      stopMotors(), lights('yesil'),
    )]),
  }
}

// =====================================================================
// 2) Kavşak sayma: n. kavşakta dön, kolun sonunda dur
// =====================================================================
function kavsak(t: KitTask): KitMission {
  const R = kitRng(t.seed)
  const lise = t.level === 'lise'
  const n = R.int(2, lise ? 4 : 3)
  const left = R.next() < 0.5
  const total = n + 1
  const xs: number[] = []
  for (let i = 0, x = 0.3; i < total; i++) { x += R.range(0.3, 0.42); xs.push(r3(x)) }
  const W = r3(xs[total - 1] + 0.35), H = 1.4, cy = H / 2
  const arms = xs.map(() => r3(R.range(0.3, lise ? 0.5 : 0.4)))
  const endY = (i: number, up: boolean) => r3(cy + (up ? arms[i] : -arms[i]))
  const lines: Pt[][] = [[[0.15, cy], [r3(W - 0.15), cy]]]
  xs.forEach((x, i) => {
    lines.push([[x, endY(i, false)], [x, endY(i, true)]])
    for (const up of [true, false]) lines.push(cross([x, endY(i, up)], Math.PI / 2, 0.07))
  })
  const goalPt: Pt = [xs[n - 1], endY(n - 1, left)]
  const side = left ? 'sola' : 'sağa', sideEn = left ? 'left' : 'right'
  return {
    ...common(t, 'kavsak'),
    info: { kavsak: n, yon: side },
    intro: `Düz çizgide ilerle ve kavşakları say (kavşakta iki sensör de siyah görür). ${n}. kavşakta ${side} 90 derece dön, kolun sonundaki şeritte dur ve LED'i yak.`,
    en: {
      title: TITLES.kavsak.en,
      intro: `Follow the straight line and count the junctions (both sensors see black on a junction). At junction ${n} turn ${sideEn} 90 degrees, stop on the bar at the end of the branch and turn the LED on.`,
      goals: {
        say: { text: 'Count with a variable' },
        kol: { text: `Turn ${sideEn} at junction ${n}, stop at the end of the branch and turn the LED on`, hint: `Keep a counter: on a junction add 1 and drive a bit forward so it is not counted twice. At ${n}, move a little so the wheels reach the junction, then turn.` },
      },
    },
    scene: () => scene('kavsak', W, H, { lines, zones: [{ id: 'hedef', label: 'hedef', kind: 'goal', x: goalPt[0], y: goalPt[1], r: 0.11 }], pose: { x: 0.3, y: cy, theta: 0 } }),
    runMs: 45000,
    starter: () => project('Kavşak', [onStart()]),
    goals: [
      usesBlocks('say', 'Bir değişkenle say', ['math_change']),
      goal('kol', `${n}. kavşakta ${side} dön, kolun sonunda dur ve LED'i yak`, (r) => finished(r, 'hedef'),
        `Bir sayaç tut: kavşakta 1 artır ve iki kez saymamak için biraz ileri git. Sayı ${n} olunca tekerler kavşağa gelecek kadar ilerle, sonra dön.`),
    ],
    solution: () => project('Kavşak', [onStart(
      setVar('kavsak', 0),
      until(cmp('GTE', getVar('kavsak'), n), [
        ifThen(bar(), [changeVar('kavsak', 1), ifThen(cmp('LT', getVar('kavsak'), n), [move(8)])], [follow(45, 5)]),
      ]),
      move(5), turn(90, left ? 'left' : 'right'),
      until(bar(), [follow(45, 5)]),
      stopMotors(), lights('yesil'),
    )]),
  }
}

// =====================================================================
// 3) Kesik çizgi: boşluklarda düz devam et
// =====================================================================
function kesik(t: KitTask): KitMission {
  const R = kitRng(t.seed)
  const lise = t.level === 'lise'
  const W = 3, H = 1.4, cy = H / 2
  const x0 = 0.3, x1 = W - 0.35
  const amp = R.range(0.015, lise ? 0.05 : 0.03), lambda = R.range(1.4, 2)
  // ilk 30 cm düz; sinüs sıfır eğimle başlar (kırık köşe olmaz)
  const y = (x: number) => r3(x < x0 + 0.3 ? cy : cy + amp * (1 - Math.cos((2 * Math.PI * (x - x0 - 0.3)) / lambda)))
  const full: Pt[] = []
  for (let i = 0; x0 + i * 0.02 <= x1 + 1e-9; i++) { const x = r3(x0 + i * 0.02); full.push([x, y(x)]) }
  const count = R.int(3, lise ? 5 : 4)
  const lines: Pt[][] = []
  const span = full.length - 30
  let from = 0
  for (let i = 0; i < count; i++) {
    const len = R.int(3, lise ? 6 : 4) // nokta sayısı: her biri 2 cm
    const at = 15 + Math.floor((i * span) / count) + R.int(0, 3)
    lines.push(full.slice(from, at + 1))
    from = at + len
  }
  lines.push(full.slice(from))
  const end = full[full.length - 1], prev = full[full.length - 2]
  lines.push(cross(end, Math.atan2(end[1] - prev[1], end[0] - prev[0]), 0.09))
  const cps: RobotZone[] = [0.35, 0.7].map((f, i) => { const p = full[Math.floor(f * full.length)]; return { id: `k${i + 1}`, label: String(i + 1), kind: 'checkpoint', x: p[0], y: p[1], r: 0.1 } })
  return {
    ...common(t, 'kesik'),
    info: { bosluk: count },
    intro: `Çizgide ${count} boşluk var. Boşlukta iki sensör de beyaz görür: düz devam et, çizgiyi yeniden yakala. 1 ve 2 numaralı noktalardan geçip sondaki enine şeritte dur ve LED'i yak.`,
    en: {
      title: TITLES.kesik.en,
      intro: `The line has ${count} gaps. In a gap both sensors see white: keep going straight and catch the line again. Pass points 1 and 2, stop on the bar at the end and turn the LED on.`,
      goals: {
        sensor: { text: 'Use the line sensors' },
        yol: { text: 'Pass points 1 and 2 in order' },
        dur: { text: 'Stop on the final bar and turn the LED on', hint: 'Correct gently: if you turn too sharply you leave the gap crooked and lose the line.' },
      },
    },
    scene: () => scene('kesik', W, H, { lines, zones: [...cps, { id: 'bitis', label: 'bitiş', kind: 'goal', x: end[0], y: end[1], r: 0.11 }], pose: { x: x0, y: cy, theta: 0 } }),
    runMs: 45000,
    starter: () => project('Kesik çizgi', [onStart()]),
    goals: [
      usesBlocks('sensor', 'Çizgi sensörlerini kullan', ['rb_line']),
      goal('yol', '1 ve 2 numaralı noktalardan sırayla geç', (r) => inOrder(r, ['k1', 'k2'])),
      goal('dur', 'Sondaki şeritte dur ve LED\'i yak', (r) => finished(r, 'bitis') && inOrder(r, ['k1', 'k2', 'bitis']),
        'Yumuşak düzelt: sert dönersen boşluğa eğri girer ve çizgiyi kaybedersin.'),
    ],
    solution: () => project('Kesik çizgi', [onStart(
      until(bar(), [follow(45, 25)]),
      stopMotors(), lights('yesil'),
    )]),
  }
}

// =====================================================================
const BUILD: Record<Kind, (t: KitTask) => KitMission> = { hizli, kavsak, kesik }
export const mission = (t: KitTask): KitMission => (BUILD[t.kind as Kind] ?? hizli)(t)
const PRACTICE_SEEDS: Record<Kind, number> = { hizli: 111, kavsak: 222, kesik: 333 }
export const practice = (level: TaskLevel): KitMission[] =>
  KINDS.map((kind) => ({ ...mission({ robot: 'cizgi', kind, seed: PRACTICE_SEEDS[kind], level }), id: `cizgi-${kind}` }))
