// Kıskaçlı robot kiti: 2WD şasi, SG90 servo kıskaç, HC-SR04, IR renk sensörü, tampon, Arduino Uno + L298N.
import type { RobotKit } from '../kit'
import { KISKAC_ASSEMBLY } from './kiskac/assembly'
import { kiskacIno } from './kiskac/ino'
import { KISKAC_BENCH, KISKAC_WIRING } from './kiskac/three'
import { KISKAC_KINDS, KISKAC_TITLES, kiskacMission, kiskacPractice } from './kiskac/missions'
import { KISKAC_DEFAULT_PINS, KISKAC_PIN_ROLES, analyzeKiskacWiring, kiskacProfile, referenceKiskacCircuit, starterKiskacCircuit } from './kiskac/wiring'

export const kiskacKit: RobotKit = {
  id: 'kiskac',
  emoji: '🦾',
  title: { tr: 'Kıskaçlı Robot', en: 'Gripper Robot' },
  summary: { tr: 'İki tekerli, önde servo kıskaçlı taşıyıcı: küpü bulur, tutar, rengine göre ayıklar ve teslim eder.', en: 'Two-wheel carrier with a servo gripper: finds, grabs, sorts and delivers cubes.' },
  baseProfile: 'kiskac',
  taskKinds: KISKAC_KINDS,
  taskTitles: KISKAC_TITLES,
  assembly: KISKAC_ASSEMBLY,
  pinRoles: KISKAC_PIN_ROLES,
  defaultPins: KISKAC_DEFAULT_PINS,
  starterCircuit: starterKiskacCircuit,
  referenceCircuit: referenceKiskacCircuit,
  analyzeWiring: analyzeKiskacWiring,
  profile: kiskacProfile,
  mission: kiskacMission,
  practice: kiskacPractice,
  ino: kiskacIno,
  // arena yok: yazılım blok editöründe, deneme simülasyon adımında
  three: { assembly: KISKAC_BENCH, wiring: KISKAC_WIRING },
}
