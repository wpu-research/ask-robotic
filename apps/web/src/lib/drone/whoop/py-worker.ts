// Whoop "Python'dan kontrol" worker'ı: Pyodide (drone Python çalıştırıcısıyla aynı sürüm ve CDN) kullanıcı kodunu bir kez
// yükler, sonra her gözlem için control(obs) çağırır. Kalıcıdır (her çağrıda yeniden yüklenmez); Pyodide yalnız ilk
// çalıştırmada indirilir. Mesajlar py-client.ts ile aynıdır.
import { WHOOP_PY_HARNESS } from './python'

const PYODIDE_VERSION = '0.26.4'
const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`

export type WhoopWorkerIn = { type: 'init'; code: string } | { type: 'call'; id: number; obs: string }
export type WhoopWorkerOut =
  | { type: 'ready' }
  | { type: 'init-error'; error: string }
  | { type: 'out'; text: string; stream: 'stdout' | 'stderr' }
  | { type: 'result'; id: number; out: string }
  | { type: 'call-error'; id: number; error: string }

interface PyApi {
  globals: { get(n: string): () => { destroy(): void; get(n: string): ((s: string) => string) | undefined } }
  setStdout(o: { batched: (s: string) => void }): void
  setStderr(o: { batched: (s: string) => void }): void
  runPython(c: string, o?: { globals: unknown }): unknown
}

const post = (m: WhoopWorkerOut) => (self as unknown as { postMessage(m: WhoopWorkerOut): void }).postMessage(m)
let py: Promise<PyApi> | null = null
let fn: ((s: string) => string) | null = null
let lines = 0

/** Python hata metninin kullanıcı koduna ait kısmı. */
function trimError(e: unknown): string {
  const msg = String((e as { message?: string })?.message ?? e)
  const ls = msg.split('\n')
  const start = ls.findIndex((l) => l.includes('File "<exec>"'))
  return (start >= 0 ? ['Traceback (most recent call last):', ...ls.slice(start)] : ls.slice(-8)).join('\n').trim()
}

function load(): Promise<PyApi> {
  if (py) return py
  py = (async () => {
    const mod = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ `${PYODIDE_URL}pyodide.mjs`)
    const api = (await mod.loadPyodide({ indexURL: PYODIDE_URL })) as PyApi
    const push = (stream: 'stdout' | 'stderr') => (text: string) => { if (++lines <= 100) post({ type: 'out', text, stream }) }
    api.setStdout({ batched: push('stdout') }); api.setStderr({ batched: push('stderr') })
    return api
  })()
  py.catch(() => { py = null })
  return py
}

self.onmessage = async (ev: MessageEvent<WhoopWorkerIn>) => {
  const m = ev.data
  if (m.type === 'init') {
    try {
      const api = await load()
      lines = 0
      const ns = api.globals.get('dict')()
      api.runPython(m.code, { globals: ns })
      api.runPython(WHOOP_PY_HARNESS, { globals: ns })
      const f = ns.get('__whoop_call')
      if (!f) throw new Error('control(obs) tanımlı değil / control(obs) is not defined')
      fn = f
      post({ type: 'ready' })
    } catch (e) { fn = null; post({ type: 'init-error', error: trimError(e) }) }
  } else if (m.type === 'call') {
    try {
      if (!fn) throw new Error('not ready')
      post({ type: 'result', id: m.id, out: String(fn(m.obs)) })
    } catch (e) { post({ type: 'call-error', id: m.id, error: trimError(e) }) }
  }
}
