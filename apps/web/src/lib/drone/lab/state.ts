// Drone Lab kalıcı durumu: öğrencinin drone'u (montaj), ayar testi, başarımlar ve aşama ilerlemesi. localStorage 'drone:lab:v1'.
// DOM yok: depolama dışarıdan verilir. Bozuk/eski kayıt sessizce yok sayılır (temiz durum).
import { PART_CATEGORIES, createBuild, partById, saveForFlight, type DroneBuild, type Selection } from '@/lib/drone/garaj'
import { EXPECTED_SPIN, SLOT_COUNT, emptyAssembly, fullSelection, mechanicalDone, type Assembly, type Spin } from './assembly'
import { intentById } from './intents'
import { STAGE_IDS, type StageId } from './stages'

export const LAB_KEY = 'drone:lab:v1'
type Store = Pick<Storage, 'getItem' | 'setItem'>

export type Failsafe = 'drop' | 'land' | 'rth' | 'hold'
export const FAILSAFES: Failsafe[] = ['drop', 'land', 'rth', 'hold']
export const SAFE_FAILSAFES: Failsafe[] = ['land', 'rth']

export interface TestState {
  /** Pervaneler test için çıkarıldı. */ propsOff: boolean
  /** Bir kez çıkarıldı (yeniden takma adımı için). */ offEver: boolean
  /** Motor sırası testi bir kez baştan sona koştu. */ ran: boolean
  /** Öğrencinin her motor için bildirdiği yön. */ answers: Array<Spin | null>
  failsafe: Failsafe | null
}
export const emptyTest = (): TestState => ({ propsOff: false, offEver: false, ran: false, answers: [null, null, null, null], failsafe: null })

/** Bloklar/Python/Uçuş aşamalarındaki başarımlar (anahtar → yapıldı). */
export type Achievements = Record<string, boolean>

export interface LabState {
  v: 1
  assembly: Assembly
  test: TestState
  ach: Achievements
  done: Partial<Record<StageId, boolean>>
}
export const emptyLabState = (): LabState => ({ v: 1, assembly: emptyAssembly(), test: emptyTest(), ach: {}, done: {} })

const bools = (x: unknown, n: number): boolean[] => (Array.isArray(x) && x.length === n ? x.map(Boolean) : Array(n).fill(false))
const spin = (x: unknown): Spin | null => (x === 'cw' || x === 'ccw' ? x : null)

/** Depodaki ham nesneyi güvenle LabState'e çevirir (kimlikler katalogdan doğrulanır). */
export function sanitize(o: unknown): LabState {
  const base = emptyLabState()
  if (!o || typeof o !== 'object') return base
  const r = o as { v?: unknown; assembly?: Record<string, unknown>; test?: Record<string, unknown>; ach?: Record<string, unknown>; done?: Record<string, unknown> }
  if (r.v !== 1) return base
  const a = r.assembly
  if (a && typeof a === 'object') {
    const intent = intentById(a.intent as string)?.id ?? null
    const chosen: Selection = {}
    const ch = (a.chosen ?? {}) as Record<string, unknown>
    for (const c of PART_CATEGORIES) { const id = ch[c]; chosen[c] = typeof id === 'string' && partById(c, id) ? id : null }
    if (intent) {
      base.assembly = {
        intent, chosen,
        motors: bools(a.motors, SLOT_COUNT),
        props: Array.isArray(a.props) && a.props.length === SLOT_COUNT ? a.props.map(spin) : [null, null, null, null],
        strap: !!a.strap, esc: !!a.esc, fc: !!a.fc, rx: !!a.rx, vtx: !!a.vtx, battery: !!a.battery, wired: !!a.wired,
      }
    }
  }
  const t = r.test
  if (t && typeof t === 'object') {
    base.test = {
      propsOff: !!t.propsOff, offEver: !!t.offEver, ran: !!t.ran,
      answers: Array.isArray(t.answers) && t.answers.length === 4 ? t.answers.map(spin) : [null, null, null, null],
      failsafe: FAILSAFES.includes(t.failsafe as Failsafe) ? (t.failsafe as Failsafe) : null,
    }
  }
  if (r.ach && typeof r.ach === 'object') for (const [k, v] of Object.entries(r.ach)) if (/^[a-z0-9-]{1,24}$/.test(k) && v) base.ach[k] = true
  if (r.done && typeof r.done === 'object') for (const s of STAGE_IDS) if (r.done[s]) base.done[s] = true
  return base
}

export function loadLab(store: Store): LabState {
  try { const raw = store.getItem(LAB_KEY); return raw ? sanitize(JSON.parse(raw)) : emptyLabState() } catch { return emptyLabState() }
}
export function saveLab(store: Store, s: LabState): void {
  try {
    store.setItem(LAB_KEY, JSON.stringify(s))
    // Hatasız ve eksiksiz yapı uçuş sayfalarına da aktarılır (/ucus?garaj=1).
    const b = buildOf(s)
    if (b.ok) saveForFlight(b, store as Storage)
  } catch { /* depolama kapalı */ }
}

/** Öğrencinin drone'u (seçili parçalar). Eksikse complete=false. */
export const buildOf = (s: LabState): DroneBuild => createBuild(fullSelection(s.assembly), 'Drone Lab')

/** Aşama tamamlandı mı: kaydedilmiş bayrak ya da mevcut adımlar (steps.ts) hesabı. */
export const mechDone = (s: LabState) => mechanicalDone(s.assembly)
export const EXPECTED = EXPECTED_SPIN
