// Rover dönem sonu projesi: görev atama, durum geçişleri, rubrik. Saf modül (DB yok).

/** Kişiye atanabilen görev türleri; sahnesi tohumla üretilir (lib/rover/scenes.ts). */
export const TASK_KINDS = ['kasif', 'cizgi', 'labirent', 'park', 'isik', 'kurtarma'] as const
export type TaskKind = (typeof TASK_KINDS)[number]
export type TaskLevel = 'orta' | 'lise'
export interface RoverTask { kind: TaskKind; seed: number; level: TaskLevel }

export const TASK_TITLES: Record<TaskKind, { tr: string; en: string }> = {
  kasif: { tr: 'Engelden kaçan kâşif', en: 'Obstacle-avoiding explorer' },
  cizgi: { tr: 'Engel bekleyen çizgi izleyen', en: 'Line follower that waits at obstacles' },
  labirent: { tr: 'Labirent çözücü', en: 'Maze solver' },
  park: { tr: 'Jiroskoplu park', en: 'Gyro parking' },
  isik: { tr: 'Işığı izle', en: 'Follow the light' },
  kurtarma: { tr: 'Kurtarma görevi', en: 'Rescue mission' },
}

/** Sınıf düzeyi 9 ve üstü lise; bilinmiyorsa ortaokul. */
export const levelFor = (gradeLevel: number | null | undefined): TaskLevel => (gradeLevel != null && gradeLevel >= 9 ? 'lise' : 'orta')

/** 31 bitlik pozitif tohum. */
export const newSeed = (rand: () => number = Math.random) => 1 + Math.floor(rand() * 0x7ffffffe)

/** Sınıfta en az atanmış türlerden biri rastgele seçilir: türler dengeli dağılır. */
export function pickKind(counts: Partial<Record<string, number>>, rand: () => number = Math.random, exclude?: TaskKind): TaskKind {
  const pool = TASK_KINDS.filter((k) => k !== exclude)
  const min = Math.min(...pool.map((k) => counts[k] ?? 0))
  const least = pool.filter((k) => (counts[k] ?? 0) === min)
  return least[Math.floor(rand() * least.length) % least.length]
}

export function isTask(v: unknown): v is RoverTask {
  const t = v as RoverTask
  return !!t && typeof t === 'object' && (TASK_KINDS as readonly string[]).includes(t.kind) && Number.isInteger(t.seed) && (t.level === 'orta' || t.level === 'lise')
}

// ---------------- durum ----------------
export type RoverStatus = 'taslak' | 'teslim' | 'notlandi' | 'iade'
/** Öğrenci yalnız taslak ve iade edilen projeyi düzenler. */
export const canEdit = (s: string) => s === 'taslak' || s === 'iade'
export const canSubmit = canEdit
/** Öğretmen teslim edilmiş (ya da yeniden notlamak için notlanmış) projeyi notlar. */
export const canGrade = (s: string) => s === 'teslim' || s === 'notlandi'

// ---------------- rubrik ----------------
export const RUBRIC = [
  { id: 'mekanik', tr: 'Mekanik', en: 'Mechanics', weight: 15 },
  { id: 'elektronik', tr: 'Elektronik', en: 'Electronics', weight: 20 },
  { id: 'yazilim', tr: 'Yazılım', en: 'Software', weight: 25 },
  { id: 'senaryo', tr: 'Senaryo', en: 'Scenario', weight: 25 },
  { id: 'rapor', tr: 'Rapor', en: 'Report', weight: 15 },
] as const
export type RubricId = (typeof RUBRIC)[number]['id']

/** Her ölçüt 0-100; eksik ya da geçersizse null. Sonuç ağırlıklı ortalama (tam sayı). */
export function gradeOf(r: unknown): { grade: number; rubric: Record<RubricId, number> } | null {
  if (!r || typeof r !== 'object') return null
  const out = {} as Record<RubricId, number>
  let sum = 0
  for (const c of RUBRIC) {
    const v = (r as Record<string, unknown>)[c.id]
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) return null
    out[c.id] = Math.round(v)
    sum += out[c.id] * c.weight
  }
  return { grade: Math.round(sum / 100), rubric: out }
}

/** Senaryo sonucundan öğretmene önerilen senaryo puanı: tamamlanan hedef oranı, süre sınırı aşılmadıysa tam. */
export function suggestScenario(done: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((100 * Math.max(0, Math.min(done, total))) / total)
}

/** Kaydedilen veri boyut sınırı (bayt, JSON). */
export const MAX_DATA_BYTES = 400_000
export const MAX_REPORT_BYTES = 200_000
