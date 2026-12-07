// Başsız koşu: yazılım FPV işleyicisiyle (render.ts) tarayıcısız tam otonom döngü. Testler ve değerlendirme için.
import { renderGates } from './render'
import { H, W } from './params'
import type { WhoopSim } from './sim'

export interface HeadlessOpts { seconds: number; visionHz?: number; until?: (s: WhoopSim) => boolean; onVision?: (s: WhoopSim) => void | Promise<void> }

const buf = new Uint8Array(W * H * 4)
/** Bir görüntü karesi: işle, algıla, kestir. */
export function visionFrame(sim: WhoopSim) {
  renderGates(sim.dr.p, sim.camAxes(), sim.gates, buf)
  return sim.sense(buf)
}

/** Eşzamanlı koşu (yerleşik denetleyici). Başlangıçtan en çok `seconds` benzetim saniyesi ilerler. */
export function runHeadless(sim: WhoopSim, o: HeadlessOpts): void {
  const dt = 1 / (o.visionHz ?? 30), n = Math.ceil(o.seconds / dt)
  for (let i = 0; i < n; i++) {
    sim.advance(dt)
    visionFrame(sim)
    o.onVision?.(sim)
    if (o.until?.(sim)) break
  }
}

/**
 * Eşzamansız koşu: her denetleyici adımında (10 ms) onStep await edilir, böylece Python planlayıcının yanıtı bir sonraki
 * adımdan önce gelir (tarayıcıdaki worker gecikmesi ≈ birkaç ms). Görüntü işleme visionHz ile yapılır.
 */
export async function runHeadlessAsync(sim: WhoopSim, o: HeadlessOpts & { onStep?: (s: WhoopSim) => void | Promise<void> }): Promise<void> {
  const dt = 0.01, n = Math.ceil(o.seconds / dt), every = Math.max(1, Math.round(1 / ((o.visionHz ?? 30) * dt)))
  for (let i = 0; i < n; i++) {
    sim.advance(dt)
    await o.onStep?.(sim)
    if (i % every === every - 1) { visionFrame(sim); await o.onVision?.(sim) }
    if (o.until?.(sim)) break
  }
}
