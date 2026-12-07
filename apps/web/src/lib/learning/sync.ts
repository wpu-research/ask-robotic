// Misafir (localStorage) → giriş yapmış (DB) senkronu. Saf: fetch enjekte edilir.
// Davranış: 401 → 'guest' (yerelde kal), sunucu 'disabled' → yerelde kal, ağ/5xx hatası → kuyruk durur ve sonra yeniden denenir.
import { MAX_EVENTS_PER_SYNC, type SyncResponse } from './api-types'
import type { LearningStore } from './store'

export type SyncResult =
  | { status: 'ok'; sent: number }
  | { status: 'idle' }
  | { status: 'guest' }
  | { status: 'disabled' }
  | { status: 'error' }

export const SYNC_URL = '/api/learning/sync'

export async function syncLearning(store: LearningStore, fetchFn: typeof fetch = fetch, url = SYNC_URL): Promise<SyncResult> {
  const pending = store.read().pending
  if (!pending.length) return { status: 'idle' }
  const batch = pending.slice(0, MAX_EVENTS_PER_SYNC)
  try {
    const res = await fetchFn(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ events: batch }), credentials: 'same-origin' })
    if (res.status === 401) return { status: 'guest' }
    if (!res.ok) return { status: 'error' }
    const body = (await res.json()) as SyncResponse
    if (body.status === 'disabled') return { status: 'disabled' }
    if (body.status !== 'ok') return { status: 'guest' }
    store.acknowledge(batch.map((e) => e.id), body.state)
    return { status: 'ok', sent: batch.length }
  } catch { return { status: 'error' } }
}
