'use client'
import { useMemo, useSyncExternalStore } from 'react'
import { NAME_KEY, PROGRESS_KEY, parseProgress, recordQuiz, serializeProgress, type QuizProgress } from './certificate'

// Drone dersi quiz ilerlemesi tarayıcıda (localStorage) tutulur; sunucuya gönderilmez.
const EVENT = 'drone-quiz'
const raw = () => { try { return localStorage.getItem(PROGRESS_KEY) ?? '' } catch { return '' } }
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb) }
}

/** Sunucuda ve ilk çizimde boş kayıt (hidrasyon uyumu için). */
export function useQuizProgress(): QuizProgress {
  const s = useSyncExternalStore(subscribe, raw, () => '')
  return useMemo(() => parseProgress(s), [s])
}

export function saveQuizResult(n: number, right: number, total: number) {
  try {
    const next = recordQuiz(parseProgress(raw()), n, right, total, new Date())
    localStorage.setItem(PROGRESS_KEY, serializeProgress(next))
  } catch { /* gizli pencere vb.: kaydedilemez, sayfa yine çalışır */ }
  window.dispatchEvent(new Event(EVENT))
}

export function resetQuizProgress() {
  try { localStorage.removeItem(PROGRESS_KEY) } catch { /* yok say */ }
  window.dispatchEvent(new Event(EVENT))
}

export const loadName = (): string => { try { return localStorage.getItem(NAME_KEY) ?? '' } catch { return '' } }
export const saveName = (s: string) => { try { localStorage.setItem(NAME_KEY, s) } catch { /* yok say */ } }
