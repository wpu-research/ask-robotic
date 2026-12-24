// Rover görevini Arduino IDE'sinde (gerçek C++ → avr8js → arena) çalıştırmak için köprü. Saf modül.
// Sahne ve ölçüler `missions.ts`ten gelir; pinler öğrencinin kablolamasından (`wiring.ts`): ters bağlı motor ters döner,
// bağlı olmayan sensör sahnede yoktur. Hedefler arena anlık görüntüsüyle ölçülür.
import type { MotorPins, RoverConfig } from '@ask/sim'
import { angleDiffDeg, codeHas, stopped } from '../arena/goals'
import type { ArenaGoal, ArenaGoalCtx, RoverScene, RoverSnapshot, Zone } from '../arena/types'
import { ROBOT_PROFILES, type RobotProfile } from '../mikro/robot'
import type { RobotMission } from '../mikro/robot-missions'
import type { RoverPins, WiringResult } from './contract'
import { roverIno } from './ino'
import type { KitMission, KitWiring } from './kit'
import { BLANK_SKETCH, type KitArena, type KitModelId } from './kit3d'
import type { RoverMission } from './missions'
import { roverProfile } from './wiring'

/** IDE'de çözülebilen görev türleri (rover'ın bütün görevleri). */
export const ARENA_KINDS = ['kasif', 'cizgi', 'labirent', 'park', 'isik', 'kurtarma'] as const
export const isArenaKind = (kind: string): boolean => (ARENA_KINDS as readonly string[]).includes(kind)

type Pin = number
/** 'D5' → 5, 'A0' → 14 (Uno dijital numarası). */
const pinNo = (v: string | null | undefined): Pin | undefined => {
  const m = /^([DA])(\d+)$/.exec(v ?? '')
  if (!m) return undefined
  return m[1] === 'D' ? Number(m[2]) : 14 + Number(m[2])
}

/** Kablolamadan benzetim donanımı. Hiçbir kabloya bağlı olmayan bir pin "ölü" girişler için kullanılır (hep LOW). */
export function roverHardware(w: WiringResult): { hardware: NonNullable<RoverScene['hardware']>; sensors: RoverScene['sensors'] } {
  const p = w.pins
  const prof = roverProfile(w)
  const used = new Set(Object.values(p).map((v) => pinNo(v)).filter((v) => v !== undefined))
  const spare = [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 14, 15, 16, 17].find((n) => !used.has(n)) ?? 13
  const side = (en: string | null, a: string | null, b: string | null, dead: boolean | undefined, invert: boolean | undefined): MotorPins => {
    const e = dead ? spare : pinNo(en) ?? spare
    const x = pinNo(a) ?? spare, y = pinNo(b) ?? spare
    return invert ? { en: e, in1: y, in2: x } : { en: e, in1: x, in2: y }
  }
  const has = (s: string) => (w.sensors as string[]).includes(s)
  const trig = pinNo(p.TRIG), echo = pinNo(p.ECHO)
  const ultrasonic: RoverConfig['ultrasonic'] = has('distance') && trig !== undefined && echo !== undefined
    ? { trig, echo, beamDeg: 30, ...(has('servo') && pinNo(p.SERVO) !== undefined ? { servo: pinNo(p.SERVO) } : {}) } : undefined
  // çizgi modülleri: önde, ortanın 1,5 cm solu ve sağı. Analog pine bağlıysa hem analogRead hem digitalRead çalışır.
  const mount = ROBOT_PROFILES.rover.mounts?.line ?? { x: 0.085, y: 0 }
  const lineSensors: NonNullable<RoverConfig['lineSensors']> = []
  const lineDigital: Pin[] = []
  if (has('line')) {
    for (const [role, dy] of [['LINE_L', 0.015], ['LINE_R', -0.015]] as const) {
      const n = pinNo(p[role])
      if (n === undefined) continue
      if (n >= 14) { lineSensors.push({ pin: n - 14, kind: 'analog', x: mount.x, y: dy }); lineDigital.push(n) }
      else { lineSensors.push({ pin: n, kind: 'digital', x: mount.x, y: dy }); lineDigital.push(n) }
    }
  }
  const bumper = has('force') ? pinNo(p.BUMPER) : undefined
  // renk sensörü I2C hattında (kablolama denetimi SDA/SCL'yi A4/A5'te ister); LDR'ler analog kanalda
  const colorSensor = has('color') ? { ...(ROBOT_PROFILES.rover.mounts?.color ?? { x: 0.04, y: 0 }) } : undefined
  const adc = (v: string | null) => { const n = pinNo(v); return n !== undefined && n >= 14 ? n - 14 : undefined }
  const ldrL = has('ldr') ? adc(p.LDR_L) : undefined, ldrR = has('ldr') ? adc(p.LDR_R) : undefined
  const ldrs = ldrL !== undefined || ldrR !== undefined ? { left: ldrL, right: ldrR } : undefined
  return {
    hardware: {
      motors: { left: side(p.ENA, p.IN1, p.IN2, prof.deadL, prof.invertL), right: side(p.ENB, p.IN3, p.IN4, prof.deadR, prof.invertR) },
      ultrasonic, lineSensors: lineSensors.length ? lineSensors : undefined, lineDigital,
      bumpers: bumper !== undefined ? { left: bumper } : undefined,
      buzzer: has('buzzer') ? pinNo(p.BUZZER) : undefined,
      colorSensor, ldrs,
    },
    sensors: { line: lineSensors.length > 0, ultrasonic: !!ultrasonic, bumpers: bumper !== undefined, imu: has('gyro'), color: !!colorSensor, ldr: !!ldrs },
  }
}

