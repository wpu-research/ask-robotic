// Dönem sonu robot projesi: robot kiti sözleşmesi. Her robot (rover, kıskaçlı, çizgi izleyen, robot köpek) bu arayüzü
// uygular; proje akışı (montaj → kablolama → kod → görevler → rapor → teslim) ve öğretmen ekranı yalnız bu arayüzü kullanır.
// Saf modül (DB ve React yok).
import type { Circuit } from '@/lib/lab/contract'
import type { RobotProfile } from '@/lib/mikro/robot'
import type { RobotMission } from '@/lib/mikro/robot-missions'
import type { MikroProject } from '@/lib/mikro/types'
import type { AssemblyState } from './contract'
import type { KitThree } from './kit3d'

export const ROBOT_IDS = ['rover', 'kiskac', 'cizgi', 'kopek'] as const
export type RobotId = (typeof ROBOT_IDS)[number]
export const isRobotId = (v: unknown): v is RobotId => typeof v === 'string' && (ROBOT_IDS as readonly string[]).includes(v)

export interface Text { tr: string; en: string }
export type TaskLevel = 'orta' | 'lise'

/** Kişiye özel görev. `robot` eski rover satırlarında yoktur: yoksa 'rover' sayılır. */
export interface KitTask { robot?: RobotId; kind: string; seed: number; level: TaskLevel }

export interface KitPart { id: string; name: Text; qty: number; note: Text }
export interface KitStep {
  title: Text
  desc: Text
  parts: KitPart[]
  /** Parçaların oturduğu yuvalar (assembly.slots anahtarları); birden çoksa her birine bir parça konur. */
  slots: string[]
  /** Yanlış yuvaya konunca gösterilen neden. */
  why: Text
}

export interface KitAssembly {
  /** Adım kimlikleri, kurulum sırasıyla. */
  order: readonly string[]
  steps: Record<string, KitStep>
  /** Yuva adları (konuma göre, işleve göre değil). */
  slots: Record<string, Text>
  /** İsteğe bağlı çizim: yuva kutuları [merkez x, merkez y, en, boy], 400×530 tuvalde (üst kısım üst kat/gövde üstü,
   *  alt kısım alt kat/gövde altı, ön sağda). Verilmezse yuvalar ızgarada dizilir. */
  boxes?: Record<string, [number, number, number, number]>
  /** Tepsideki parça sırası (kurulum sırasından farklı olmalı); verilmezse karıştırılmış sıra kullanılır. */
  tray?: readonly string[]
}

/** Kablolamadan çıkan durum. `pins`: rol → Uno pin adı ('D5', 'A0'...) ya da null. */
export interface KitWiring {
  pins: Record<string, string | null>
  /** Çalışan sensörler / eyleyiciler (profil bunlara indirgenir). */
  sensors: string[]
  /** Hareket çalışıyor mu (güç + sürücü + motor/servo). */
  driveOk: boolean
  checks: Array<{ id: string; ok: boolean; tr: string; en: string }>
  /** Robota özgü ek bilgi (ör. rover: invertL/invertR). */
  [k: string]: unknown
}

/** Görev: sahne + hedefler + hazır çözüm (`solution`). `info` öğrenciye kişiye özel sayıları söyler. */
export interface KitMission extends RobotMission {
  task: KitTask
  info: Record<string, number | string>
}

export interface RobotKit {
  id: RobotId
  emoji: string
  title: Text
  summary: Text
  /** Mikro simülatör profili kimliği (temel). */
  baseProfile: string
  /** Kişiye atanabilen görev türleri ve başlıkları. */
  taskKinds: readonly string[]
  taskTitles: Record<string, Text>
  assembly: KitAssembly
  /** 3B tezgâhlar ve Arduino IDE/arena köprüsü (kit3d.ts); yoksa eski görünüm. */
  three?: KitThree
  /** Pin rolleri, .ino başındaki sabitlerin sırası. */
  pinRoles: readonly string[]
  defaultPins: Record<string, string | null>
  /** Kablosuz başlangıç devresi ve öğretmen anahtarı (tam bağlı devre). */
  starterCircuit(): Circuit
  referenceCircuit(): Circuit
  analyzeWiring(c: Circuit | null): KitWiring
  /** Kablolamaya göre simülasyon profili (bağlı olmayan sensör yok, hatalar harekete yansır). */
  profile(w: KitWiring): RobotProfile
  /** Kişiye özel görev (aynı görev → aynı sahne, belirlenimci). */
  mission(t: KitTask): KitMission
  /** Alıştırmalar: her türün sabit tohumlu sürümü. */
  practice(level: TaskLevel): KitMission[]
  /** Blok programından Arduino C++. */
  ino(code: MikroProject, pins: Record<string, string | null>, o?: { title?: string }): { code: string; warnings: string[] }
}

// ---------------- montaj (kit'ten bağımsız) ----------------
const tx = (tr: string, en: string): Text => ({ tr, en })

export const kitNextStep = (kit: RobotKit, s: AssemblyState): string | null => kit.assembly.order.find((id) => !(s.done as string[]).includes(id)) ?? null
export const kitAssemblyComplete = (kit: RobotKit, s: AssemblyState) => kitNextStep(kit, s) === null
export const kitBom = (kit: RobotKit): KitPart[] => kit.assembly.order.flatMap((id) => kit.assembly.steps[id].parts)

export function kitPlaceStep(kit: RobotKit, state: AssemblyState, stepId: string, slotId: string): { state: AssemblyState; ok: boolean; why?: Text } {
  const done = state.done as string[]
  if (done.includes(stepId)) return { state, ok: false, why: tx('Bu parça zaten takılı.', 'This part is already mounted.') }
  const next = kitNextStep(kit, state)
  if (next && next !== stepId) {
    const n = kit.assembly.steps[next].title
    return { state, ok: false, why: tx(`Sırası gelmedi: önce “${n.tr}” adımını tamamla.`, `Not yet: finish “${n.en}” first.`) }
  }
  const step = kit.assembly.steps[stepId]
  if (!step.slots.includes(slotId)) return { state: { ...state, mistakes: state.mistakes + 1 }, ok: false, why: step.why }
  return { state: { ...state, done: [...done, stepId] as AssemblyState['done'] }, ok: true }
}

/** 31 bitlik tohumdan belirlenimci rastgele sayı (mulberry32). Kitler sahne üretiminde bunu kullanır. */
export function kitRng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { next, range: (lo: number, hi: number) => lo + next() * (hi - lo), int: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)) }
}
