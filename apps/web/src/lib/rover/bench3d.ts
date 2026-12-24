// 3B montaj tezgâhının saf mantığı (three.js'siz, test edilebilir). Veri kitten gelir (`kit.three.assembly`, biçimi kit3d.ts);
// verilmezse rover'ınki kullanılır (kits/rover-3d.ts). Birim: milimetre.
import { STEPS, type SlotId } from './assembly'
import { ASSEMBLY_STEPS, type AssemblyStepId } from './contract'
import type { KitBench3D, Vec3 } from './kit3d'
import { ASSEMBLY_AT, ROVER_BENCH, SEATS } from './kits/rover-3d'

export { ASSEMBLY_AT, DIM, PART_KINDS, SEATS, type PartKind, type Seat } from './kits/rover-3d'
export type { Vec3 }

export const SLOT_IDS = Object.keys(SEATS) as SlotId[]

/** Yuvanın takılabilmesi için önce yerinde olması gereken adım (taşıyıcı parça). */
export const supportOf = (slot: SlotId): AssemblyStepId | null => ROVER_BENCH.support(slot) as AssemblyStepId | null

/** Adımın yuvaları (her yuvaya bir parça). */
export const slotsOf = (step: AssemblyStepId): SlotId[] => STEPS[step].slots as SlotId[]

/** Gövdenin mattan yüksekliği. */
export const bodyLift = (done: readonly string[]): number => ROVER_BENCH.bodyLift(done)

/** Rover çerçevesindeki noktanın mat (dünya) koordinatı. */
export const toWorld = (p: Vec3, done: readonly string[]): Vec3 => [p[0] + ASSEMBLY_AT[0], p[1] + bodyLift(done), p[2] + ASSEMBLY_AT[1]]

/**
 * Bırakma noktasına en yakın boş yuva. `points`: yuvaların ekran koordinatı (piksel); `px`,`py`: işaretçi.
 * Eşik dışında yuva yoksa null (parça mata geri döner, hata sayılmaz).
 */
export function nearestSlot<T extends string = SlotId>(points: Array<{ slot: T; x: number; y: number }>, px: number, py: number, maxPx = 64): T | null {
  let best: T | null = null, bestD = maxPx * maxPx
  for (const p of points) {
    const d = (p.x - px) ** 2 + (p.y - py) ** 2
    if (d < bestD) { bestD = d; best = p.slot }
  }
  return best
}

/** Bırakılabilir (boş ve taşıyıcısı takılı) yuvalar. `filled`: bu adımda şimdiden dolu yuvalar. */
export function openSlots(done: readonly string[], filled: readonly string[], bench: KitBench3D = ROVER_BENCH): SlotId[] {
  return (Object.keys(bench.seats) as SlotId[]).filter((s) => {
    if (filled.includes(s) || done.includes(bench.seats[s].step)) return false
    const sup = bench.support(s)
    return sup === null || done.includes(sup)
  })
}

export const STEP_ORDER = ASSEMBLY_STEPS
