// Ana iş parçacığı tarafı: worker'ı ilk kullanımda oluşturur, kodu yükler, çağrıları id ile eşler. Çağrı zaman aşımına
// uğrarsa (sonsuz döngü) worker sonlandırılır ve hata verilir; arayüz yerleşik denetleyiciye döner.
import type { PlanTransport } from './python'
import type { WhoopWorkerIn, WhoopWorkerOut } from './py-worker'

export const INIT_TIMEOUT_MS = 60_000
export const CALL_TIMEOUT_MS = 1_500

export class WhoopPyClient implements PlanTransport {
  private worker: Worker | null = null
  private id = 0
  private pending = new Map<number, { ok(s: string): void; err(e: Error): void; timer: ReturnType<typeof setTimeout> }>()
  private ready = false
  onLine: (text: string, stream: 'stdout' | 'stderr') => void = () => {}

  /** Kodu yükler (ilk seferde Pyodide indirilir). Hata: Python hata metni. */
  start(code: string): Promise<void> {
    this.dropPending(); this.ready = false
    const w = this.worker ?? (this.worker = new Worker(new URL('./py-worker.ts', import.meta.url), { type: 'module' })) // sıcak worker yeniden kullanılır
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => { this.stop(); reject(new Error('Zaman aşımı: kod yüklenemedi / timeout while loading the code')) }, INIT_TIMEOUT_MS)
      w.onmessage = (ev: MessageEvent<WhoopWorkerOut>) => {
        const m = ev.data
        if (m.type === 'ready') { clearTimeout(timer); this.ready = true; resolve() }
        else if (m.type === 'init-error') { clearTimeout(timer); reject(new Error(m.error)) }
        else if (m.type === 'out') this.onLine(m.text, m.stream)
        else if (m.type === 'result' || m.type === 'call-error') {
          const p = this.pending.get(m.id)
          if (!p) return
          clearTimeout(p.timer); this.pending.delete(m.id)
          if (m.type === 'result') p.ok(m.out); else p.err(new Error(m.error))
        }
      }
      w.onerror = (e) => { clearTimeout(timer); this.stop(); reject(new Error(e.message || 'worker error')) }
      w.postMessage({ type: 'init', code } satisfies WhoopWorkerIn)
    })
  }

  call(obsJson: string): Promise<string> {
    const w = this.worker
    if (!w || !this.ready) return Promise.reject(new Error('Python hazır değil / Python is not ready'))
    const id = ++this.id
    return new Promise<string>((ok, err) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        this.stop()
        err(new Error('control(obs) çok uzun sürdü (sonsuz döngü?) / control(obs) took too long (infinite loop?)'))
      }, CALL_TIMEOUT_MS)
      this.pending.set(id, { ok, err, timer })
      w.postMessage({ type: 'call', id, obs: obsJson } satisfies WhoopWorkerIn)
    })
  }

  private dropPending() {
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.err(new Error('stopped')) }
    this.pending.clear()
  }

  /** Worker'ı sonlandırır (sonraki start() Pyodide'i yeniden yükler). */
  stop() {
    this.worker?.terminate(); this.worker = null; this.ready = false
    this.dropPending()
  }
}
