// Drone Lab aşamaları: tek simülasyon ekranının (Mekanik → Elektronik → Ayar → Bloklar → Python → Serbest uçuş) tanımları.
// DOM yok. URL: /muhendislik/drone/lab?asama=mekanik|elektronik|ayar|bloklar|python|ucus&gorev=...
import { droneUnitOutcomeId } from '@/lib/learning/outcomes/drone'

export type Lang = 'tr' | 'en'
export interface Bi { tr: string; en: string }
export const bi = (tr: string, en: string): Bi => ({ tr, en })

export const STAGE_IDS = ['mekanik', 'elektronik', 'ayar', 'bloklar', 'python', 'ucus'] as const
export type StageId = (typeof STAGE_IDS)[number]
/** İlk üç aşama ortak atölye sahnesinde geçer; sonrakiler uçuş bileşenlerini aynı kabukta açar. */
export const WORKSHOP_STAGES: readonly StageId[] = ['mekanik', 'elektronik', 'ayar']

export interface StageDef {
  id: StageId
  n: number
  title: Bi
  /** Şeritte kısa ad. */ short: Bi
  /** Öğrenme olayının kazanımlarına eşlenen ünite numaraları (Ünite 5-6 mekanik/elektronik, 7-8 ayar, 10 blok, 10/12 Python, 3-4/9 uçuş). */
  units: number[]
  itemId: string
  intro: Bi
}

export const STAGES: Record<StageId, StageDef> = {
  mekanik: { id: 'mekanik', n: 1, title: bi('Mekanik montaj', 'Mechanical assembly'), short: bi('Mekanik', 'Mechanics'), units: [5, 6], itemId: 'drone.lab.mekanik', intro: bi('Gövdeyi seç, motorları ve pervaneleri tak.', 'Pick the frame, fit motors and propellers.') },
  elektronik: { id: 'elektronik', n: 2, title: bi('Elektronik', 'Electronics'), short: bi('Elektronik', 'Electronics'), units: [5, 6], itemId: 'drone.lab.elektronik', intro: bi('Stack, alıcı, kamera ve bataryayı tak; uyumluluğu denetle.', 'Fit the stack, receiver, camera and battery; check compatibility.') },
  ayar: { id: 'ayar', n: 3, title: bi('Ayar ve test', 'Setup and test'), short: bi('Ayar', 'Setup'), units: [7, 8], itemId: 'drone.lab.ayar', intro: bi('Motor sırası ve yönü testi, failsafe, sonuç kartı.', 'Motor order and direction test, failsafe, result card.') },
  bloklar: { id: 'bloklar', n: 4, title: bi('Bloklarla uç', 'Fly with blocks'), short: bi('Bloklar', 'Blocks'), units: [10], itemId: 'drone.lab.bloklar', intro: bi('Hazır blok programlarını çalıştır, sonra değiştir.', 'Run ready-made block programs, then change them.') },
  python: { id: 'python', n: 5, title: bi('Python', 'Python'), short: bi('Python', 'Python'), units: [10, 12], itemId: 'drone.lab.python', intro: bi('Aynı drone\'u Python koduyla uçur.', 'Fly the same drone with Python code.') },
  ucus: { id: 'ucus', n: 6, title: bi('Serbest uçuş', 'Free flight'), short: bi('Uçuş', 'Flight'), units: [3, 4, 9], itemId: 'drone.lab.ucus', intro: bi('Kumandayla kendi drone\'unla parkuru uç.', 'Fly the course with your own drone using the sticks.') },
}

export const isStageId = (s: unknown): s is StageId => typeof s === 'string' && (STAGE_IDS as readonly string[]).includes(s)
export const stageOutcomeIds = (s: StageId): string[] => STAGES[s].units.map(droneUnitOutcomeId)

export const LAB_BASE = '/muhendislik/drone/lab'
/** Lab bağlantısı: ?asama=...&gorev=... */
export function labHref(stage: StageId, gorev?: string): string {
  return `${LAB_BASE}?asama=${stage}${gorev ? `&gorev=${encodeURIComponent(gorev)}` : ''}`
}

/** URL parametrelerinden aşama ve görev (geçersiz → null). */
export function parseLabQuery(asama?: string | null, gorev?: string | null): { stage: StageId | null; gorev: string | null } {
  return { stage: isStageId(asama) ? asama : null, gorev: gorev && /^[a-z0-9-]{1,30}$/.test(gorev) ? gorev : null }
}
export const nextStage = (s: StageId): StageId | null => STAGE_IDS[STAGE_IDS.indexOf(s) + 1] ?? null
