// Ana iş parçacığı tarafı: worker'ı ilk çalıştırmada oluşturur (sayfa açılışında Pyodide indirilmez), sıcak tutar, çalıştırmayı
// zaman aşımında (ağır Python döngüsü worker içi denetime hiç uğramayabilir) worker'ı sonlandırarak durdurur.
import type { RunOutcome, RunRequest, WorkerMsg } from './protocol'
import type { TaskDef } from './tasks'

/** Worker içi (API çağrılarında) gerçek zaman sınırı ve ana iş parçacığının sert sınırı, ms. */
export const WALL_SOFT_MS = 20_000
export const WALL_HARD_MS = 30_000

export type RunStage = 'idle' | 'loading-runtime' | 'running' | 'done' | 'error' | 'stopped' | 'timeout'

export class DroneRunner {
  private worker: Worker | null = null
  private id = 0
  private hard: ReturnType<typeof setTimeout> | null = null
  private finish: ((o: RunOutcome) => void) | null = null

  run(code: string, task: Pick<TaskDef, 'level'> & { scenario: RunRequest['scenario']; kind?: RunRequest['kind'] }, cb: { onLine(text: string, stream: 'stdout' | 'stderr'): void; onStage(s: RunStage): void }): Promise<RunOutcome> {
    this.cancel()
    const id = ++this.id
    const w = this.worker ?? (this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }))
    return new Promise<RunOutcome>((resolve) => {
      const empty = (extra: Partial<RunOutcome>): RunOutcome => ({ ok: false, error: null, trajectory: [], calls: {}, crashed: false, simTime: 0, ms: 0, ...extra })
      const end = (o: RunOutcome) => { if (this.hard) clearTimeout(this.hard); this.hard = null; this.finish = null; resolve(o) }
      this.finish = end
      const armHard = () => {
        if (this.hard) clearTimeout(this.hard)
        this.hard = setTimeout(() => {
          this.kill(); cb.onStage('timeout')
          end(empty({ error: 'Zaman aşımı: program sonsuz döngüde olabilir / timeout: the program may be in an infinite loop', ended: 'timeout' }))
        }, WALL_HARD_MS)
      }
      w.onmessage = (ev: MessageEvent<WorkerMsg>) => {
        const m = ev.data
        if (m.type === 'progress') {
          if (m.stage === 'running') armHard()
          cb.onStage(m.stage === 'loading-runtime' ? 'loading-runtime' : 'running')
          return
        }
        if (m.id !== id) return
        if (m.type === 'out') { cb.onLine(m.text, m.stream); return }
        cb.onStage(m.ok ? 'done' : 'error')
        end({ ok: m.ok, error: m.error ?? null, trajectory: m.trajectory, calls: m.calls, crashed: m.crashed, simTime: m.simTime, ms: m.ms, extra: m.extra })
      }
      w.onerror = (e) => { this.kill(); cb.onStage('error'); end(empty({ error: e.message || 'worker error' })) }
      cb.onStage('loading-runtime')
      const req: RunRequest = { type: 'run', id, code, maxLevel: task.level, kind: task.kind, scenario: task.scenario, wallMs: WALL_SOFT_MS }
      w.postMessage(req)
    })
  }

  private kill() { this.worker?.terminate(); this.worker = null; if (this.hard) clearTimeout(this.hard); this.hard = null }

  /** Çalışan programı durdurur (worker sonlandırılır; sonraki çalıştırma yeniden yükler). */
  cancel() {
    if (!this.finish) return
    const f = this.finish
    this.kill()
    f({ ok: false, error: null, trajectory: [], calls: {}, crashed: false, simTime: 0, ms: 0, ended: 'stopped' })
  }

  dispose() { this.cancel(); this.kill() }
}
