// Ana iş parçacığı ↔ Pyodide worker mesajları (yalnız tipler).
import type { Level, Sample } from './bridge'

export interface RunRequest {
  type: 'run'
  id: number
  code: string
  maxLevel: Level
  /** 'swarm': macx_swarm (SwarmSim); 'hunter': macx_drone + macx_hunter (TEKNOFEST Avcı). Yoksa klasik macx_drone. */
  kind?: 'drone' | 'hunter' | 'swarm'
  scenario: { wind?: [number, number]; payloadKg?: number; quad?: Partial<import('../flight3d').QuadParams>; maxSimTime: number; seed?: number; forbid?: string[]; start?: [number, number, number]; hunter?: { seed: number; route?: 'circle' | 'eight' }; swarm?: { n?: number; /** 'semi': Görev 2 (yerden başlar, SemiSwarmSim). */ mode?: 'semi' } }
  /** Worker içi gerçek zaman sınırı (ms); aşılırsa API çağrıları hata verir. */
  wallMs: number
}

export type WorkerMsg =
  | { type: 'progress'; stage: 'loading-runtime' | 'ready' | 'running' }
  | { type: 'out'; id: number; text: string; stream: 'stdout' | 'stderr' }
  | { type: 'done'; id: number; ok: boolean; error?: string; trajectory: Sample[]; calls: Record<string, number>; crashed: boolean; simTime: number; ms: number; /** Göreve özel çıktı (ör. SwarmSim puanı ve izi). */ extra?: unknown }

export interface RunOutcome {
  ok: boolean
  error: string | null
  trajectory: Sample[]
  calls: Record<string, number>
  crashed: boolean
  simTime: number
  ms: number
  /** Göreve özel çıktı (ör. SwarmSim puanı ve izi). */ extra?: unknown
  /** 'timeout': ana iş parçacığı worker'ı sonlandırdı; 'stopped': kullanıcı durdurdu. */
  ended?: 'timeout' | 'stopped'
}
