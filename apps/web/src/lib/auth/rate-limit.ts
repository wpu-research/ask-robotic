// Bellek içi, tek sunucu örneği için. Birden fazla örneğe çıkılırsa DB/Redis'e taşınmalı.
// Her anahtar kendi pencere süresini saklar; süresi dolan kayıtlar periyodik olarak silinir (bellek sızıntısı olmasın).
interface Entry { times: number[]; windowMs: number }
const hits = new Map<string, Entry>()
const SWEEP_EVERY_MS = 60_000
let lastSweep = 0

function sweep(now: number) {
  if (now - lastSweep < SWEEP_EVERY_MS) return
  lastSweep = now
  for (const [k, e] of hits) {
    const last = e.times[e.times.length - 1]
    if (last === undefined || now - last >= e.windowMs) hits.delete(k)
  }
}

/** Yalnız test için: boyut ve sıfırlama. */
export const _rateLimitInternals = { size: () => hits.size, reset: () => { hits.clear(); lastSweep = 0 } }

export function rateLimited(key: string, max = 5, windowMs = 15 * 60 * 1000, now = Date.now()) {
  sweep(now)
  const recent = (hits.get(key)?.times ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= max) {
    hits.set(key, { times: recent, windowMs })
    return true
  }
  recent.push(now)
  hits.set(key, { times: recent, windowMs })
  return false
}

/** Sayacı artırmadan, sınırın aşılıp aşılmadığına bakar. */
export function rateExceeded(key: string, max: number, windowMs: number, now = Date.now()) {
  const recent = (hits.get(key)?.times ?? []).filter((t) => now - t < windowMs)
  return recent.length >= max
}

/** Sayaca bir vuruş ekler (ör. yalnız başarısız denemeleri saymak için). */
export function rateHit(key: string, windowMs: number, now = Date.now()) {
  sweep(now)
  const recent = (hits.get(key)?.times ?? []).filter((t) => now - t < windowMs)
  recent.push(now)
  hits.set(key, { times: recent, windowMs })
}
