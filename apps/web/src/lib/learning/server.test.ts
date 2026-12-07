import { describe, expect, it } from 'vitest'
import type { ItemKey, KeyResolver } from './answer-key'
import { syncEvents } from './server'
import type { AttemptEvent } from './types'

const key: ItemKey = {
  slug: 'drone', unit: 1, index: 0, answer: 1, optionCount: 4,
  tag: { itemId: 'drone.u01.q1', outcomeIds: ['drone.u01'] },
  quiz: { tr: { q: '', options: [], answer: 1, why: '' }, en: { q: '', options: [], answer: 1, why: '' } },
}
const resolve: KeyResolver = (id) => (id === 'drone.u01.q1' ? key : undefined)

/** Drizzle zincirini taklit eden sahte DB: eklenen olay satırlarını ve ustalık yazımını yakalar. */
function fakeDb() {
  const log = { events: [] as Record<string, unknown>[], masteryWrites: 0 }
  const rows = (v: unknown) => (Array.isArray(v) ? v : [v]) as Record<string, unknown>[]
  const sel = { from: () => ({ where: () => Promise.resolve([]) }) }
  const tx = {
    select: () => sel,
    insert: () => ({
      values: (v: unknown) => {
        const isEvents = rows(v)[0] && 'clientId' in rows(v)[0]
        if (isEvents) log.events.push(...rows(v)); else log.masteryWrites++
        return { onConflictDoNothing: () => ({ returning: () => Promise.resolve(rows(v).map((r) => ({ clientId: r.clientId }))) }), onConflictDoUpdate: () => Promise.resolve() }
      },
    }),
  }
  const db = { ...tx, transaction: (fn: (t: typeof tx) => Promise<void>) => fn(tx) }
  return { db: db as never, log }
}
const ev = (o: Partial<AttemptEvent>): AttemptEvent => ({ id: 'evt-00000001', itemId: 'drone.u01.q1', outcomeIds: ['drone.u01'], correct: true, chosen: 0, source: 'bugun', at: '2026-12-08T10:00:00.000Z', ...o })
const now = new Date('2026-12-08T10:01:00.000Z')

describe('syncEvents: sunucu tarafı değerlendirme', () => {
  it('yanlış şık + correct:true beyanı → kayıt correct=false, verified=true', async () => {
    const { db, log } = fakeDb()
    await syncEvents(db, 'u1', [ev({ chosen: 0, correct: true })], now, undefined, resolve)
    expect(log.events[0]).toMatchObject({ correct: false, verified: true })
    expect(log.masteryWrites).toBeGreaterThan(0)
  })
  it('doğru şık → correct=true verified=true', async () => {
    const { db, log } = fakeDb()
    await syncEvents(db, 'u1', [ev({ chosen: 1, correct: false })], now, undefined, resolve)
    expect(log.events[0]).toMatchObject({ correct: true, verified: true })
  })
  it('seçimsiz sahte doğru: günlükte correct=false, verified=false; ustalık yazılmaz', async () => {
    const { db, log } = fakeDb()
    await syncEvents(db, 'u1', [ev({ chosen: undefined, correct: true })], now, undefined, resolve)
    expect(log.events[0]).toMatchObject({ correct: false, verified: false })
    expect(log.masteryWrites).toBe(0)
  })
  it('tamamlama kaynağı: verified=false ama ustalığa girer', async () => {
    const { db, log } = fakeDb()
    await syncEvents(db, 'u1', [ev({ itemId: 'makine-ogrenmesi.u01.q1', source: 'bitirdim', chosen: undefined })], now, undefined, resolve)
    expect(log.events[0]).toMatchObject({ correct: true, verified: false })
    expect(log.masteryWrites).toBeGreaterThan(0)
  })
})
