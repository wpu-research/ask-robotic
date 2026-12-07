// Garaj → uçuş aktarımı. Yalnız parça kimlikleri saklanır; uçuş sayfası yapıyı katalogdan yeniden hesaplar
// (saklanan metriklere güvenilmez, eski/bozuk kayıt sessizce yok sayılır). DOM yok: depolama dışarıdan verilir.
import type { QuadParams } from '../flight3d'
import { PART_CATEGORIES } from './catalog'
import { buildToQuadParams, createBuild, type DroneBuild, type Selection } from './engine'

export const FLIGHT_BUILD_KEY = 'macx-drone-garaj-build'
type Store = Pick<Storage, 'getItem' | 'setItem'>

export function saveForFlight(build: DroneBuild, store: Store): void {
  store.setItem(FLIGHT_BUILD_KEY, JSON.stringify({ v: 1, name: build.name, parts: build.parts }))
}

/** Kayıtlı ve uçmaya hazır (hatasız) bir yapı varsa onu ve fizik parametrelerini döndürür. */
export function loadForFlight(store: Store): { build: DroneBuild; params: QuadParams } | null {
  try {
    const raw = store.getItem(FLIGHT_BUILD_KEY)
    if (!raw) return null
    const o = JSON.parse(raw) as { v?: number; name?: unknown; parts?: Record<string, unknown> }
    if (o.v !== 1 || !o.parts || typeof o.parts !== 'object') return null
    const sel: Selection = {}
    for (const c of PART_CATEGORIES) { const id = o.parts[c]; sel[c] = typeof id === 'string' ? id : null }
    const build = createBuild(sel, typeof o.name === 'string' ? o.name.slice(0, 40) : 'Garaj')
    const params = build.ok ? buildToQuadParams(build) : null
    return params ? { build, params } : null
  } catch { return null }
}
