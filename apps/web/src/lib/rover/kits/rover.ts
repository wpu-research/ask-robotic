// 4WD Arduino Rover kiti: mevcut rover modüllerini (assembly, wiring, missions, ino) RobotKit arayüzüne bağlar.
import { ASSEMBLY_STEPS, type RoverPins, type WiringResult } from '../contract'
import { SLOTS, STEPS } from '../assembly'
import { analyzeRoverWiring, referenceRoverCircuit, roverProfile, starterRoverCircuit } from '../wiring'
import { practiceMissions, roverMission } from '../missions'
import { DEFAULT_PINS, roverIno } from '../ino'
import { PIN_ROLES } from '../contract'
import { TASK_KINDS, TASK_TITLES, type RoverTask } from '../task'
import { roverArena } from '../arena-task'
import { ROVER_BENCH, ROVER_BOXES, ROVER_TRAY, ROVER_WIRING } from './rover-3d'
import type { KitMission, KitWiring, RobotKit } from '../kit'

export const roverKit: RobotKit = {
  id: 'rover',
  emoji: '🚙',
  title: { tr: '4WD Arduino Rover', en: '4WD Arduino Rover' },
  summary: { tr: 'Dört tekerli, iki katlı keşif aracı: mesafe, çizgi, renk, ışık ve jiroskop.', en: 'Four-wheel two-deck explorer: distance, line, colour, light and gyro.' },
  baseProfile: 'rover',
  taskKinds: TASK_KINDS,
  taskTitles: TASK_TITLES,
  assembly: { order: ASSEMBLY_STEPS, steps: STEPS, slots: SLOTS, boxes: ROVER_BOXES, tray: ROVER_TRAY },
  three: { assembly: ROVER_BENCH, wiring: ROVER_WIRING, arena: roverArena },
  pinRoles: PIN_ROLES,
  defaultPins: DEFAULT_PINS,
  starterCircuit: starterRoverCircuit,
  referenceCircuit: referenceRoverCircuit,
  analyzeWiring: (c) => analyzeRoverWiring(c) as unknown as KitWiring,
  profile: (w) => roverProfile(w as unknown as WiringResult),
  mission: (t) => roverMission({ kind: t.kind, seed: t.seed, level: t.level } as RoverTask) as unknown as KitMission,
  practice: (level) => practiceMissions(level) as unknown as KitMission[],
  ino: (code, pins, o) => roverIno(code, pins as RoverPins, o),
}
