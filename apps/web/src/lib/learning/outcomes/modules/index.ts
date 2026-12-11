// DB modüllerinin hafta/ders kazanımları (kısa ad başına bir dosya; her biri haftaların bir bölümünü kapsar).
import { moduleOutcomes } from '../course-modules'
import * as SCRATCHJR_1 from './scratchjr-1'
import * as SCRATCH_1 from './scratch-1'
import * as ARDUINO_1 from './arduino-1'
import * as ARDUINO_2 from './arduino-2'
import * as SENSORLER_1 from './sensorler-1'
import * as SENSORLER_2 from './sensorler-2'
import * as ROBOTIK_1 from './robotik-1'
import * as ROBOTIK_2 from './robotik-2'
import * as AI_1 from './ai-1'
import * as AI_2 from './ai-2'
import * as MIKRO_1 from './mikro-1'
import * as MIKRO_2 from './mikro-2'
import * as OYUN_1 from './oyun-1'
import * as OYUN_2 from './oyun-2'
import * as YZ_1 from './yz-1'
import * as RG_1 from './rg-1'

export const MODULE_OUTCOMES = [
  ...moduleOutcomes(SCRATCHJR_1.COURSE, SCRATCHJR_1.WEEKS),
  ...moduleOutcomes(SCRATCH_1.COURSE, SCRATCH_1.WEEKS),
  ...moduleOutcomes(ARDUINO_1.COURSE, ARDUINO_1.WEEKS),
  ...moduleOutcomes(ARDUINO_2.COURSE, ARDUINO_2.WEEKS),
  ...moduleOutcomes(SENSORLER_1.COURSE, SENSORLER_1.WEEKS),
  ...moduleOutcomes(SENSORLER_2.COURSE, SENSORLER_2.WEEKS),
  ...moduleOutcomes(ROBOTIK_1.COURSE, ROBOTIK_1.WEEKS),
  ...moduleOutcomes(ROBOTIK_2.COURSE, ROBOTIK_2.WEEKS),
  ...moduleOutcomes(AI_1.COURSE, AI_1.WEEKS),
  ...moduleOutcomes(AI_2.COURSE, AI_2.WEEKS),
  ...moduleOutcomes(MIKRO_1.COURSE, MIKRO_1.WEEKS),
  ...moduleOutcomes(MIKRO_2.COURSE, MIKRO_2.WEEKS),
  ...moduleOutcomes(OYUN_1.COURSE, OYUN_1.WEEKS),
  ...moduleOutcomes(OYUN_2.COURSE, OYUN_2.WEEKS),
  ...moduleOutcomes(YZ_1.COURSE, YZ_1.WEEKS),
  ...moduleOutcomes(RG_1.COURSE, RG_1.WEEKS),
]
