// Öğrenme çekirdeği ortak tipleri. Saf TS: tarayıcıya, sunucuya ve depoya bağlı değil. Ayrıntı: docs/ogrenme/MIMARI.md

export type Lang = 'tr' | 'en'
export interface LText { tr: string; en: string }

/** Kimlikler küçük harf, nokta ve tire: 'drone.s1.kuvvet-dengesi', 'drone.u05.q2'. */
export const ID_RE = /^[a-z0-9][a-z0-9._-]{0,79}$/

/** Bloom (gözden geçirilmiş) bilişsel düzeyleri, 1-6. */
export const BLOOM = ['hatirla', 'anla', 'uygula', 'coz-analiz', 'degerlendir', 'yarat'] as const
export type Bloom = (typeof BLOOM)[number]

/** Güven derecesi: 1 kararsızım, 2 emin, 3 çok eminim. Sorulmadıysa undefined (2 sayılır). */
export type Confidence = 1 | 2 | 3

/** Öğrencinin tek bir madde (quiz sorusu) cevabı. Olay günlüğü bu kayıtların eklenmesiyle büyür (append-only). */
export interface AttemptEvent {
  /** İstemcinin ürettiği tekil kimlik (yeniden gönderimde tekilleştirme). */
  id: string
  itemId: string
  outcomeIds: string[]
  correct: boolean
  confidence?: Confidence
  /** Seçilen şık sırası (çoktan seçmeli). */
  chosen?: number
  /** Sayısal sorularda girilen sayı (`chosen` yerine); doğruluk sunucuda `tolerance` ile hesaplanır. */
  value?: number
  /** Seçilen çeldiricinin yanlış-kavram etiketi. */
  distractor?: string
  /** Cevaplama süresi, ms. */
  ms?: number
  /** Kaynak ders/araç: 'drone-quiz' gibi. */
  source: string
  /** ISO 8601 */
  at: string
}

export interface MasteryCell {
  /** Beta(alpha, beta) parametreleri; önsel Beta(1,1). */
  a: number
  b: number
  /** Etkili olay sayısı. */
  n: number
  /** Son kanıt, ISO. */
  at: string
}

export interface ReviewCard {
  itemId: string
  outcomeIds: string[]
  /** Kararlılık: hatırlama olasılığının %90'a düştüğü gün sayısı. */
  s: number
  /** Zorluk 1 (kolay) - 10 (zor). */
  d: number
  reps: number
  lapses: number
  /** ISO */
  last: string
  /** ISO */
  due: string
}

/** Bir öğrencinin türetilmiş durumu. Olay günlüğünden yeniden hesaplanabilir. */
export interface LearnerState {
  v: 1
  mastery: Record<string, MasteryCell>
  reviews: Record<string, ReviewCard>
}

export const emptyState = (): LearnerState => ({ v: 1, mastery: {}, reviews: {} })
