// Ustalık: kazanım başına Beta(alpha, beta). HMGS modeli (MIMARI §2-G): her cevap kanıttır; güven derecesi kanıtın ağırlığını belirler.
// Güvenle verilen yanlış (yanlış kavram) kararsız yanlıştan (bilmiyorum) daha çok düşürür; güvenle verilen doğru daha çok yükseltir.
import type { Confidence, MasteryCell } from './types'

export const PRIOR = { a: 1, b: 1 } as const

/** Güven → kanıt ağırlığı. Doğruda güven artınca ağırlık artar (şans eseri doğru ihtimali azalır); yanlışta da artar (yanlış kavram). */
export const WEIGHT_CORRECT: Record<Confidence, number> = { 1: 0.6, 2: 1, 3: 1.3 }
export const WEIGHT_WRONG: Record<Confidence, number> = { 1: 0.6, 2: 1, 3: 1.5 }

export type MasteryLevel = 'baslangic' | 'gelisiyor' | 'ustalasti'

export const newCell = (at: string): MasteryCell => ({ a: PRIOR.a, b: PRIOR.b, n: 0, at })

export function updateMastery(cell: MasteryCell | undefined, correct: boolean, confidence: Confidence | undefined, at: string): MasteryCell {
  const c = cell ?? newCell(at)
  const w = (correct ? WEIGHT_CORRECT : WEIGHT_WRONG)[confidence ?? 2]
  return { a: c.a + (correct ? w : 0), b: c.b + (correct ? 0 : w), n: c.n + 1, at: at > c.at ? at : c.at }
}

export const mean = (c: Pick<MasteryCell, 'a' | 'b'>) => c.a / (c.a + c.b)
export const variance = (c: Pick<MasteryCell, 'a' | 'b'>) => (c.a * c.b) / ((c.a + c.b) ** 2 * (c.a + c.b + 1))
/** Belirsizlik: standart sapma (0-0.29). Kanıt arttıkça düşer. */
export const uncertainty = (c: Pick<MasteryCell, 'a' | 'b'>) => Math.sqrt(variance(c))
/** Yaklaşık %95 tek yönlü alt sınır (normal yaklaşım); "emin olarak en az bu kadar biliyor". */
export const lowerBound = (c: Pick<MasteryCell, 'a' | 'b'>) => Math.max(0, mean(c) - 1.645 * uncertainty(c))

/** Eşikler: ustalaştı = alt sınır ≥ 0.6 ve ortalama ≥ 0.8 (en az ~4 doğru ardışık güvenle ulaşılır; tek şanslı doğru yetmez).
 *  gelişiyor = en az 2 olay ve ortalama ≥ 0.5. Aksi başlangıç. */
export const MASTERED = { lower: 0.6, mean: 0.8 } as const
export const DEVELOPING = { mean: 0.5, minN: 2 } as const

export function levelOf(cell: MasteryCell | undefined): MasteryLevel {
  if (!cell || cell.n === 0) return 'baslangic'
  if (mean(cell) >= MASTERED.mean && lowerBound(cell) >= MASTERED.lower) return 'ustalasti'
  if (cell.n >= DEVELOPING.minN && mean(cell) >= DEVELOPING.mean) return 'gelisiyor'
  return 'baslangic'
}

export const LEVEL_LABEL: Record<MasteryLevel, { tr: string; en: string }> = {
  baslangic: { tr: 'Başlangıç', en: 'Starting' },
  gelisiyor: { tr: 'Gelişiyor', en: 'Developing' },
  ustalasti: { tr: 'Ustalaştı', en: 'Mastered' },
}
