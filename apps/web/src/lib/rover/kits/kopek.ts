// Robot köpek kiti: dört bacak × (kalça + diz) = 8 SG90, PCA9685 servo sürücü, MPU6050, HC-SR04, buzzer.
// Parçalar lib/rover/kopek/ altında (model: montaj + kablolama + profil, missions, ino).
import type { RobotKit } from '../kit'
import { KOPEK_ASSEMBLY, KOPEK_DEFAULT_PINS, KOPEK_PIN_ROLES, analyzeKopekWiring, kopekProfile, referenceKopekCircuit, starterKopekCircuit } from '../kopek/model'
import { KOPEK_TASK_KINDS, KOPEK_TASK_TITLES, kopekMission, kopekPractice } from '../kopek/missions'
import { kopekIno } from '../kopek/ino'
import { KOPEK_BENCH, KOPEK_WIRING } from './kopek-3d'

export const kopekKit: RobotKit = {
  id: 'kopek',
  emoji: '🐕',
  title: { tr: 'Robot Köpek (dört bacak)', en: 'Robot Dog (quadruped)' },
  summary: { tr: '8 servolu dört bacaklı robot: yürüyüş türü seçimi, jiroskopla denge, mesafe sensörüyle engel.', en: 'Eight-servo quadruped: gait choice, gyro balance and obstacle sensing.' },
  baseProfile: 'kopek',
  taskKinds: KOPEK_TASK_KINDS,
  taskTitles: KOPEK_TASK_TITLES,
  assembly: KOPEK_ASSEMBLY,
  pinRoles: KOPEK_PIN_ROLES,
  defaultPins: KOPEK_DEFAULT_PINS,
  starterCircuit: starterKopekCircuit,
  referenceCircuit: referenceKopekCircuit,
  analyzeWiring: analyzeKopekWiring,
  profile: kopekProfile,
  mission: kopekMission,
  practice: kopekPractice,
  ino: kopekIno,
  three: { assembly: KOPEK_BENCH, wiring: KOPEK_WIRING },
}
