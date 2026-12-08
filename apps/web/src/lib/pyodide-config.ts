// Pyodide yükleme ayarı (tek kaynak). Okul ağı cdn.jsdelivr.net'i engelleyebildiği için Pyodide önce kendi alanımızdan yüklenir
// (public/pyodide/v<sürüm>/full/, `pnpm --filter web fetch:pyodide` ile build sırasında indirilir); olmazsa CDN'e yedek düşer.
//   PYODIDE_BASE  (build zamanı ortam değişkeni, next.config `env` ile NEXT_PUBLIC_PYODIDE_BASE'e aktarılır)
//                 yol (/pyodide/v0.26.4/full/) ya da tam adres; varsayılan: /pyodide/v<sürüm>/full/
import cfg from '../../pyodide.config.json'

export const PYODIDE_VERSION: string = cfg.version
export const PYODIDE_CDN_BASE: string = cfg.cdn
export const PYODIDE_LOCAL_DEFAULT = `/pyodide/v${cfg.version}/full/`

const slash = (u: string) => (u.endsWith('/') ? u : u + '/')

/** Birincil taban (PYODIDE_BASE ya da kendi alanımız). */
export function pyodidePrimaryBase(): string {
  return slash(process.env.NEXT_PUBLIC_PYODIDE_BASE || PYODIDE_LOCAL_DEFAULT)
}

/** Denenecek tabanlar, sırayla: birincil, sonra CDN (aynıysa tek). */
export function pyodideBases(): string[] {
  const p = pyodidePrimaryBase()
  return p === PYODIDE_CDN_BASE ? [p] : [p, PYODIDE_CDN_BASE]
}

/** Klasik worker adresi: taban adresleri sorgu dizgesiyle verilir (public/pyodide/loader.js okur). */
export function pyodideWorkerUrl(file: string): string {
  return `/pyodide/${file}?base=${encodeURIComponent(pyodidePrimaryBase())}&cdn=${encodeURIComponent(PYODIDE_CDN_BASE)}`
}

interface PyodideModule { loadPyodide(o: { indexURL: string }): Promise<unknown> }

/** Modül worker'lar için: tabanları sırayla dener (pyodide.mjs içe aktarımı + loadPyodide); ilk çalışanı döndürür. */
export async function loadPyodideFromBases<T>(): Promise<T> {
  const origin = (self as unknown as { location: Location }).location.origin
  let last: unknown
  for (const b of pyodideBases()) {
    const base = new URL(b, origin).href
    try {
      // Modül worker'da importScripts yok: ES modülü dinamik içe aktarılır (paketleyici dokunmasın)
      const mod = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ `${base}pyodide.mjs`)) as PyodideModule
      return (await mod.loadPyodide({ indexURL: base })) as T
    } catch (e) { last = e; console.warn(`[pyodide] ${base} başarısız, sıradaki taban deneniyor`, e) }
  }
  throw last
}
