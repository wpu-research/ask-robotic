'use client'
// Tarayıcı bağlayıcısı: localStorage deposu + değişim olayı + gecikmeli senkron. Bileşenler yalnız bunu çağırır.
import { useMemo, useSyncExternalStore } from 'react'
import { createLearningStore, newEventId, LEARNING_KEY, parseStored, type LearningStore } from './store'
import { syncLearning } from './sync'
import { emptyState, type AttemptEvent, type LearnerState } from './types'

const EVENT = 'learning-update'
const SYNC_DELAY_MS = 4000
let store: LearningStore | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let syncOff = false // misafir ya da sunucu devre dışı: bu oturumda bir daha deneme

export function browserStore(): LearningStore {
  return (store ??= createLearningStore({
    getItem: (k) => localStorage.getItem(k),
    setItem: (k, v) => localStorage.setItem(k, v),
    removeItem: (k) => localStorage.removeItem(k),
  }))
}

const notify = () => { try { window.dispatchEvent(new Event(EVENT)) } catch { /* sunucu tarafı */ } }

function scheduleSync() {
  if (syncOff || timer) return
  timer = setTimeout(async () => {
    timer = undefined
    const r = await syncLearning(browserStore())
    if (r.status === 'guest' || r.status === 'disabled') syncOff = true
    else if (r.status === 'ok') { notify(); scheduleSync() }
  }, SYNC_DELAY_MS)
}

/** Bir cevabı kaydeder (id ve zaman damgası otomatik). Asla atmaz; kayıt başarısızsa sessizce geçer. */
export function recordAttempt(ev: Omit<AttemptEvent, 'id' | 'at'> & { id?: string; at?: string }): void {
  try {
    browserStore().record({ ...ev, id: ev.id ?? newEventId(), at: ev.at ?? new Date().toISOString() })
    notify()
    scheduleSync()
  } catch { /* öğrenme kaydı hiçbir zaman sayfayı bozmaz */ }
}

/** Çıkışta çağrılmalı (paylaşılan cihazda önceki öğrencinin verisi sonrakine sızmasın). */
export function clearLocalLearning() { browserStore().clear(); notify() }

const raw = () => { try { return localStorage.getItem(LEARNING_KEY) ?? '' } catch { return '' } }
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb); window.addEventListener('storage', cb)
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb) }
}
/** B1 için: yerel öğrenme durumu (sunucuda ve ilk çizimde boş; hidrasyon uyumu). */
export function useLearnerState(): LearnerState {
  const s = useSyncExternalStore(subscribe, raw, () => '')
  return useMemo(() => (s ? parseStored(s).state : emptyState()), [s])
}
