// ESOF 301 final: görev atama, durum, rubrik. Saf modül.
import { OS_KINDS, OS_RUBRIC, type OsKind, type OsRubricId, type OsTask } from './contract'

export const isOsTask = (v: unknown): v is OsTask => {
  const t = v as OsTask
  return !!t && typeof t === 'object' && (OS_KINDS as readonly string[]).includes(t.kind) && Number.isInteger(t.seed)
}
export const newSeed = (rand: () => number = Math.random) => 1 + Math.floor(rand() * 0x7ffffffe)

/** Sınıfta en az atanan başlıklardan biri: 10 başlık dengeli dağılır. */
export function pickOsKind(counts: Partial<Record<string, number>>, rand: () => number = Math.random, exclude?: string): OsKind {
  const pool = OS_KINDS.filter((k) => k !== exclude)
  const min = Math.min(...pool.map((k) => counts[k] ?? 0))
  const least = pool.filter((k) => (counts[k] ?? 0) === min)
  return least[Math.floor(rand() * least.length) % least.length]
}

export const canEdit = (s: string) => s === 'taslak' || s === 'iade'
export const canGrade = (s: string) => s === 'teslim' || s === 'notlandi'

export function osGradeOf(r: unknown): { grade: number; rubric: Record<OsRubricId, number> } | null {
  if (!r || typeof r !== 'object') return null
  const out = {} as Record<OsRubricId, number>
  let sum = 0
  for (const c of OS_RUBRIC) {
    const v = (r as Record<string, unknown>)[c.id]
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) return null
    out[c.id] = Math.round(v)
    sum += out[c.id] * c.weight
  }
  return { grade: Math.round(sum / 100), rubric: out }
}
