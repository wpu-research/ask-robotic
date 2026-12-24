// Robot köpeğin 3B geometrisi: parça kutuları, zemine oturuş, mil hizaları, matta ve robotta çakışma, PCA9685 pin düzeni.
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { PINS } from '@/lib/lab/contract'
import { openSlots } from '@/lib/rover/bench3d'
import { kopekKit } from '@/lib/rover/kits/kopek'
import { DIM_KOPEK as D } from '@/lib/rover/kits/kopek-3d'
import { PIN_MM, pinWorld } from '@/lib/rover/wiring3d'
import { PART_BOX, buildElectronic, buildPart, type MechKind } from './parts3d'
import { PARTS_KOPEK } from './parts3d-kopek'

const bench = kopekKit.three!.assembly!
const { places } = kopekKit.three!.wiring!
const { order } = kopekKit.assembly
const slots = Object.keys(bench.seats)

function box(slot: string, where: 'seat' | 'mat', explode = false): THREE.Box3 {
  const s = bench.seats[slot], g = buildPart(s.kind as MechKind)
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
const overlap = (a: THREE.Box3, b: THREE.Box3) => (['x', 'y', 'z'] as const).every((k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > 0.2)

describe('robot köpek 3B', () => {
  it('modeller PART_BOX içinde ve az ağlı', () => {
    for (const kind of [...PARTS_KOPEK, 'pca9685'] as const) {
      const g = buildPart(kind), b = new THREE.Box3().setFromObject(g, true), p = PART_BOX[kind]
      ;(['x', 'y', 'z'] as const).forEach((a, i) => {
        expect(b.min[a], `${kind} min ${a}`).toBeGreaterThanOrEqual(p.min[i] - 0.6)
        expect(b.max[a], `${kind} max ${a}`).toBeLessThanOrEqual(p.max[i] + 0.6)
      })
      expect(g.children.filter((o) => o instanceof THREE.Mesh).length, kind).toBeLessThanOrEqual(14)
    }
  })
  it('dört ayak da zemine basar, sol-sağ simetriktir', () => {
    const legs = ['bacak-sol-on', 'bacak-sag-on', 'bacak-sol-arka', 'bacak-sag-arka'].map((s) => box(s, 'seat'))
    for (const b of legs) expect(Math.abs(b.min.y)).toBeLessThanOrEqual(1)
    expect(legs[0].min.z).toBeCloseTo(-legs[1].max.z, 1)
    expect(legs[0].min.x).toBeCloseTo(legs[1].min.x, 1)
  })
  it('kalça milleri uyluğa kadar uzanır; bacak gövdeye sürtmez', () => {
    for (const side of ['sol', 'sag']) for (const end of ['on', 'arka']) {
      const hip = bench.seats[`kalca-${side}-${end}`], leg = bench.seats[`bacak-${side}-${end}`]
      expect(hip.pos[0]).toBe(leg.pos[0]); expect(hip.pos[1]).toBe(leg.pos[1])
      const h = box(`kalca-${side}-${end}`, 'seat')
      expect(Math.max(-h.min.z, h.max.z)).toBeGreaterThan(D.legZ)
    }
    expect(D.legZ).toBeGreaterThan(D.wid / 2)
  })
  it('parçalar birbirinin içine girmez (plaka arası servolar ve mil geçmesi hariç)', () => {
    const list = slots.map((s) => [s, box(s, 'seat'), bench.seats[s].step] as const)
    // buzzer bacakları üst plakadaki delikten geçer: plakanın üstünde kalan gövdesi ölçülür
    for (const [s, b] of list) if (s === 'ust-arka-kose') b.min.y = bench.bodyLift(order)
    list.forEach(([a, x, sa], i) => {
      for (const [b, y, sb] of list.slice(i + 1)) {
        const pair = [sa, sb].sort().join()
        // bacak eğik olduğundan kutusu gövdeye taşar: köşe noktalarıyla ayrıca denetlenir
        if (pair === 'govde,kalca' || pair === 'bacak,kalca' || pair === 'bacak,govde') continue
        // vida başları plakanın dışına taşar: karta değil, boşluğa denk geldiği sabit yerlerle denetlenir
        if (pair.includes('govde')) { y.min.y = Math.max(y.min.y, x.min.y); if (y.min.y >= bench.bodyLift(order) - 0.1 || y.max.y <= bench.bodyLift(order) - 2 * D.thick - D.gap + 0.1) continue }
        expect(overlap(x, y), `${a} / ${b}`).toBe(false)
      }
    })
  })
  it('bacağın gövde hizasındaki bütün noktaları plakanın dışındadır', () => {
    const v = new THREE.Vector3()
    for (const kind of ['bacak-sol', 'bacak-sag'] as const) for (const m of buildPart(kind).children) {
      if (!(m instanceof THREE.Mesh)) continue
      const pos = m.geometry.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i)
        const z = Math.abs(v.z + (kind === 'bacak-sag' ? D.legZ : -D.legZ))
        if (v.y + D.hipY > -2 * D.thick - D.gap) expect(z).toBeGreaterThan(D.wid / 2)
      }
    }
  })
  it('kablo uçları karttaki pinlerin üstüne gelir (PCA9685, buck)', () => {
    const v = new THREE.Vector3()
    for (const type of ['pca9685', 'buck'] as const) {
      const pts: THREE.Vector3[] = []
      for (const m of buildElectronic(type)!.children) if (m instanceof THREE.Mesh) {
        const pos = m.geometry.getAttribute('position')
        for (let i = 0; i < pos.count; i++) pts.push(v.fromBufferAttribute(pos, i).clone())
      }
      // klemens vidası geniş olduğundan yarıçapı 2 mm
      for (const [n, [x, y, z]] of Object.entries(PIN_MM[type]!)) {
        const r = n === 'V+' || n === 'GND2' ? 2.6 : 0.8
        expect(pts.some((p) => Math.hypot(p.x - x, p.z - z) < r && Math.abs(p.y - y) < 0.6), `${type}.${n}`).toBe(true)
      }
    }
  })
  it('vida başları kartların altına gelmez', () => {
    for (const s of ['ust-arka', 'ust-on', 'ust-orta', 'ust-arka-kose']) {
      const b = box(s, 'seat')
      for (const [x, z] of D.posts) expect(x + 2.5 > b.min.x && x - 2.5 < b.max.x && z + 2.5 > b.min.z && z - 2.5 < b.max.z, `${s} ${x},${z}`).toBe(false)
    }
  })
  it('patlatılmış görünümde hiçbir parça matın altına inmez; alttan takılanlar matın üstünde kalır', () => {
    for (const s of slots) { expect(box(s, 'seat', true).min.y, s).toBeGreaterThanOrEqual(-1); expect(box(s, 'seat').min.y, s).toBeGreaterThanOrEqual(-1) }
  })
  it('matta parçalar matın içinde ve üstünde, birbirine ve kurulum alanına değmez', () => {
    const list = slots.map((s) => [s, box(s, 'mat')] as const), built = new THREE.Box3()
    for (const s of slots) built.union(box(s, 'seat'))
    built.translate(new THREE.Vector3(bench.assemblyAt[0], 0, bench.assemblyAt[1]))
    for (const [s, b] of [...list, ['kurulu', built] as const]) {
      expect(Math.max(-b.min.x, b.max.x), s).toBeLessThanOrEqual(bench.mat.w / 2)
      expect(Math.max(-b.min.z, b.max.z), s).toBeLessThanOrEqual(bench.mat.d / 2)
      expect(b.min.y, s).toBeGreaterThanOrEqual(-1.6)
    }
    list.forEach(([a, x], i) => {
      expect(x.max.x < built.min.x, `${a} / kurulum`).toBe(true)
      for (const [b, y] of list.slice(i + 1)) expect(overlap(x, y), `${a} / ${b}`).toBe(false)
    })
  })
  it('bacak kalçadan, pil ve regülatör bacaktan önce açılmaz', () => {
    expect(openSlots(['govde'], [], bench)).not.toContain('bacak-sol-on')
    expect(openSlots(['govde', 'kalca'], [], bench)).toContain('bacak-sol-on')
    expect(openSlots(['govde', 'kalca'], [], bench)).not.toContain('alt-orta')
    expect(openSlots(['govde', 'kalca', 'bacak'], [], bench)).toContain('alt-arka')
  })
  it('PCA9685 ve buck: her sözleşme pininin yeri var, pinler ayrık, kanallar sırayla dizili', () => {
    for (const type of ['pca9685', 'buck'] as const) {
      const pins = PIN_MM[type]!
      expect(Object.keys(pins).sort()).toEqual([...PINS[type]].sort())
      const pts = Object.values(pins)
      pts.forEach((p, i) => { for (const q of pts.slice(i + 1)) expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeGreaterThanOrEqual(2.5) })
    }
    for (let i = 1; i < 8; i++) expect(PIN_MM.pca9685![`S${i}`][0]).toBeGreaterThan(PIN_MM.pca9685![`S${i - 1}`][0])
    for (const p of kopekKit.referenceCircuit().parts) for (const pin of PINS[p.type]) expect(pinWorld(p.id, pin, places)!.every(Number.isFinite), `${p.id}.${pin}`).toBe(true)
  })
})
