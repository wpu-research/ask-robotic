// Drone Akademisi Python çalıştırıcısı: Pyodide + DroneSim aynı Web Worker'da (modül worker). Python `macx_drone` içe aktarınca
// köprünün SENKRON işlevlerini çağırır; fizik (flight3d quadStep) aynı iş parçacığında adımlanır. Pyodide, mevcut ML
// çalıştırıcısı gibi sabit sürümle jsdelivr'den yüklenir; her çalıştırma yeni bir DroneSim ve boş ad alanı kullanır.
import { DroneSim, MACX_DRONE_PY } from './bridge'
import type { RunRequest, WorkerMsg } from './protocol'
import { MACX_HUNTER_PY, hunterExtra } from '../teknofest/hunter'
import { MACX_SWARM_PY, SwarmSim } from '../teknofest/swarm'
import { SemiSwarmSim } from '../teknofest/semi'

const PYODIDE_VERSION = '0.26.4'
const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`
const MAX_LINES = 400

interface PyApi {
  globals: { get(n: string): () => { destroy(): void } }
  FS: { mkdirTree(p: string): void; chdir(p: string): void; writeFile(p: string, s: string): void }
  setStdout(o: { batched: (s: string) => void }): void
  setStderr(o: { batched: (s: string) => void }): void
  registerJsModule(n: string, m: object): void
  unregisterJsModule(n: string): void
  runPython(c: string): void
  runPythonAsync(c: string, o?: { globals: unknown }): Promise<unknown>
}

const post = (m: WorkerMsg) => (self as unknown as { postMessage(m: WorkerMsg): void }).postMessage(m)
let ready: Promise<PyApi> | null = null
let current = 0
let lines = 0

function push(stream: 'stdout' | 'stderr', text: string) {
  lines++
  if (lines === MAX_LINES + 1) post({ type: 'out', id: current, text: `… (${MAX_LINES} satırdan sonrası gösterilmiyor / output truncated)`, stream: 'stderr' })
  else if (lines <= MAX_LINES) post({ type: 'out', id: current, text, stream })
}

function load(): Promise<PyApi> {
  if (ready) return ready
  ready = (async () => {
    post({ type: 'progress', stage: 'loading-runtime' })
    // Modül worker'da importScripts yok: CDN'deki ES modülü dinamik içe aktarılır (paketleyici dokunmasın)
    const mod = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ `${PYODIDE_URL}pyodide.mjs`)
    const py = (await mod.loadPyodide({ indexURL: PYODIDE_URL })) as PyApi
    py.setStdout({ batched: (s) => push('stdout', s) })
    py.setStderr({ batched: (s) => push('stderr', s) })
    py.FS.mkdirTree('/home/pyodide')
    py.FS.chdir('/home/pyodide')
    post({ type: 'progress', stage: 'ready' })
    return py
  })()
  ready.catch(() => { ready = null })
  return ready
}

/** Python hata metninin kullanıcı koduna ait kısmı. */
export function formatError(e: unknown): string {
  const msg = String((e as { message?: string })?.message ?? e)
  const ls = msg.split('\n')
  const start = ls.findIndex((l) => l.includes('File "<exec>"'))
  return (start >= 0 ? ['Traceback (most recent call last):', ...ls.slice(start)] : ls.slice(-8)).join('\n').trim()
}

self.onmessage = async (ev: MessageEvent<RunRequest>) => {
  const m = ev.data
  if (!m || m.type !== 'run') return
  current = m.id; lines = 0
  let py: PyApi
  try { py = await load() } catch (e) {
    post({ type: 'done', id: m.id, ok: false, error: `Pyodide yüklenemedi / could not load Pyodide: ${(e as Error)?.message ?? e}`, trajectory: [], calls: {}, crashed: false, simTime: 0, ms: 0 })
    return
  }
  post({ type: 'progress', stage: 'running' })
  const t0 = performance.now()
  const deadline = t0 + m.wallMs
  const kind = m.kind ?? 'drone'
  // 'swarm': çok drone (SwarmSim, macx_swarm); 'hunter': tek drone + macx_hunter; yoksa klasik macx_drone
  const sim = new DroneSim({ ...m.scenario, maxLevel: m.maxLevel, expired: () => performance.now() > deadline, extra: kind === 'hunter' ? hunterExtra(m.scenario.hunter?.seed, m.scenario.hunter?.route) : undefined })
  const swarm = kind === 'swarm' ? (m.scenario.swarm?.mode === 'semi' ? new SemiSwarmSim(m.scenario.swarm?.n ?? 3, m.scenario.maxSimTime) : new SwarmSim(m.scenario.swarm?.n ?? 3, m.scenario.maxSimTime)) : null
  let ok = true, error: string | undefined
  try {
    for (const n of ['_macx_native', '_macx_hunter_native', '_macx_swarm_native']) { try { py.unregisterJsModule(n) } catch { /* ilk çalıştırma */ } }
    py.runPython("import sys\nfor _k in ('macx_drone', '_macx_native', 'macx_hunter', '_macx_hunter_native', 'macx_swarm', '_macx_swarm_native'):\n    sys.modules.pop(_k, None)")
    if (swarm) {
      py.registerJsModule('_macx_swarm_native', swarm.api())
      py.FS.writeFile('/home/pyodide/macx_swarm.py', MACX_SWARM_PY)
    } else {
      py.registerJsModule('_macx_native', sim.api())
      py.FS.writeFile('/home/pyodide/macx_drone.py', MACX_DRONE_PY)
      if (kind === 'hunter') {
        py.registerJsModule('_macx_hunter_native', sim.api())
        py.FS.writeFile('/home/pyodide/macx_hunter.py', MACX_HUNTER_PY)
      }
    }
    const ns = py.globals.get('dict')()
    try { await py.runPythonAsync(m.code, { globals: ns }) } finally { ns.destroy() }
  } catch (e) { ok = false; error = formatError(e) }
  sim.finish()
  swarm?.finish()
  post({ type: 'done', id: m.id, ok, error, trajectory: sim.trajectory, calls: sim.calls, crashed: sim.crashed, simTime: swarm ? swarm.t : sim.time, ms: Math.round(performance.now() - t0), extra: swarm ? { score: swarm.score(), track: swarm.track, log: swarm.log, collisions: swarm.collisions } : undefined })
}
