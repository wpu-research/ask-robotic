import { describe, expect, it, vi } from 'vitest'
import { createLearningStore, parseStored, MAX_PENDING, LEARNING_KEY, type KV } from './store'
import { syncLearning } from './sync'
import { attemptSchema, syncRequestSchema } from './api-types'
import { normalizeEvents } from './server'
import { applyAll } from './engine'
import { emptyState, type AttemptEvent } from './types'

const mem = (): KV & { m: Map<string, string> } => { const m = new Map<string, string>(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) } }
const ev = (i: number, correct = true): AttemptEvent => ({ id: `evt-${i}-abcdef`, itemId: 'drone.u01.q1', outcomeIds: ['drone.u01'], correct, source: 'drone-quiz', at: '2026-12-07T10:00:00.000Z' })

describe('yerel depo', () => {
  it('kaydeder, tekilleştirir, kuyruğu sınırlar', () => {
    const s = createLearningStore(mem())
    s.record(ev(1)); s.record(ev(1)); s.record(ev(2, false))
    const r = s.read()
    expect(r.pending).toHaveLength(2)
    expect(r.state.mastery['drone.u01'].n).toBe(2)
    for (let i = 0; i < MAX_PENDING + 20; i++) s.record(ev(100 + i))
    expect(s.read().pending).toHaveLength(MAX_PENDING)
  })
  it('bozuk metinde boş döner', () => {
    expect(parseStored('{bozuk')).toEqual({ v: 1, state: emptyState(), pending: [] })
    expect(parseStored('{"v":2}').pending).toEqual([])
  })
  it('acknowledge: sunucu durumu esas, uçuştaki yeni olaylar üstüne uygulanır', () => {
    const s = createLearningStore(mem())
    s.record(ev(1)); const sent = s.read().pending.map((e) => e.id)
    const server = applyAll(emptyState(), [ev(1)])
    s.record(ev(2)) // gönderim sırasında yeni cevap
    const after = s.acknowledge(sent, server)
    expect(after.pending.map((e) => e.id)).toEqual([ev(2).id])
    expect(after.state.mastery['drone.u01'].n).toBe(2)
  })
  it('clear', () => { const k = mem(); const s = createLearningStore(k); s.record(ev(1)); s.clear(); expect(k.m.has(LEARNING_KEY)).toBe(false) })
})

describe('senkron', () => {
  const res = (status: number, body: unknown) => ({ status, ok: status >= 200 && status < 300, json: async () => body }) as Response
  it('idle / guest / disabled / hata / ok', async () => {
    const s = createLearningStore(mem())
    const f = vi.fn()
    expect(await syncLearning(s, f as never)).toEqual({ status: 'idle' })
    s.record(ev(1))
    expect(await syncLearning(s, (async () => res(401, { status: 'guest' })) as never)).toEqual({ status: 'guest' })
    expect(await syncLearning(s, (async () => res(200, { status: 'disabled' })) as never)).toEqual({ status: 'disabled' })
    expect(await syncLearning(s, (async () => res(503, {})) as never)).toEqual({ status: 'error' })
    expect(await syncLearning(s, (async () => { throw new Error('ağ') }) as never)).toEqual({ status: 'error' })
    expect(s.read().pending).toHaveLength(1) // hiçbiri kuyruğu düşürmedi
    const state = applyAll(emptyState(), [ev(1)])
    expect(await syncLearning(s, (async () => res(200, { status: 'ok', accepted: 1, duplicates: 0, state })) as never)).toEqual({ status: 'ok', sent: 1 })
    expect(s.read().pending).toHaveLength(0)
  })
})

describe('sözleşme ve sunucu', () => {
  it('şema geçerliyi alır, kötüyü reddeder', () => {
    expect(attemptSchema.safeParse(ev(1)).success).toBe(true)
    expect(attemptSchema.safeParse({ ...ev(1), confidence: 4 }).success).toBe(false)
    expect(attemptSchema.safeParse({ ...ev(1), outcomeIds: [] }).success).toBe(false)
    expect(attemptSchema.safeParse({ ...ev(1), itemId: 'DROP TABLE' }).success).toBe(false)
    expect(syncRequestSchema.safeParse({ events: Array.from({ length: 101 }, (_, i) => ev(i)) }).success).toBe(false)
  })
  it('zaman damgası: gelecek şimdiye çekilir, çok eski atılır', () => {
    const now = new Date('2026-12-07T12:00:00.000Z')
    const out = normalizeEvents([{ ...ev(1), at: '2027-06-01T00:00:00.000Z' }, { ...ev(2), at: '2020-01-01T00:00:00.000Z' }, ev(3)], now)
    expect(out.map((e) => e.at)).toEqual([now.toISOString(), '2026-12-07T10:00:00.000Z'])
  })
})
