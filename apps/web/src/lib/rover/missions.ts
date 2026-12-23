// Rover dönem sonu görevleri: her tür, tohumdan kişiye özel sahne üretir (labirent düzeni, engel yerleri, pist, işaretler, lamba).
// Aynı tohum her zaman aynı sahneyi verir (öğretmen öğrencinin sahnesini birebir görür). Hazır çözümler testte birçok tohumla sınanır.
import type { Wall } from '@ask/sim'
import { rectWalls } from '../arena/geometry'
import { usesBlocks, type GoalCtx, type MikroGoal } from '../mikro/goals'
import { b, changeVar, cmp, forever, getVar, ifThen, logicOp, onStart, project, repeat, setVar, whileLoop } from '../mikro/program'
import type { DriveBase, Patch, RobotScene, RobotZone } from '../mikro/robot'
import { colorIs, distance, evaluateMission, lineOn, motors, move, pressed, stopMotors, turn, type RobotMission } from '../mikro/robot-missions'
import type { PBlock } from '../mikro/types'
import { TASK_TITLES, type RoverTask, type TaskKind, type TaskLevel } from './task'

// ---------------- tohumlu rastgele ----------------
/** mulberry32: küçük, hızlı, her ortamda aynı dizi. */
export function rng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    range: (lo: number, hi: number) => lo + (hi - lo) * next(),
    int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: <T,>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)],
  }
}
const r2 = (v: number) => Math.round(v * 100) / 100

// ---------------- blok kısayolları ----------------
export const servo = (deg: number) => b('rb_servo', { i: { DEG: deg } })
export const ldr = (side: 'left' | 'right') => b('rb_ldr', { f: { SIDE: side } })
export const beep = (ms = 200) => b('rb_beep', { i: { MS: ms } })
const speed = (p: number) => b('rb_speed', { i: { P: p } })
const until = (cond: PBlock, body: PBlock[] = []) => b('controls_whileUntil', { f: { MODE: 'UNTIL' }, i: { BOOL: cond }, s: { DO: body } })
const not = (v: PBlock) => b('logic_negate', { i: { BOOL: v } })
const arith = (op: 'ADD' | 'MINUS', x: PBlock | number, y: PBlock | number) => b('math_arithmetic', { f: { OP: op }, i: { A: x, B: y } })

const robotOf = (c: GoalCtx): DriveBase | null => c.sim?.robot ?? null
const goal = (id: string, text: string, check: (r: DriveBase) => boolean, hint?: string): MikroGoal =>
  ({ id, text, hint, check: (c) => { const r = robotOf(c); return !!r && check(r) } })

const BASE = ['mk_on_start', 'mk_forever', 'mk_pause', 'mk_show_number', 'mk_show_icon', 'mk_clear', 'mk_play_note', 'rb_stop', 'rb_speed', 'rb_lights', 'rb_motors', 'rb_move', 'rb_turn',
  'rb_distance', 'rb_servo', 'rb_line', 'rb_color_is', 'rb_color', 'rb_reflect', 'rb_pressed', 'rb_ldr', 'rb_beep', 'rb_heading', 'rb_reset', 'rb_motor_deg',
  'controls_if', 'controls_whileUntil', 'controls_repeat_ext', 'controls_for', 'logic_compare', 'logic_operation', 'logic_negate', 'logic_boolean',
  'math_number', 'math_arithmetic', 'math_random_int', 'math_single', 'math_round', 'variables_get', 'variables_set', 'math_change', 'procedures_defnoreturn', 'procedures_callnoreturn']

const box = (id: string, title: string, w: number, h: number, o: Partial<RobotScene> = {}): RobotScene => ({
  id, title, width: w, height: h, walls: rectWalls(0, 0, w, h), lines: [], patches: [], zones: [], pose: { x: 0.3, y: h / 2, theta: 0 }, ...o,
})

/** Görev tanımı: sahne + hedefler + çözüm. `info` öğrenciye kişiye özel sayıları söyler. */
export interface RoverMission extends RobotMission {
  task: RoverTask
  /** Kişiye özel ölçüler (yönergede gösterilir). */
  info: Record<string, number | string>
}