/** Kit görevinden arena sahnesi: fizik profili, donanım ve 3B model kimliği kitten gelir. */
export function arenaScene(m: RobotMission, hw: ReturnType<KitArena['hardware']>, robot: { profile: RobotProfile; model: KitModelId }, en = false): RoverScene {
  const s = m.scene()
  const prof = robot.profile
  const zones: Zone[] = s.zones.filter((z) => z.kind !== 'penalty').map((z) => ({ id: z.id, label: z.label, kind: z.kind as Zone['kind'], x: z.x, y: z.y, r: z.r }))
  return {
    kind: 'rover', id: m.id, title: en ? m.en.title : m.title, width: s.width, height: s.height,
    walls: s.walls, lines: s.lines, lineWidth: s.lineWidth, patches: s.patches, lamp: s.lamp, pose: s.pose, zones,
    sensors: hw.sensors, hardware: hw.hardware, model: robot.model,
    // deadband 0: güç ile hız doğru orantılı (kodda "git" süreyle yol tahmin eder: tam hızda ~34 cm/sn)
    extra: { wheelBase: prof.wheelBase, wheelRadius: prof.wheelDiameter / 2, radius: prof.radius, maxOmega: (prof.maxDegPerS * Math.PI) / 180, tau: prof.tauS, deadband: 0 },
    timeLimitS: Math.round(m.runMs / 1000),
  }
}

/** Görev sahnesi (arena biçimi). Fizik, blok benzetimindeki rover profiliyle aynı ölçülerdedir. */
export const roverArenaScene = (m: RoverMission, w: WiringResult, en = false): RoverScene =>
  arenaScene(m, roverHardware(w), { profile: ROBOT_PROFILES.rover, model: 'rover-kit' }, en)

type R = ArenaGoalCtx<RoverSnapshot>
const num = (m: RoverMission, k: string) => Number(m.info[k])

