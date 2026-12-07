// Drone mühendisliği dersi (büyükler için): PARÇA + SİMÜLASYON + YAZILIM, 24 ünite (6 seviye), TR/EN. Donanım yok; her şey tarayıcıda
// ve ileri öğrenci için Gazebo + PX4 SITL + ROS 2'de. Yapı ESOF 323 haftalarıyla aynı (kod bloğu ve test bileşenleri ortak).
import type { DroneSimId } from '@/components/drone/sim-meta'
import type { SimId } from '@/components/robotik/sim-meta'
import type { CodeBlock, QuizItem } from '@/lib/robotik/course'
import type { DronePartKey } from './parts'
import { UNITS_DATA } from './units'

export type Lang = 'tr' | 'en'
export type Pillar = 'parca' | 'sim' | 'yazilim'
export interface UnitText {
  title: string
  /** Kart ve tablo için tek cümle. */
  summary: string
  goals: string[]
  /** Ders notu (HTML, depodaki sabit içerik). */
  notes: string
  code: CodeBlock[]
  /** Simülasyonda yapılacak görev. */
  lab: string
  pitfalls: string[]
  /** Yazılım mühendisliği bağlantısı (HTML). */
  se: string
  quiz: QuizItem[]
}
export interface Unit {
  n: number
  pillars: Pillar[]
  sims: DroneSimId[]
  simCfg?: Partial<Record<DroneSimId, Record<string, string>>>
  /** ESOF 323'ten yeniden kullanılan simülasyonlar. */
  esofSims?: SimId[]
  parts: DronePartKey[]
  /** Dersin ilgili araç sayfası (uçuş, garaj, kod...): simülasyon görevi bu sayfaya yönlendirir. */
  labHref?: string
  tr: UnitText
  en: UnitText
}

/** Müfredattaki toplam ünite sayısı (6 seviye). */
export const DRONE_UNIT_TOTAL = 24
/** Eski 10 ünitelik numaralamadan 24 ünitelik müfredata (PLAN §2). Eski /unite/N adresleri bu eşlemeyle /ders/M'e kalıcı yönlenir (next.config.ts). */
export const OLD_UNIT_REDIRECTS: Record<number, number> = { 1: 2, 2: 5, 3: 5, 4: 11, 5: 12, 6: 13, 7: 15, 8: 17, 9: 23, 10: 24 }
/** 6 seviye (PLAN §2). Ünite numaraları sürekli aralıklardır. */
export const LEVELS: readonly { n: number; units: readonly [number, number]; tr: string; en: string }[] = [
  { n: 1, units: [1, 4], tr: 'Drone\'u tanı (kod yok)', en: 'Get to know the drone (no code)' },
  { n: 2, units: [5, 9], tr: 'Garaj: drone\'u topla (3B montaj)', en: 'Garage: build the drone (3D assembly)' },
  { n: 3, units: [10, 14], tr: 'Uçuş kontrolü (ilk kod: Python)', en: 'Flight control (first code: Python)' },
  { n: 4, units: [15, 18], tr: 'Seyrüsefer ve haberleşme', en: 'Navigation and communication' },
  { n: 5, units: [19, 22], tr: 'Gören drone', en: 'A drone that sees' },
  { n: 6, units: [23, 24], tr: 'Gerçeğe geçiş ve bitirme', en: 'Going real and finishing' },
]
export const levelOf = (n: number) => LEVELS.find((l) => n >= l.units[0] && n <= l.units[1])
export const UNITS: readonly Unit[] = UNITS_DATA
export const unitHref = (n: number) => `/muhendislik/drone/ders/${n}`
export const unitOf = (n: number): Unit | undefined => UNITS.find((u) => u.n === n)

export const PILLAR_TEXT: Record<Pillar, { tr: string; en: string }> = {
  parca: { tr: 'Parça', en: 'Parts' },
  sim: { tr: 'Simülasyon', en: 'Simulation' },
  yazilim: { tr: 'Yazılım', en: 'Software' },
}

/** Ders künyesi. */
export const DRONE_COURSE = {
  tr: {
    title: 'Drone mühendisliği',
    lede: 'Bir multirotoru parçalarından, fiziğinden ve yazılımından öğren: gövde, motor, ESC, LiPo ve uçuş kontrolcüsü; itki, PID ve sensör füzyonu; PX4, MAVLink, MAVSDK ve ROS 2. Donanım gerekmez: yedi simülasyon ve araç sayfaları tarayıcıda çalışır, ileri adımlar Gazebo + PX4 SITL\'de. 24 ünite 6 seviyede ilerler: drone\'u tanı, garajda topla, uçuş kontrolü, seyrüsefer ve haberleşme, gören drone, gerçeğe geçiş; bitirmede TEKNOFEST tarzı görevler ve sertifika var.',
    level: 'Büyükler için · lise son sınıf, üniversite ve meslekten öğrenenler',
    prereq: 'Ön koşul: temel Python ya da C++, lise fiziği (kuvvet, enerji). Mühendislik yolunun 1–7. seviyeleri yardımcıdır ama şart değildir.',
  },
  en: {
    title: 'Drone engineering',
    lede: 'Learn a multirotor through its parts, its physics and its software: frame, motor, ESC, LiPo and flight controller; thrust, PID and sensor fusion; PX4, MAVLink, MAVSDK and ROS 2. No hardware needed: seven simulations and the tool pages run in your browser, advanced steps in Gazebo + PX4 SITL. The 24 units run over 6 levels: get to know the drone, build it in the garage, flight control, navigation and communication, a drone that sees, and going real; the finish has TEKNOFEST-style tasks and a certificate.',
    level: 'For adults · final-year high school, university and working learners',
    prereq: 'Prerequisites: basic Python or C++, high-school physics (force, energy). Levels 1–7 of the engineering path help but are not required.',
  },
} as const
