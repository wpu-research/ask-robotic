// İstemci deposu (misafir): durum + gönderilmemiş olay kuyruğu, tek JSON olarak localStorage'ta. Saf: depolama enjekte edilir (test için).
// Kişisel veri yok: ad/e-posta tutulmaz, yalnız kazanım/madde kimlikleri ve cevaplar.
import { applyAll, applyAttempt } from './engine'
import { emptyState, type AttemptEvent, type LearnerState } from './types'

export const LEARNING_KEY = 'learning:v1'
/** Gönderilemeyen olay kuyruğu sınırı; aşılırsa en eski olaylar düşer (durum yine de yerelde güncel kalır). */
export const MAX_PENDING = 500

export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
export interface StoredLearning { v: 1; state: LearnerState; pending: AttemptEvent[] }

export const emptyStored = (): StoredLearning => ({ v: 1, state: emptyState(), pending: [] })

/** Bozuk/yabancı metinde boş döner. Yalnız yapıyı denetler; hücre değerlerine güvenmeden okuma tarafı sayısal alanları yine kullanır. */
export function parseStored(raw: string | null | undefined): StoredLearning {
  if (!raw) return emptyStored()
  try {
    const o = JSON.parse(raw) as Partial<StoredLearning> | null
    if (!o || o.v !== 1 || !o.state || o.state.v !== 1 || typeof o.state.mastery !== 'object' || typeof o.state.reviews !== 'object' || !Array.isArray(o.pending)) return emptyStored()
    return { v: 1, state: o.state, pending: o.pending.filter((e) => e && typeof e.id === 'string' && Array.isArray(e.outcomeIds)) }
  } catch { return emptyStored() }
}

export interface LearningStore {
  read(): StoredLearning
  /** Cevabı yerel duruma uygular ve gönderim kuyruğuna ekler. */
  record(ev: AttemptEvent): StoredLearning
  /** Sunucu gönderilen olayları kabul etti: kuyruktan düş, durumu sunucununkine eşitle (kuyrukta kalanlar üstüne yeniden uygulanır). */
  acknowledge(sentIds: readonly string[], serverState: LearnerState): StoredLearning
  /** Çıkışta ya da cihaz paylaşımında yerel öğrenme verisini siler. */
  clear(): void
}

export function createLearningStore(kv: KV, key = LEARNING_KEY): LearningStore {
  const read = () => { try { return parseStored(kv.getItem(key)) } catch { return emptyStored() } }
  const write = (s: StoredLearning) => { try { kv.setItem(key, JSON.stringify(s)) } catch { /* gizli pencere vb.: kaydedilemez */ } return s }
  return {
    read,
    record(ev) {
      const cur = read()
      if (cur.pending.some((p) => p.id === ev.id)) return cur
      const pending = [...cur.pending, ev].slice(-MAX_PENDING)
      return write({ v: 1, state: applyAttempt(cur.state, ev), pending })
    },
    acknowledge(sentIds, serverState) {
      const sent = new Set(sentIds)
      const pending = read().pending.filter((p) => !sent.has(p.id))
      return write({ v: 1, state: applyAll(serverState, pending), pending })
    },
    clear() { try { kv.removeItem(key) } catch { /* yok say */ } },
  }
}

/** Tekil olay kimliği (tarayıcıda crypto.randomUUID, yoksa rastgele). */
export function newEventId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto
  if (c?.randomUUID) return c.randomUUID()
  return `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`
}