// =====================================================================
// 1) Engelden kaçan kâşif
// =====================================================================
function kasif(t: RoverTask): RoverMission {
  const R = rng(t.seed)
  const W = 2.4, H = 1.8
  const n = t.level === 'lise' ? 7 : 5
  const runS = t.level === 'lise' ? 50 : 40
  const minPath = t.level === 'lise' ? 2 : 1.5
  const start = { x: 0.3, y: r2(R.range(0.5, 1.3)) }
  const obs: Array<[number, number, number, number]> = []
  for (let tries = 0; obs.length < n && tries < 500; tries++) {
    const w = R.range(0.12, 0.26), h = R.range(0.12, 0.26)
    const x = R.range(0.45, W - 0.45 - w), y = R.range(0.4, H - 0.4 - h)
    // engeller arası ve başlangıç çevresinde rover'ın geçebileceği boşluk
    const clear = obs.every(([a, c, d, e]) => x > d + 0.42 || x + w < a - 0.42 || y > e + 0.42 || y + h < c - 0.42)
    const farStart = Math.hypot(x + w / 2 - start.x, y + h / 2 - start.y) > 0.75
    if (clear && farStart) obs.push([r2(x), r2(y), r2(x + w), r2(y + h)])
  }
  const walls: Wall[] = [...rectWalls(0, 0, W, H), ...obs.flatMap(([a, c, d, e]) => rectWalls(a, c, d, e))]
  const scene = (): RobotScene => box('rover-kasif', TASK_TITLES.kasif.tr, W, H, { walls, pose: { x: start.x, y: start.y, theta: 0 } })
  return {
    id: `rover-kasif-${t.seed}`, task: t, chapter: 'donem-sonu', profile: 'rover', info: { engel: obs.length, sure: runS, yol: minPath * 100 },
    title: TASK_TITLES.kasif.tr,
    intro: `Rover, ${obs.length} engelli bir odada. ${runS} saniye boyunca hiçbir yere çarpmadan dolaş ve en az ${Math.round(minPath * 100)} cm yol git. Önüne engel çıkınca dur, servoyla sağa ve sola bak, açık olan tarafa dön.`,
    en: {
      title: TASK_TITLES.kasif.en,
      intro: `The rover is in a room with ${obs.length} obstacles. Roam for ${runS} seconds without hitting anything and drive at least ${Math.round(minPath * 100)} cm. When something is ahead, stop, look left and right with the servo and turn to the open side.`,
      goals: {
        servo: { text: 'Use the servo to look around' },
        yol: { text: `Drive at least ${Math.round(minPath * 100)} cm` },
        temiz: { text: `Do not hit anything for ${runS} seconds`, hint: 'Forever: if the distance is under 35 cm, stop, look at 70 and -70, turn 70 degrees to the side with more room; otherwise drive forward.' },
      },
    },
    scene, runMs: runS * 1000 + 500,
    allowedBlocks: BASE,
    starter: () => project('Kâşif', [forever()]),
    goals: [
      usesBlocks('servo', 'Servoyla etrafına bak', ['rb_servo']),
      goal('yol', `En az ${Math.round(minPath * 100)} cm yol git`, (r) => r.distanceM >= minPath),
      goal('temiz', `${runS} saniye hiçbir yere çarpma`, (r) => r.timeMs >= runS * 1000 && r.collisions === 0 && r.distanceM >= minPath,
        'Sürekli: mesafe 35 cm\'nin altındaysa dur, 70 ve -70 dereceye bak, boş tarafa 70 derece dön; değilse ileri git.'),
    ],
    solution: () => project('Kâşif', [onStart(
      setVar('yon', 1), setVar('kaciyor', 0),
      until(b('logic_boolean', { f: { BOOL: 'FALSE' } }), [
        // üç yöne bak: sağ çapraz, ön, sol çapraz
        servo(-45), setVar('sag', distance()), servo(0), setVar('on', distance()), servo(45), setVar('sol', distance()), servo(0),
        ifThen(logicOp('OR', pressed(), cmp('LT', getVar('on'), 15)), [move(12, 'back')]),
        ifThen(logicOp('OR', cmp('LT', getVar('on'), 40), logicOp('OR', cmp('LT', getVar('sag'), 30), cmp('LT', getVar('sol'), 30))), [
          stopMotors(),
          servo(80), setVar('sol2', distance()), servo(-80), setVar('sag2', distance()), servo(0),
          setVar('a', arith('ADD', getVar('sol'), getVar('sol2'))), setVar('c', arith('ADD', getVar('sag'), getVar('sag2'))),
          // kaçış başlarken daha açık tarafı seç; engel bitene kadar aynı yönde dön (sallanmayı önler)
          ifThen(cmp('EQ', getVar('kaciyor'), 0), [
            ifThen(cmp('GT', getVar('a'), getVar('c')), [setVar('yon', 1)], [setVar('yon', -1)]),
          ]),
          setVar('kaciyor', 1),
          ifThen(cmp('EQ', getVar('yon'), 1), [turn(60, 'left')], [turn(60, 'right')]),
        ], [setVar('kaciyor', 0), motors(55, 55)]),
      ]),
    )]),
  }
}