/** Görevin hedefleri (kimlikler ve metinler blok görevindekiyle aynı; ölçüm arena anlık görüntüsünden). */
export function roverArenaGoals(m: RoverMission, en = false): ArenaGoal[] {
  const text = (id: string) => {
    const g = m.goals.find((x) => x.id === id)
    const e = m.en.goals?.[id]
    return { text: (en ? e?.text : undefined) ?? g?.text ?? id, hint: (en ? e?.hint : undefined) ?? g?.hint }
  }
  const goal = (id: string, check: (c: R) => boolean, behavior = true): ArenaGoal => ({ id, ...text(id), behavior, check })
  const kind = m.task.kind
  if (kind === 'kasif') {
    const minPath = num(m, 'yol') / 100, runS = num(m, 'sure')
    return [
      goal('servo', codeHas(/servoBak\s*\(|\.write\s*\(/), false),
      goal('yol', ({ snap }) => snap.distanceM >= minPath),
      goal('temiz', ({ snap }) => snap.timeS >= runS && snap.collisions === 0 && snap.distanceM >= minPath, false),
    ]
  }
  if (kind === 'cizgi') {
    const stopCm = num(m, 'durma')
    const both = (c: { code: string }) => codeHas(/cizgide\s*\(|LINE_[LR]/)(c) && codeHas(/mesafeCm\s*\(|pulseIn\s*\(/)(c)
    return [
      goal('cizgi', both, false),
      goal('yol', ({ snap }) => snap.visited.has('k1') && snap.visited.has('k2')),
      goal('dur', ({ snap }) => stopped(snap) && snap.collisions === 0 && snap.frontTrueCm <= stopCm + 10 && (snap.beeps ?? 0) > 0 && snap.visited.has('k2'), false),
    ]
  }
  if (kind === 'park') {
    const tol = num(m, 'tolerans')
    return [
      goal('kare', ({ snap }) => ['c1', 'c2', 'c3'].every((id) => snap.visited.has(id))),
      goal('park', ({ snap }) => snap.inZone.has('garaj') && stopped(snap) && snap.collisions === 0 && Math.abs(angleDiffDeg(snap.thetaDeg, 90)) <= tol && snap.visited.has('c3'), false),
    ]
  }
  // çıkış / lamba / güvenli alan: bölgede, durmuş, çarpmamış
  const arrived = (zone: string) => ({ snap }: R) => snap.inZone.has(zone) && stopped(snap) && snap.collisions === 0
  if (kind === 'labirent') {
    const rule = (c: { code: string }) => codeHas(/servoBak\s*\(|\.write\s*\(/)(c) && codeHas(/\b(?:while|for)\s*\(/)(c) && codeHas(/\bif\s*\(/)(c)
    return [
      goal('kural', rule, false),
      goal('cikis', (c) => arrived('cikis')(c) && (c.snap.beeps ?? 0) > 0, false),
    ]
  }
  if (kind === 'isik') {
    const both = (c: { code: string }) => codeHas(/isik\s*\(\s*SOL|LDR_L/)(c) && codeHas(/isik\s*\(\s*SAG|LDR_R/)(c)
    return [
      goal('ldr', both, false),
      goal('lamba', (c) => arrived('lamba')(c) && (c.snap.beeps ?? 0) > 0, false),
    ]
  }
  if (kind === 'kurtarma') {
    const count = m.scene().patches.filter((q) => q.color === 'kirmizi').length
    return [
      goal('say', codeHas(/\+\+|\+=|=\s*\w+\s*\+\s*1\b/), false),
      goal('alan', arrived('guvenli'), false),
      // 1 sn sessizlik: sayı tamamlanınca değil, ötme bitince ölçülür (fazla öttüren geçemesin)
      goal('sayi', (c) => arrived('guvenli')(c) && c.snap.beeps === count && (c.snap.beepAgeS ?? 0) >= 1, false),
    ]
  }
  return []
}

const HIDDEN_FN = new Set(['setup', 'loop', 'i2cYaz', 'i2cOku', 'gyroBaslat', 'yonGuncelle'])

/** Başlangıç kodu: öğrencinin pinleri + görevin gerektirdiği hazır fonksiyonlar; setup/loop gövdesi boş. */
export function roverSkeleton(m: RoverMission, pins: RoverPins, en = false): string {
  const sol = m.solution?.()
  if (!sol) return 'void setup() {\n}\n\nvoid loop() {\n}\n'
  const title = en ? m.en.title : m.title
  const probe = roverIno(sol, pins, { title, skeleton: { intro: '', setup: [], loop: [] } }).code
  const fns = [...probe.matchAll(/^(?:void|float|bool|int) (\w+)\(([^)]*)\)/gm)].filter((x) => !HIDDEN_FN.has(x[1])).map((x) => `${x[1]}(${x[2].replace(/\b(?:float|bool|int|byte) /g, '')})`)
  return roverIno(sol, pins, {
    title,
    skeleton: {
      intro: en ? 'Starter code for the Arduino Uno. The pins come from your own wiring; the functions below are ready to use.' : 'Arduino Uno başlangıç kodu. Pinler senin kablolamandan gelir; aşağıdaki fonksiyonlar kullanıma hazır.',
      setup: [en ? 'Code that runs once goes here.' : 'Bir kez çalışacak kodun buraya.'],
      loop: [
        en ? 'Code that solves your task goes here (repeats forever).' : 'Görevini çözen kodun buraya (sürekli tekrarlanır).',
        `${en ? 'Ready functions' : 'Hazır fonksiyonlar'}: ${fns.join(', ')}`,
      ],
    },
  }).code
}

/** YALNIZ TEST ve öğretmen anahtarı: görevin hazır çözümü, verilen pinlerle Arduino C++ olarak. */
export const roverSolutionSketch = (m: RoverMission, pins: RoverPins): string => (m.solution ? roverIno(m.solution(), pins, { title: m.title }).code : '')

const asMission = (m: KitMission) => m as unknown as RoverMission
const asWiring = (w: KitWiring) => w as unknown as WiringResult

/** Rover'ın Arduino IDE + arena köprüsü (`roverKit.three.arena`). */
export const roverArena: KitArena = {
  kinds: ARENA_KINDS,
  model: 'rover-kit',
  noun: { tr: 'rover', en: 'rover' },
  sketchFile: 'rover.ino',
  blankSketch: BLANK_SKETCH,
  skeleton: (m, pins, en) => roverSkeleton(asMission(m), pins as RoverPins, en),
  hardware: (w) => roverHardware(asWiring(w)),
  scene: (m, w, en) => roverArenaScene(asMission(m), asWiring(w), en),
  goals: (m, en) => roverArenaGoals(asMission(m), en),
}
