// Drone dersinin 24 ünitesi (6 seviye), seviyeye göre dosyalara bölünmüş:
//   S1 (1-4)   units-s1.ts + units-s1-yeni.ts
//   S2 (5-9)   units-s2.ts + units-s2-yeni.ts (6, 7) + units-s2b-yeni.ts (8, 9)
//   S3 (10-14) units-s3.ts + units-s3-yeni.ts
//   S4 (15-18) units-s4-yeni.ts (15, 16) + units-s4b-yeni.ts (17, 18)
//   S5 (19-22) units-s5-yeni.ts (19, 20) + units-s5b-yeni.ts (21, 22)
//   S6 (23-24) units-s456.ts
import type { Unit } from './course'
import { UNITS_S1 } from './units-s1'
import { UNITS_S1_YENI } from './units-s1-yeni'
import { UNIT5 } from './units-s2'
import { UNITS_S2_YENI } from './units-s2-yeni'
import { UNITS_S2B_YENI } from './units-s2b-yeni'
import { UNITS_S3 } from './units-s3'
import { UNITS_S3_YENI } from './units-s3-yeni'
import { UNITS_S4_YENI } from './units-s4-yeni'
import { UNITS_S4B_YENI } from './units-s4b-yeni'
import { UNITS_S456 } from './units-s456'
import { UNITS_S5_YENI } from './units-s5-yeni'
import { UNITS_S5B_YENI } from './units-s5b-yeni'

export const UNITS_DATA: Unit[] = [...UNITS_S1, ...UNITS_S1_YENI, UNIT5, ...UNITS_S2_YENI, ...UNITS_S2B_YENI, ...UNITS_S3, ...UNITS_S3_YENI, ...UNITS_S4_YENI, ...UNITS_S4B_YENI, ...UNITS_S5_YENI, ...UNITS_S5B_YENI, ...UNITS_S456].sort((a, b) => a.n - b.n)