// =====================================================================
// Çizgi pisti üreteci: soldan sağa kıvrımlı yol (eğrilik yarıçapı ≥ ~30 cm)
// =====================================================================
function wavyPath(R: ReturnType<typeof rng>, x0: number, x1: number, cy: number, ampMax: number): Array<[number, number]> {
  const lambda = R.range(0.9, 1.4)
  const A = Math.min(ampMax, R.range(0.08, ampMax), (3 * lambda * lambda) / (4 * Math.PI * Math.PI))
  const phase = R.range(0, Math.PI * 2)
  const pts: Array<[number, number]> = []
  // başlangıçta 25 cm düz giriş: rover çizginin üstünde, düz başlar
  pts.push([x0, cy])
  const xs = x0 + 0.25
  const y = (x: number) => cy + A * Math.sin((2 * Math.PI * (x - xs)) / lambda + phase) - A * Math.sin(phase)
  for (let x = xs; x <= x1 + 1e-9; x += 0.02) pts.push([Math.round(x * 1000) / 1000, Math.round(y(x) * 1000) / 1000])
  return pts
}
const LINE_W = 0.03

/** Çizgi izleme çözüm parçası: sol sensör çizgideyse sola, sağdaki sağa, ikisi de boşsa düz. */
const followStep = (fast: number, slow: number) => ifThen(lineOn('left'), [motors(slow, fast)], [ifThen(lineOn('right'), [motors(fast, slow)], [motors(fast, fast)])])

// =====================================================================
// 2) Engel bekleyen çizgi izleyen
// =====================================================================
function cizgi(t: RoverTask): RoverMission {
  const R = rng(t.seed)
  const W = 3, H = 1.4
  const cy = H / 2
  const endX = W - 0.35
  const pts = wavyPath(R, 0.3, endX - 0.4, cy, t.level === 'lise' ? 0.3 : 0.2)
  const tail = pts[pts.length - 1]
  for (let x = tail[0] + 0.02; x <= endX + 1e-9; x += 0.02) pts.push([Math.round(x * 1000) / 1000, tail[1]])
  const last = pts[pts.length - 1]
  // yolun sonunda bir duvar (engel): rover çizgiyi izler, engelin 15 cm önünde durur
  const wallX = r2(last[0] + 0.12)
  const walls: Wall[] = [...rectWalls(0, 0, W, H), ...rectWalls(wallX, last[1] - 0.25, wallX + 0.08, last[1] + 0.25)]
  const cps: RobotZone[] = [0.3, 0.6].map((f, i) => {
    const p = pts[Math.floor(f * (pts.length - 1))]
    return { id: `k${i + 1}`, label: String(i + 1), kind: 'checkpoint', x: p[0], y: p[1], r: 0.12 }
  })
  const stopDist = t.level === 'lise' ? 12 : 15
  const scene = (): RobotScene => box('rover-cizgi', TASK_TITLES.cizgi.tr, W, H, {
    walls, lines: [pts], lineWidth: LINE_W, zones: cps, pose: { x: 0.3, y: cy, theta: 0 },
  })
  const nearWall = (r: DriveBase) => wallX - (r.x + r.profile.radius)
  return {
    id: `rover-cizgi-${t.seed}`, task: t, chapter: 'donem-sonu', profile: 'rover', info: { durma: stopDist },
    title: TASK_TITLES.cizgi.tr,
    intro: `Kıvrımlı siyah çizgiyi iki çizgi sensörüyle izle. 1 ve 2 numaralı noktalardan geç. Yolun sonunda bir engel var: mesafe sensörü engeli görünce ${stopDist} cm kala dur ve buzzer'ı öttür; engele çarpma.`,
    en: {
      title: TASK_TITLES.cizgi.en,
      intro: `Follow the winding black line with the two line sensors. Pass points 1 and 2. There is an obstacle at the end: when the distance sensor sees it, stop ${stopDist} cm before it and beep; do not hit it.`,
      goals: {
        cizgi: { text: 'Use both the line sensor and the distance sensor' },
        yol: { text: 'Pass points 1 and 2 in order' },
        dur: { text: `Stop within ${stopDist + 10} cm of the obstacle without hitting it and beep`, hint: `Repeat until the distance is under ${stopDist}: if the left sensor is on the line, turn left; if the right one is, turn right; otherwise go straight. Then stop and beep.` },
      },
    },
    scene, runMs: 60000,
    allowedBlocks: BASE,
    starter: () => project('Çizgi izleyen', [onStart()]),
    goals: [
      usesBlocks('cizgi', 'Çizgi sensörünü ve mesafe sensörünü birlikte kullan', ['rb_line', 'rb_distance']),
      goal('yol', '1 ve 2 numaralı noktalardan sırayla geç', (r) => r.visitedAt.has('k1') && r.visitedAt.has('k2') && r.visitedAt.get('k1')! < r.visitedAt.get('k2')!),
      goal('dur', `Engele ${stopDist + 10} cm kala çarpmadan dur ve buzzer'ı öttür`, (r) => r.stopped && r.collisions === 0 && nearWall(r) <= (stopDist + 10) / 100 && r.beeps.length > 0 && r.visitedAt.has('k2'),
        `Mesafe ${stopDist}'ten küçük olana kadar tekrarla: sol sensör çizgideyse sola, sağdaki çizgideyse sağa, değilse düz git. Sonra dur ve buzzer'ı öttür.`),
    ],
    solution: () => project('Çizgi izleyen', [onStart(
      until(cmp('LT', distance(), stopDist), [followStep(40, -10)]),
      stopMotors(), beep(300),
    )]),
  }
}

