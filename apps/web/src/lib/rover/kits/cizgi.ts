// Çizgi izleyen robot kiti: 2 motorlu + sarhoş tekerli şasi, iki IR çizgi sensörü, Arduino Uno + L298N, LED ve buzzer.
// Simülatör yalnız iki çizgi sensörü desteklediği için 5'li dizi yerine 2 sensör kullanılır.
import type { RobotKit } from '../kit'
import { BOXES, ORDER, SLOTS, STEPS, TRAY } from './cizgi/assembly'
import { ino } from './cizgi/ino'
import { KINDS, mission, practice, TITLES } from './cizgi/missions'
import { CIZGI_BENCH, CIZGI_WIRING } from './cizgi/three'
import { analyzeWiring, DEFAULT_PINS, PIN_ROLES, profile, referenceCircuit, starterCircuit } from './cizgi/wiring'

export const cizgiKit: RobotKit = {
  id: 'cizgi',
  emoji: '〰️',
  title: { tr: 'Çizgi izleyen robot', en: 'Line-following robot' },
  summary: { tr: 'İki motorlu, sarhoş tekerli hafif robot: altında iki kızılötesi çizgi sensörü, LED ve buzzer.', en: 'Light two-motor robot with a caster: two infrared line sensors underneath, an LED and a buzzer.' },
  baseProfile: 'gezgin',
  taskKinds: KINDS,
  taskTitles: TITLES,
  assembly: { order: ORDER, steps: STEPS, slots: SLOTS, boxes: BOXES, tray: TRAY },
  three: { assembly: CIZGI_BENCH, wiring: CIZGI_WIRING },
  pinRoles: PIN_ROLES,
  defaultPins: DEFAULT_PINS,
  starterCircuit,
  referenceCircuit,
  analyzeWiring,
  profile,
  mission,
  practice,
  ino,
}
