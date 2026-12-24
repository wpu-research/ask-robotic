// Çizgi izleyen kitin 3B geometrisi: ortak 2WD parça modelleri, kurulu robotun zemine oturuşu, matta ve robotta çakışma.
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { openSlots } from '@/lib/rover/bench3d'
import { cizgiKit } from '@/lib/rover/kits/cizgi'
import { PINS } from '@/lib/lab/contract'
import { pinWorld } from '@/lib/rover/wiring3d'
import { PARTS_2WD, PART_BOX, buildPart, type MechKind } from './parts3d'

const bench = cizgiKit.three!.assembly!
const { places } = cizgiKit.three!.wiring!
const { order } = cizgiKit.assembly

/** Yuvadaki (ya da mattaki) parçanın gerçek geometri kutusu; sahnedeki dönüşümlerin aynısı. */
function placed(slot: string, where: 'seat' | 'mat', explode = false) {
  const s = bench.seats[slot]
  const g = buildPart(s.kind as MechKind)
  if (where === 'seat') {
    g.position.set(...s.pos)
    if (explode) g.position.add(new THREE.Vector3(...bench.explode(s)))
    g.rotation.y = s.rotY
    g.position.y += bench.bodyLift(order) + (explode ? 30 : 0)
  } else {
    g.position.set(s.mat[0], s.matY, s.mat[1])
    g.rotation.set(s.matRotX ?? 0, s.matRotY, 0, 'YXZ')
  }
  g.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(g, true)
}
const slots = Object.keys(bench.seats)
const overlap = (a: THREE.Box3, b: THREE.Box3) => (['x', 'y', 'z'] as const).every((k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > 0.2)

describe('2WD ortak parça modelleri', () => {
  it('her yeni modelin sınır kutusu sonlu, sıfırdan büyük ve PART_BOX içinde', () => {
    for (const kind of PARTS_2WD) {
      const b = new THREE.Box3().setFromObject(buildPart(kind), true), size = b.getSize(new THREE.Vector3()), p = PART_BOX[kind]
      ;(['x', 'y', 'z'] as const).forEach((a, i) => {
        expect(Number.isFinite(size[a]) && size[a] > 0, `${kind} ${a}`).toBe(true)
        expect(b.min[a], `${kind} min ${a}`).toBeGreaterThanOrEqual(p.min[i] - 0.6)
        expect(b.max[a], `${kind} max ${a}`).toBeLessThanOrEqual(p.max[i] + 0.6)
      })
      expect(buildPart(kind).children.filter((o) => o instanceof THREE.Mesh).length, kind).toBeLessThanOrEqual(10)
    }
  })
})

describe('kurulu çizgi izleyen', () => {
  it('yuvalar benzersiz: iki parça aynı noktaya oturmaz', () => {
    const keys = slots.map((s) => bench.seats[s].pos.join(','))
    expect(new Set(keys).size).toBe(slots.length)
  })
  it('tekerlerin ve sarhoş tekerin en alt noktası zeminde (±1 mm)', () => {
    for (const s of ['dis-sol-arka', 'dis-sag-arka', 'alt-on-orta']) expect(Math.abs(placed(s, 'seat').min.y), s).toBeLessThanOrEqual(1)
  })
  it('IR sensörler şasinin önünde, zeminden 5–10 mm yukarıda', () => {
    for (const s of ['burun-sol', 'burun-sag']) {
      const b = placed(s, 'seat')
      expect(b.min.y, s).toBeGreaterThanOrEqual(5)
      expect(b.min.y, s).toBeLessThanOrEqual(10)
      expect(b.min.x, s).toBeGreaterThan(50)
    }
  })
  it('parçalar birbirinin içine girmez (mil–göbek geçmesi ve şasiye geçen parçalar hariç)', () => {
    // alttan takılanların plaka üstüne çıkan vida başları kartların altındaki boşlukta kalır: kutu plaka üstünde kesilir
    const list = slots.filter((s) => s !== 'govde').map((s) => {
      const b = placed(s, 'seat')
      if (bench.seats[s].pos[1] < 0) b.max.y = Math.min(b.max.y, bench.bodyLift(order))
      return [s, b] as const
    })
    list.forEach(([a, x], i) => {
      for (const [b, y] of list.slice(i + 1)) {
        const kinds = [bench.seats[a].kind, bench.seats[b].kind].sort().join()
        if (kinds === 'teker,tt-motor-alt') continue
        expect(overlap(x, y), `${a} / ${b}`).toBe(false)
      }
    })
  })
  it('patlatılmış görünümde hiçbir parça matın altına inmez', () => {
    for (const s of slots) expect(placed(s, 'seat', true).min.y, s).toBeGreaterThanOrEqual(-1)
  })
  it('motorlar takılırken mata gömülmez', () => {
    const lift = bench.bodyLift(['sasi'])
    for (const s of ['ic-sol-arka', 'ic-sag-arka']) expect(placed(s, 'seat').min.y - bench.bodyLift(order) + lift, s).toBeGreaterThanOrEqual(-1)
  })
  it('matta parçalar matın içinde, birbirine ve kurulum alanına değmez', () => {
    const list = slots.map((s) => [s, placed(s, 'mat')] as const)
    const built = new THREE.Box3()
    for (const s of slots) built.union(placed(s, 'seat'))
    built.translate(new THREE.Vector3(bench.assemblyAt[0], 0, bench.assemblyAt[1]))
    for (const [s, b] of [...list, ['kurulu', built] as const]) {
      expect(Math.max(-b.min.x, b.max.x), s).toBeLessThanOrEqual(bench.mat.w / 2)
      expect(Math.max(-b.min.z, b.max.z), s).toBeLessThanOrEqual(bench.mat.d / 2)
    }
    list.forEach(([a, x], i) => {
      expect(x.max.x < built.min.x || x.max.z < built.min.z || x.min.z > built.max.z, `${a} / kurulum`).toBe(true)
      for (const [b, y] of list.slice(i + 1)) expect(overlap(x, y), `${a} / ${b}`).toBe(false)
    })
  })
  it('tekerler motorlardan önce açılmaz', () => {
    expect(openSlots(['sasi'], [], bench)).not.toContain('dis-sol-arka')
    expect(openSlots(['sasi', 'motorlar'], [], bench)).toContain('dis-sol-arka')
  })
  it('hiçbir pin konumu NaN değil', () => {
    for (const p of cizgiKit.referenceCircuit().parts) for (const pin of PINS[p.type]) expect(pinWorld(p.id, pin, places)!.every(Number.isFinite), `${p.id}.${pin}`).toBe(true)
  })
})