// =====================================================================
// 3) Labirent çözücü (kusursuz labirent: tek yol; sağ el kuralı her zaman çıkar)
// =====================================================================
export const CELL = 0.45
export function makeMaze(R: ReturnType<typeof rng>, cols: number, rows: number) {
  // her hücre: sağ ve üst duvar açık mı
  const openE = Array.from({ length: cols }, () => Array(rows).fill(false) as boolean[])
  const openN = Array.from({ length: cols }, () => Array(rows).fill(false) as boolean[])
  const seen = Array.from({ length: cols }, () => Array(rows).fill(false) as boolean[])
  const stack: Array<[number, number]> = [[0, 0]]
  seen[0][0] = true
  while (stack.length) {
    const [c, r] = stack[stack.length - 1]
    const nb = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dc, dr]) => [c + dc, r + dr, dc, dr] as const)
      .filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows && !seen[x][y])
    if (!nb.length) { stack.pop(); continue }
    const [x, y, dc, dr] = R.pick(nb)
    if (dc === 1) openE[c][r] = true
    if (dc === -1) openE[x][y] = true
    if (dr === 1) openN[c][r] = true
    if (dr === -1) openN[x][y] = true
    seen[x][y] = true
    stack.push([x, y])
  }
  const walls: Wall[] = rectWalls(0, 0, cols * CELL, rows * CELL)
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    if (c < cols - 1 && !openE[c][r]) walls.push([r2((c + 1) * CELL), r2(r * CELL), r2((c + 1) * CELL), r2((r + 1) * CELL)])
    if (r < rows - 1 && !openN[c][r]) walls.push([r2(c * CELL), r2((r + 1) * CELL), r2((c + 1) * CELL), r2((r + 1) * CELL)])
  }
  return walls
}

