// Drone dersinin 24 ünitesi (6 seviye), seviyeye göre dosyalara bölünmüş:
//   S1 (1-4)   units-s1.ts + units-s1-yeni.ts
//   S2 (5-9)   units-s2.ts + units-s2-yeni.ts (6, 7) + units-s2b-yeni.ts (8, 9)
//   S3 (10-14) units-s3.ts + units-s3-yeni.ts
//   S4-6       units-s456.ts (şimdilik yalnız eski içerik: 15, 17, 23, 24; kalanlar henüz yazılmadı)
import type { Unit } from './course'
import { UNITS_S1 } from './units-s1'
import { UNITS_S1_YENI } from './units-s1-yeni'
import { UNIT5 } from './units-s2'
import { UNITS_S2_YENI } from './units-s2-yeni'
import { UNITS_S2B_YENI } from './units-s2b-yeni'
import { UNITS_S3 } from './units-s3'
import { UNITS_S3_YENI } from './units-s3-yeni'
import { UNITS_S456 } from './units-s456'

export const UNITS_DATA: Unit[] = [...UNITS_S1, ...UNITS_S1_YENI, UNIT5, ...UNITS_S2_YENI, ...UNITS_S2B_YENI, ...UNITS_S3, ...UNITS_S3_YENI, ...UNITS_S456].sort((a, b) => a.n - b.n)
