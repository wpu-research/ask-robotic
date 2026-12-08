/* Ortak Pyodide yükleyici (klasik Web Worker'lar: worker.js, cv-worker.js, muroko-worker.js).
 * Sıra: önce kendi alanımız (varsayılan /pyodide/v<sürüm>/full/, ya da PYODIDE_BASE), olmazsa CDN (jsdelivr).
 * Taban adresler worker URL'sinde gelir: ?base=<yerel>&cdn=<yedek> (src/lib/pyodide-config.ts pyodideWorkerUrl üretir).
 * Kullanım: importScripts('/pyodide/loader.js'); const py = await macxPyodide.load(['numpy']);  // sonradan: await macxPyodide.loadPackages(py, ['matplotlib']) */
/* global importScripts, loadPyodide */
;(function () {
  const q = new URL(self.location.href).searchParams
  const abs = (u) => new URL(u, self.location.origin).href
  const bases = [q.get('base'), q.get('cdn')].filter(Boolean).map(abs).filter((b, i, a) => a.indexOf(b) === i)
  const cdn = q.get('cdn') ? abs(q.get('cdn')) : null
  let current = null

  async function load(packages) {
    let last
    for (const base of bases) {
      try {
        if (typeof loadPyodide !== 'function') importScripts(base + 'pyodide.js')
        const py = await loadPyodide({ indexURL: base })
        if (packages && packages.length) await loadPackages(py, packages, base)
        current = base
        return py
      } catch (e) { last = e; console.warn('[pyodide] ' + base + ' başarısız, sıradaki taban deneniyor:', e) }
    }
    throw last || new Error('Pyodide tabanı yok')
  }

  /** Paketleri yükler; kendi sunucumuzda yoksa/başarısızsa CDN'deki tekerlek (wheel) adreslerinden. */
  async function loadPackages(py, names, base) {
    try { await py.loadPackage(names); return } catch (e) {
      if (!cdn || (base || current) === cdn) throw e
      console.warn('[pyodide] paket yerelden yüklenemedi, CDN deneniyor:', e)
    }
    const lock = await (await fetch(cdn + 'pyodide-lock.json')).json()
    const seen = new Set(), urls = []
    const add = (n) => {
      const p = lock.packages[n.toLowerCase()]
      if (!p || seen.has(p.name)) return
      seen.add(p.name); p.depends.forEach(add); urls.push(cdn + p.file_name)
    }
    names.forEach(add)
    await py.loadPackage(urls)
  }

  self.macxPyodide = { load, loadPackages: (py, names) => loadPackages(py, names) }
})()