function labirent(t: RoverTask): RoverMission {
  const R = rng(t.seed)
  const [cols, rows] = t.level === 'lise' ? [5, 4] : [4, 3]
  const walls = makeMaze(R, cols, rows)
  const W = cols * CELL, H = rows * CELL
  const ex = (cols - 0.5) * CELL, ey = (rows - 0.5) * CELL
  const patches: Patch[] = [{ x1: ex - 0.15, y1: ey - 0.15, x2: ex + 0.15, y2: ey + 0.15, color: 'yesil' }]
  const scene = (): RobotScene => box('rover-labirent', TASK_TITLES.labirent.tr, W, H, {
    walls, patches, zones: [{ id: 'cikis', label: 'çıkış', kind: 'goal', x: ex, y: ey, r: 0.18 }], pose: { x: CELL / 2, y: CELL / 2, theta: 0 },
  })
  const cell = Math.round(CELL * 100)
  return {
    id: `rover-labirent-${t.seed}`, task: t, chapter: 'donem-sonu', profile: 'rover', info: { hucre: cell, sutun: cols, satir: rows },
    title: TASK_TITLES.labirent.tr,
    intro: `Rover, ${cols}×${rows} hücreli bir labirentin köşesinde. Her hücre ${cell} cm. Sağ el kuralıyla çıkışı bul: her hücrede önce sağa bak, sağ açıksa sağa dön; değilse ileri, o da kapalıysa sola, hepsi kapalıysa geri dön. Zemin yeşil olunca dur ve buzzer'ı öttür.`,
    en: {
      title: TASK_TITLES.labirent.en,
      intro: `The rover is in the corner of a ${cols}×${rows} cell maze. Each cell is ${cell} cm. Find the exit with the right-hand rule: in every cell look right first; if it is open, turn right; otherwise go ahead; if that is closed too, turn left; if all are closed, turn around. Stop and beep when the floor is green.`,
      goals: {
        kural: { text: 'Use the servo, a loop and conditions' },
        cikis: { text: 'Reach the green exit without crashing, stop and beep', hint: `Until green: look right (-90); if more than 30 cm, turn right 90. Otherwise look ahead; if closed, look left (90): open → turn left, closed → turn 180. Then drive ${cell} cm.` },
      },
    },
    scene, runMs: t.level === 'lise' ? 150000 : 100000,
    allowedBlocks: BASE,
    starter: () => project('Labirent', [onStart()]),
    goals: [
      usesBlocks('kural', 'Servo, döngü ve koşulu birlikte kullan', ['rb_servo', 'controls_whileUntil', 'controls_if']),
      goal('cikis', 'Yeşil çıkışa çarpmadan ulaş, dur ve buzzer\'ı öttür', (r) => r.inZone('cikis') && r.stopped && r.collisions === 0 && r.beeps.length > 0,
        `Yeşil olana kadar: sağa bak (-90); 30 cm'den fazlaysa sağa 90 dön. Değilse ileri bak; kapalıysa sola bak (90): açıksa sola dön, kapalıysa 180 dön. Sonra ${cell} cm git.`),
    ],
    solution: () => project('Labirent', [onStart(
      speed(35),
      until(colorIs('yesil'), [
        servo(-90),
        ifThen(cmp('GT', distance(), 30), [servo(0), turn(90, 'right')], [
          servo(0),
          ifThen(cmp('LT', distance(), 30), [
            servo(90),
            ifThen(cmp('GT', distance(), 30), [servo(0), turn(90, 'left')], [servo(0), turn(180, 'left')]),
          ]),
        ]),
        move(cell),
      ]),
      stopMotors(), beep(300),
    )]),
  }
}

