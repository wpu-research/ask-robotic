// Kıskaçlı kitin 3B geometrisi: kendine özgü parça modelleri, kurulu robotun zemine oturuşu, kıskaç–küp ilişkisi,
// matta ve robotta çakışma.
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { PINS } from '@/lib/lab/contract'
import { openSlots } from '@/lib/rover/bench3d'
import { kiskacKit } from '@/lib/rover/kits/kiskac'
import { DIM_KISKAC as D } from '@/lib/rover/kits/kiskac/three'
import { pinWorld } from '@/lib/rover/wiring3d'
import { PART_BOX, buildPart, type MechKind } from './parts3d'
import { PARTS_KISKAC } from './parts3d-kiskac'

const bench = kiskacKit.three!.assembly!
const { places } = kiskacKit.three!.wiring!
const { order } = kiskacKit.assembly
const slots = Object.keys(bench.seats)

/** Yuvadaki (ya da mattaki) parça; sahnedeki dönüşümlerin aynısı. */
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
  return g
}
const boxOf = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true)
const box = (slot: string, where: 'seat' | 'mat', explode = false) => boxOf(placed(slot, where, explode))
const overlap = (a: THREE.Box3, b: THREE.Box3) => (['x', 'y', 'z'] as const).every((k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > 0.2)

/** Kurulu parçanın kutuları: kıskaç tek kutu yerine alt düğümleriyle ölçülür (içi boşluklu). */
function solids(slot: string): THREE.Box3[] {
  const g = placed(slot, 'seat')
  if (bench.seats[slot].kind !== 'kiskac-mek') return [boxOf(g)]
  const leaves: THREE.Box3[] = []
  g.traverse((n) => { if (n.name && n !== g && !n.children.some((c) => c.name)) leaves.push(boxOf(n)) })
  return leaves
}
const node = (name: string) => placed('burun', 'seat').getObjectByName(name)!

describe('kıskaçlı kitin parça modelleri', () => {
  it('her yeni modelin sınır kutusu sonlu, sıfırdan büyük ve PART_BOX içinde', () => {
    for (const kind of PARTS_KISKAC) {
      const g = buildPart(kind), b = boxOf(g), size = b.getSize(new THREE.Vector3()), p = PART_BOX[kind]
      ;(['x', 'y', 'z'] as const).forEach((a, i) => {
        expect(Number.isFinite(size[a]) && size[a] > 0, `${kind} ${a}`).toBe(true)
        expect(b.min[a], `${kind} min ${a}`).toBeGreaterThanOrEqual(p.min[i] - 0.6)
        expect(b.max[a], `${kind} max ${a}`).toBeLessThanOrEqual(p.max[i] + 0.6)
      })
      expect(g.children.filter((o) => o instanceof THREE.Mesh).length, kind).toBeLessThanOrEqual(10)
    }
  })
  it('parmaklar ayrı düğümlerdir ve kendi dişli ekseninde döner', () => {
    const g = buildPart('kiskac-mek')
    for (const [name, z] of [['parmak-sol', -D.gearZ], ['parmak-sag', D.gearZ]] as const) {
      const f = g.getObjectByName(name)!
      expect(f.position.toArray(), name).toEqual([0, 0, z])
      expect(f.children.length, name).toBeGreaterThan(0)
    }
  })
})

describe('kurulu kıskaçlı robot', () => {
  it('yuvalar benzersiz: iki parça aynı noktaya oturmaz', () => {
    expect(new Set(slots.map((s) => bench.seats[s].pos.join(','))).size).toBe(slots.length)
  })
  it('tekerlerin ve sarhoş tekerin en alt noktası zeminde (±1 mm)', () => {
    for (const s of ['teker-sol', 'teker-sag', 'on-destek']) expect(Math.abs(box(s, 'seat').min.y), s).toBeLessThanOrEqual(1)
  })
  it('kıskaç şasinin önünde ve zemindeki 4 cm küpü kavrar', () => {
    const open = (['ped--1', 'ped-1'] as const).map((n) => boxOf(node(n)))
    for (const p of open) {
      expect(p.min.x).toBeGreaterThan(100)
      expect(p.min.y).toBeGreaterThan(0)
      expect(p.max.y).toBeLessThan(D.cube)
    }
    // açıkken küp aralığa girer, kapanınca iki çene de küpe değer
    expect(open[0].max.z).toBeLessThan(-D.cube / 2)
    expect(open[1].min.z).toBeGreaterThan(D.cube / 2)
    const g = placed('burun', 'seat')
    g.getObjectByName('parmak-sol')!.rotation.y = -0.07
    g.getObjectByName('parmak-sag')!.rotation.y = 0.07
    g.updateMatrixWorld(true)
    expect(boxOf(g.getObjectByName('ped--1')!).max.z).toBeGreaterThanOrEqual(-D.cube / 2)
    expect(boxOf(g.getObjectByName('ped-1')!).min.z).toBeLessThanOrEqual(D.cube / 2)
    expect(overlap(boxOf(g.getObjectByName('ped--1')!), box('parmak-arasi', 'seat'))).toBe(false)
    expect(overlap(boxOf(g.getObjectByName('ped-1')!), box('parmak-arasi', 'seat'))).toBe(false)
  })
  it('renk sensörü iki parmağın arasında, küpün arka yüzüne 3–8 mm', () => {
    const s = box('parmak-arasi', 'seat'), pads = [boxOf(node('ped--1')), boxOf(node('ped-1'))]
    expect(s.min.z).toBeGreaterThan(pads[0].max.z)
    expect(s.max.z).toBeLessThan(pads[1].min.z)
    // küp çenelerin arasında: arka yüzü sensörün 5 mm önünde
    const rear = s.max.x + 5
    for (const p of pads) expect(p.max.x).toBeGreaterThan(rear + D.cube / 2)
    expect(pads[0].min.x - rear).toBeLessThan(8)
    expect((s.min.y + s.max.y) / 2).toBeLessThan(D.cube)
  })
  it('mesafe sensörü öne bakar ve kıskacın üstünden görür', () => {
    const s = box('ust-on', 'seat'), lift = bench.bodyLift(order)
    expect(s.max.x).toBeGreaterThan(bench.seats['ust-on'].pos[0] + 13)
    expect(s.max.x).toBeLessThanOrEqual(100)
    // dönüştürücülerin alt kenarı (yerel y 3,6) servonun tepesinden yukarıda
    expect(boxOf(node('servo')).max.y).toBeLessThan(lift + 3.6)
  })
  it('parçalar birbirinin içine girmez (mil–göbek geçmesi ve şasiye geçen vidalar hariç)', () => {
    const list = slots.map((s) => {
      const b = solids(s)
      // motor kulağı ve sarhoş teker vidaları plakanın üstüne çıkar
      if (['tt-motor-alt', 'sarhos-teker-kisa'].includes(bench.seats[s].kind)) for (const x of b) x.max.y = Math.min(x.max.y, bench.bodyLift(order) - 3)
      return [s, b] as const
    })
    list.forEach(([a, x], i) => {
      for (const [b, y] of list.slice(i + 1)) {
        if ([bench.seats[a].kind, bench.seats[b].kind].sort().join() === 'teker-56,tt-motor-alt') continue
        expect(x.some((p) => y.some((q) => overlap(p, q))), `${a} / ${b}`).toBe(false)
      }
    })
  })
  it('patlatılmış görünümde hiçbir parça matın altına inmez', () => {
    for (const s of slots) expect(box(s, 'seat', true).min.y, s).toBeGreaterThanOrEqual(-1)
  })
  it('motorlar takılırken mata gömülmez', () => {
    const lift = bench.bodyLift(['sasi'])
    for (const s of ['motor-sol', 'motor-sag']) expect(box(s, 'seat').min.y - bench.bodyLift(order) + lift, s).toBeGreaterThanOrEqual(-1)
  })
  it('matta parçalar matın içinde ve üstünde, birbirine ve kurulum alanına değmez', () => {
    const list = slots.map((s) => [s, box(s, 'mat')] as const)
    const built = new THREE.Box3()
    for (const s of slots) built.union(box(s, 'seat'))
    built.translate(new THREE.Vector3(bench.assemblyAt[0], 0, bench.assemblyAt[1]))
    for (const [s, b] of [...list, ['kurulu', built] as const]) {
      expect(Math.max(-b.min.x, b.max.x), s).toBeLessThanOrEqual(bench.mat.w / 2)
      expect(Math.max(-b.min.z, b.max.z), s).toBeLessThanOrEqual(bench.mat.d / 2)
      expect(b.min.y, s).toBeGreaterThanOrEqual(-1)
    }
    list.forEach(([a, x], i) => {
      expect(x.max.x < built.min.x || x.max.z < built.min.z || x.min.z > built.max.z, `${a} / kurulum`).toBe(true)
      for (const [b, y] of list.slice(i + 1)) expect(overlap(x, y), `${a} / ${b}`).toBe(false)
    })
  })
  it('tekerler motorlardan, renk sensörü kıskaçtan önce açılmaz', () => {
    expect(openSlots(['sasi'], [], bench)).not.toContain('teker-sol')
    expect(openSlots(['sasi', 'motorlar'], [], bench)).toContain('teker-sol')
    expect(openSlots(['sasi'], [], bench)).not.toContain('parmak-arasi')
    expect(openSlots(['sasi', 'kiskac'], [], bench)).toContain('parmak-arasi')
  })
  it('hiçbir pin konumu NaN değil', () => {
    for (const p of kiskacKit.referenceCircuit().parts) for (const pin of PINS[p.type]) expect(pinWorld(p.id, pin, places)!.every(Number.isFinite), `${p.id}.${pin}`).toBe(true)
  })
})
