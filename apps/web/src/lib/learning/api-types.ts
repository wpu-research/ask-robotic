// İstemci ↔ sunucu senkron sözleşmesi (POST /api/learning/sync, GET /api/learning/state). İki tarafın ortak tipi ve doğrulaması.
import { z } from 'zod'
import { ID_RE, type AttemptEvent, type LearnerState } from './types'

export const MAX_EVENTS_PER_SYNC = 100

const id = z.string().regex(ID_RE)
export const attemptSchema = z.object({
  id: z.string().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/),
  itemId: id,
  outcomeIds: z.array(id).min(1).max(8),
  correct: z.boolean(),
  confidence: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  chosen: z.number().int().min(0).max(9).optional(),
  value: z.number().finite().min(-1e12).max(1e12).optional(),
  distractor: id.optional(),
  ms: z.number().int().min(0).max(3_600_000).optional(),
  source: z.string().regex(ID_RE),
  at: z.string().datetime({ offset: true }),
}) satisfies z.ZodType<AttemptEvent>

export const syncRequestSchema = z.object({ events: z.array(attemptSchema).max(MAX_EVENTS_PER_SYNC) })
export type SyncRequest = z.infer<typeof syncRequestSchema>

/** 'ok': olaylar işlendi, `state` sunucudaki tam durum (istemci bunu esas alır). 'disabled': sunucuda veritabanı yok, yerel çalışmaya devam. */
export type SyncResponse =
  | { status: 'ok'; accepted: number; duplicates: number; state: LearnerState }
  | { status: 'disabled' }
  | { status: 'guest' }

/** POST /api/learning/check: sunucu cevap anahtarıyla değerlendirir (anahtar istemci paketinde bulunmaz). */
export const checkRequestSchema = z.object({
  itemId: id,
  chosen: z.number().int().min(0).max(9).optional(),
  /** Sayısal madde için girilen sayı; `chosen` ile birlikte gönderilmez. */
  value: z.number().finite().min(-1e12).max(1e12).optional(),
  lang: z.enum(['tr', 'en']).optional(),
}).strict().refine((r) => (r.chosen === undefined) !== (r.value === undefined), { message: 'chosen ya da value' })
export type CheckRequest = z.infer<typeof checkRequestSchema>
/** Sayısal maddede `answer` doğru sayıdır; `unit` varsa birimi. */
export type CheckResponse = { correct: boolean; answer: number; why: string; unit?: string }