// =====================================================================
// 4) Jiroskoplu kare ve park
// =====================================================================
function park(t: RoverTask): RoverMission {
  const R = rng(t.seed)
  const side = R.int(4, 7) * 10
  const s = side / 100
  const W = 2.4, H = 1.8
  const sx = 0.35, sy = 0.35
  // kare: başlangıçtan ileri, sola dönerek; köşeler (sx+s, sy), (sx+s, sy+s), (sx, sy+s)
  const corners: RobotZone[] = [[sx + s, sy], [sx + s, sy + s], [sx, sy + s]].map(([x, y], i) => ({ id: `c${i + 1}`, label: String(i + 1), kind: 'checkpoint', x, y, r: 0.08 }))
  // garaj: kareden sonra başlangıçta, rover sağa (doğuya) bakar; ileri `d` cm, sola dön, `e` cm git
  const d = side + R.int(4, 7) * 10, e = R.int(3, 6) * 10
  const gx = sx + d / 100, gy = sy + e / 100 + 0.02
  const gw = 0.32, gd = 0.36
  const walls: Wall[] = [...rectWalls(0, 0, W, H),
    [gx - gw / 2, gy + gd / 2, gx + gw / 2, gy + gd / 2], [gx - gw / 2, gy - 0.02, gx - gw / 2, gy + gd / 2], [gx + gw / 2, gy - 0.02, gx + gw / 2, gy + gd / 2]]
  const patches: Patch[] = [{ x1: gx - 0.1, y1: gy + 0.02, x2: gx + 0.1, y2: gy + 0.12, color: 'mavi' }]
  const level = t.level
  const tol = level === 'lise' ? 6 : 10
  const scene = (): RobotScene => box('rover-park', TASK_TITLES.park.tr, W, H, {
    walls, patches, zones: [...corners, { id: 'garaj', label: 'garaj', kind: 'goal', x: gx, y: sy + e / 100, r: 0.1 }], pose: { x: sx, y: sy, theta: 0 },
  })
  const heading = (r: DriveBase) => ((((r.theta * 180) / Math.PI) % 360) + 360) % 360
  return {
    id: `rover-park-${t.seed}`, task: t, chapter: 'donem-sonu', profile: 'rover', info: { kenar: side, ileri: d, garaj: e, tolerans: tol },
    title: TASK_TITLES.park.tr,
    intro: `Dört teker dönüşte kayar: "dön" bloğu jiroskop sayesinde doğru açıya döner. Önce kenarı ${side} cm olan bir kare çiz (1, 2, 3 numaralı köşelerden geçip başlangıca dön). Sonra ${d} cm ileri git, sola 90 derece dön, ${e} cm git ve garajda dur. Garajda rover tam yukarı bakmalı (±${tol}°).`,
    en: {
      title: TASK_TITLES.park.en,
      intro: `Four wheels slip when turning: the "turn" block turns to the right angle thanks to the gyro. First draw a square with ${side} cm sides (pass corners 1, 2, 3 and return to the start). Then drive ${d} cm, turn left 90 degrees, drive ${e} cm and stop in the garage. The rover must face straight up in the garage (±${tol}°).`,
      goals: {
        kare: { text: 'Pass corners 1 → 2 → 3' },
        park: { text: `Park in the garage facing up (±${tol}°) without crashing`, hint: `Repeat 4 times: drive ${side}, turn left 90. Then drive ${d}, turn left 90, drive ${e}.` },
      },
    },
    scene, runMs: 70000,
    allowedBlocks: BASE,
    starter: () => project('Park', [onStart()]),
    goals: [
      goal('kare', 'Köşelerden sırayla geç: 1 → 2 → 3', (r) => ['c1', 'c2', 'c3'].every((id, i, a) => r.visitedAt.has(id) && (i === 0 || r.visitedAt.get(id)! > r.visitedAt.get(a[i - 1])!))),
      goal('park', `Garaja çarpmadan, yukarı bakarak (±${tol}°) park et`, (r) => r.inZone('garaj') && r.stopped && r.collisions === 0 && Math.abs(heading(r) - 90) <= tol && r.visitedAt.has('c3'),
        `4 kez tekrarla: ${side} git, sola 90 dön. Sonra ${d} git, sola 90 dön, ${e} git.`),
    ],
    solution: () => project('Park', [onStart(
      speed(40),
      repeat(4, [move(side), turn(90, 'left')]),
      move(d), turn(90, 'left'), move(e),
    )]),
  }
}

