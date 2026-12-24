import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { roverArenaScene } from '@/lib/rover/arena-task'
import type { WiringResult } from '@/lib/rover/contract'
import { roverMission } from '@/lib/rover/missions'
import { analyzeRoverWiring, referenceRoverCircuit } from '@/lib/rover/wiring'
import { ROBOT_PROFILES } from '@/lib/mikro/robot'
import { makeRoverKit } from './rover-model3d'

const { radius, wheelBase } = ROBOT_PROFILES.rover
const full = { ultrasonic: true, lineSensors: [{ x: 0.085, y: 0.015 }, { x: 0.085, y: -0.015 }], bumpers: true }

/** Bütün köşe noktaları (dünya, m). */
function vertices(root: THREE.Object3D): THREE.Vector3[] {
  const out: THREE.Vector3[] = []
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    const p = (o as THREE.Mesh).geometry?.getAttribute('position')
    for (let i = 0; p && i < p.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld))
  })
  return out
}

describe('arena rover modeli', () => {
  it('tutamaçlar: 4 teker, servo başlığı, çizgi göstergeleri, tamponlar', () => {
    const m = makeRoverKit(full)
    const wheels = [m.wheelL, m.wheelR, m.rearL, m.rearR]
    expect(new Set(wheels).size).toBe(4)
    for (const w of wheels) expect(w.parent).toBe(m.group)
    // ön +x, sol -z
    expect(m.wheelL.position.x).toBeGreaterThan(m.rearL.position.x)
    expect(m.wheelL.position.z).toBeLessThan(0)
    expect(m.wheelR.position.z).toBeGreaterThan(0)
    expect(Math.abs(m.wheelR.position.z - m.wheelL.position.z - wheelBase)).toBeLessThan(0.006)
    expect(m.servoHead!.parent).toBe(m.group)
    expect(vertices(m.servoHead!).length).toBeGreaterThan(0)
    expect(m.lineDots).toHaveLength(2)
    expect(m.bumpers).toHaveLength(2)
  })

  it('bağlı olmayan sensörün tutamacı yoktur', () => {
    const m = makeRoverKit({ ultrasonic: false, lineSensors: [], bumpers: false })
    expect(m.servoHead).toBeUndefined()
    expect(m.lineDots).toHaveLength(0)
    expect(m.bumpers).toBeUndefined()
  })

  it('ayak izi fizik yarıçapına sığar, tekerler zemine basar', () => {
    const v = vertices(makeRoverKit(full).group)
    expect(Math.max(...v.map((p) => Math.hypot(p.x, p.z)))).toBeLessThan(radius + 0.002)
    // düz yaklaşmada burun duvar yüzüne (merkez çizgisinden 1 cm) girmez
    expect(Math.max(...v.map((p) => p.x))).toBeLessThanOrEqual(radius - 0.01)
    expect(Math.max(...v.map((p) => Math.abs(p.z)))).toBeLessThanOrEqual(radius - 0.01)
    expect(Math.abs(Math.min(...v.map((p) => p.y)))).toBeLessThan(0.0015)
  })

  it('rover görev sahnesi bu modeli ister', () => {
    const scene = roverArenaScene(roverMission({ kind: 'labirent', seed: 1, level: 'orta' }), analyzeRoverWiring(referenceRoverCircuit()) as WiringResult)
    expect(scene.model).toBe('rover-kit')
  })
})
