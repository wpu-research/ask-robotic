import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import type { PartType } from '@/lib/lab/contract'
import { PART_KINDS, SEATS, SLOT_IDS } from '@/lib/rover/bench3d'
import { PIN_MM } from '@/lib/rover/wiring3d'
import { PART_BOX, buildElectronic, buildPart } from './parts3d'

const meshes = (g: THREE.Group) => g.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh)

describe('rover parça modelleri', () => {
  it('her mekanik parça kutusunun içinde ve az çizim çağrısıyla kurulur', () => {
    for (const kind of PART_KINDS) {
      const g = buildPart(kind)
      const b = new THREE.Box3().setFromObject(g), p = PART_BOX[kind]
      ;(['x', 'y', 'z'] as const).forEach((a, i) => {
        expect(b.min[a], `${kind} min ${a}`).toBeGreaterThanOrEqual(p.min[i] - 0.6)
        expect(b.max[a], `${kind} max ${a}`).toBeLessThanOrEqual(p.max[i] + 0.6)
      })
      expect(meshes(g).length, kind).toBeLessThanOrEqual(10)
    }
  })
  it('elektronik modellerinde her pinin yerinde geometri var', () => {
    for (const [type, pins] of Object.entries(PIN_MM)) {
      const g = buildElectronic(type as PartType, 10_000)!
      expect(g, type).not.toBeNull()
      const tri = new THREE.Triangle(), near = new THREE.Vector3()
      for (const [name, at] of Object.entries(pins!)) {
        const v = new THREE.Vector3(...at)
        let best = Infinity
        for (const m of meshes(g)) {
          const pos = m.geometry.getAttribute('position')
          const idx = m.geometry.index!
          for (let i = 0; i < idx.count; i += 3) {
            tri.setFromAttributeAndIndices(pos, idx.getX(i), idx.getX(i + 1), idx.getX(i + 2))
            if (tri.getArea() < 1e-6) continue
            best = Math.min(best, tri.closestPointToPoint(v, near).distanceTo(v))
          }
        }
        expect(best, `${type}.${name}`).toBeLessThan(0.8)
      }
    }
  })
  it('kurulu rover köşe sayısı telefon bütçesinde', () => {
    const n = (k: (typeof PART_KINDS)[number]) => meshes(buildPart(k)).reduce((a, m) => a + m.geometry.getAttribute('position').count, 0)
    const per = Object.fromEntries(PART_KINDS.map((k) => [k, n(k)]))
    const total = SLOT_IDS.reduce((a, s) => a + per[SEATS[s].kind], 0)
    expect(total, JSON.stringify(per)).toBeLessThan(90_000)
  })
  it('kopyalar geometriyi paylaşır', () => {
    expect(meshes(buildPart('uno'))[0].geometry).toBe(meshes(buildPart('uno'))[0].geometry)
  })
})