// =====================================================================
// 5) Işığı izle
// =====================================================================
function isik(t: RoverTask): RoverMission {
  const R = rng(t.seed)
  const W = 2.4, H = 1.8
  const lamp = { x: r2(R.range(1.2, W - 0.3)), y: r2(R.range(0.3, H - 0.3)) }
  const start = { x: 0.35, y: r2(R.range(0.4, H - 0.4)), theta: r2(R.pick([0, Math.PI / 2, -Math.PI / 2, Math.PI])) }
  const near = 70
  const scene = (): RobotScene => box('rover-isik', TASK_TITLES.isik.tr, W, H, {
    lamp, zones: [{ id: 'lamba', label: 'lamba', kind: 'goal', x: lamp.x, y: lamp.y, r: 0.55 }], pose: start,
  })
  return {
    id: `rover-isik-${t.seed}`, task: t, chapter: 'donem-sonu', profile: 'rover', info: { esik: near },
    title: TASK_TITLES.isik.tr,
    intro: `Odada bir lamba yanıyor; rover nereye baktığını bilmiyor. Sol ve sağ ışık algılayıcıyı (LDR) karşılaştır: hangisi daha aydınlıksa o yana dön. İkisi de karanlıksa (8'den az) yerinde dönerek ışığı ara. Işık ${near}'i geçince dur ve buzzer'ı öttür.`,
    en: {
      title: TASK_TITLES.isik.en,
      intro: `A lamp is on in the room; the rover does not know where it is facing. Compare the left and right light sensors (LDR): turn toward the brighter side. If both are dark (under 8), spin on the spot to search. When the light goes above ${near}, stop and beep.`,
      goals: {
        ldr: { text: 'Use both light sensors' },
        lamba: { text: 'Stop next to the lamp and beep', hint: `Until left + right > ${near * 2}: if both are under 8, spin; else if left > right, curve left; otherwise curve right.` },
      },
    },
    scene, runMs: 40000,
    allowedBlocks: BASE,
    starter: () => project('Işık', [onStart()]),
    goals: [
      usesBlocks('ldr', 'İki ışık algılayıcıyı da kullan', ['rb_ldr']),
      goal('lamba', 'Lambanın yanında dur ve buzzer\'ı öttür', (r) => r.inZone('lamba') && r.stopped && r.collisions === 0 && r.beeps.length > 0,
        `Sol + sağ ${near * 2}'yi geçene kadar: ikisi de 8'den azsa yerinde dön; sol sağdan büyükse sola, değilse sağa kıvrıl.`),
    ],
    solution: () => project('Işık', [onStart(
      until(cmp('GT', arith('ADD', ldr('left'), ldr('right')), near * 2), [
        ifThen(logicOp('AND', cmp('LT', ldr('left'), 8), cmp('LT', ldr('right'), 8)), [motors(-30, 30)], [
          ifThen(cmp('GT', ldr('left'), arith('ADD', ldr('right'), 1)), [motors(15, 45)], [
            ifThen(cmp('GT', ldr('right'), arith('ADD', ldr('left'), 1)), [motors(45, 15)], [motors(45, 45)]),
          ]),
        ]),
      ]),
      stopMotors(), beep(300),
    )]),
  }
}

// =====================================================================
// 6) Kurtarma: çizgi izle, kırmızı işaretleri say, yeşil alanda o kadar öttür
// =====================================================================
function kurtarma(t: RoverTask): RoverMission {
  const R = rng(t.seed)
  const W = 3.2, H = 1.4, cy = H / 2
  const full = wavyPath(R, 0.3, W - 0.45, cy, t.level === 'lise' ? 0.08 : 0.06)
  const count = t.level === 'lise' ? R.int(3, 5) : R.int(2, 4)
  // işaretler eşit aralıklı; işaret yerinde çizgi kesilir, kırmızı kare konur
  const slope = (i: number) => Math.abs(full[i + 1][1] - full[i - 1][1])
  // işaretler eşit aralıklı, en düz yere kaydırılır; iki işaret arası en az 30 cm çizgi kalır
  const idx: number[] = []
  for (let i = 0; i < count; i++) {
    const c = Math.floor(((i + 1) / (count + 1)) * (full.length - 12)) + 6
    const lo = Math.max(c - 6, (idx[i - 1] ?? -99) + 15)
    let best = Math.max(c, lo)
    for (let j = lo; j <= c + 6; j++) if (slope(j) < slope(best)) best = j
    idx.push(best)
  }
  const gap = 2
  const lines: Array<Array<[number, number]>> = []
  let from = 0
  const patches: Patch[] = []
  for (const i of idx) {
    lines.push(full.slice(from, i - gap + 1))
    const [mx, my] = full[i]
    patches.push({ x1: mx - 0.035, y1: my - 0.06, x2: mx + 0.035, y2: my + 0.06, color: 'kirmizi' })
    from = i + gap
  }
  const end = full[full.length - 1]
  lines.push(full.slice(from, full.length - 6))
  const gx = end[0], gyy = end[1]
  patches.push({ x1: gx - 0.12, y1: gyy - 0.15, x2: gx + 0.2, y2: gyy + 0.15, color: 'yesil' })
  const scene = (): RobotScene => box('rover-kurtarma', TASK_TITLES.kurtarma.tr, W, H, {
    lines, lineWidth: LINE_W, patches, zones: [{ id: 'guvenli', label: 'güvenli alan', kind: 'goal', x: gx + 0.04, y: gyy, r: 0.2 }], pose: { x: 0.3, y: cy, theta: 0 },
  })
  return {
    id: `rover-kurtarma-${t.seed}`, task: t, chapter: 'donem-sonu', profile: 'rover', info: { isaret: '?' },
    title: TASK_TITLES.kurtarma.tr,
    intro: 'Çizgiyi izleyerek güvenli alana git. Yolda çizginin kesildiği yerlerde kırmızı işaretler var: her biri kurtarılacak bir kişi. Kaç tane olduğunu bilmiyorsun; renk sensörüyle say (aynı işareti iki kez sayma). Yeşil alana gelince dur ve buzzer\'ı saydığın kadar öttür.',
    en: {
      title: TASK_TITLES.kurtarma.en,
      intro: 'Follow the line to the safe area. Where the line is broken there are red marks: each one is a person to rescue. You do not know how many; count them with the color sensor (do not count the same mark twice). When you reach the green area, stop and beep as many times as you counted.',
      goals: {
        say: { text: 'Count with a variable' },
        alan: { text: 'Stop in the green area without crashing' },
        sayi: { text: 'Beep exactly as many times as there are red marks', hint: 'Keep a variable "on red": count only when you first enter red (red now, but not before). At green: repeat "count" times: beep, wait.' },
      },
    },
    scene, runMs: 90000,
    allowedBlocks: BASE,
    starter: () => project('Kurtarma', [onStart()]),
    goals: [
      usesBlocks('say', 'Bir değişkenle say', ['math_change']),
      goal('alan', 'Yeşil alanda çarpmadan dur', (r) => r.inZone('guvenli') && r.stopped && r.collisions === 0),
      goal('sayi', 'Buzzer\'ı kırmızı işaret sayısı kadar öttür', (r) => r.inZone('guvenli') && r.stopped && r.beeps.length === count && r.beeps.every((q) => Math.hypot(q.x - gx - 0.04, q.y - gyy) < 0.25),
        'Bir "kırmızıda" değişkeni tut: yalnız kırmızıya ilk girdiğinde say (şimdi kırmızı ama önceden değil). Yeşilde "sayı" kez tekrarla: öttür, bekle.'),
    ],
    solution: () => project('Kurtarma', [onStart(
      setVar('sayi', 0), setVar('kirmizida', 0),
      until(colorIs('yesil'), [
        followStep(32, -12),
        ifThen(colorIs('kirmizi'), [ifThen(cmp('EQ', getVar('kirmizida'), 0), [changeVar('sayi', 1), setVar('kirmizida', 1)])], [setVar('kirmizida', 0)]),
      ]),
      move(8), stopMotors(),
      repeat(getVar('sayi'), [beep(200), b('mk_pause', { i: { MS: 150 } })]),
    )]),
  }
}

// =====================================================================
const BUILD: Record<TaskKind, (t: RoverTask) => RoverMission> = { kasif, cizgi, labirent, park, isik, kurtarma }

/** Kişiye özel görev. */
export function roverMission(t: RoverTask): RoverMission {
  if (t.kind !== 'kasif') return BUILD[t.kind](t)
  // kâşif sahnesi rastgele engellerle kurulur; nadiren sıkışık çıkabilir. Hazır çözüm geçemezse aynı tohumdan türeyen
  // sıradaki düzen denenir (belirlenimci: öğretmen ve öğrenci aynı sahneyi görür). Kimlik ve görev numarası değişmez.
  for (let k = 0; k < 6; k++) {
    const m = kasif({ ...t, seed: k === 0 ? t.seed : (Math.imul(t.seed, 2654435761) + k) >>> 1 })
    if (k === 5 || evaluateMission(m, m.solution()).done) return { ...m, id: `rover-kasif-${t.seed}`, task: t }
  }
  throw new Error('erişilmez')
}

/** Alıştırma: her türün sabit tohumlu, ortaokul düzeyi sürümü (herkes için aynı sahne). */
export const PRACTICE_SEEDS: Record<TaskKind, number> = { kasif: 101, cizgi: 202, labirent: 303, park: 404, isik: 505, kurtarma: 606 }
export const practiceMissions = (level: TaskLevel = 'orta'): RoverMission[] =>
  (Object.keys(BUILD) as TaskKind[]).map((kind) => ({ ...roverMission({ kind, seed: PRACTICE_SEEDS[kind], level }), id: `rover-${kind}` }))

// kullanılmayan yardımcıları dışarıda bırakma uyarısını sustur
void whileLoop; void not
