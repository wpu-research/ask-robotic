// 3B yetenek sözleşmesi (`kit.three`): verisi olan her kitte eksik yuva, parça, tezgâh yeri, model ya da hedef seti
// burada yakalanır; verisi olmayan kit eski görünümünde kalır. Yeni kit eklendiğinde bu dosyaya dokunmak gerekmez.
import { renderToString } from 'react-dom/server'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { PINS } from '@/lib/lab/contract'
import { openSlots } from '@/lib/rover/bench3d'
import { ROBOT_IDS, type RobotKit } from '@/lib/rover/kit'
import { KITS } from '@/lib/rover/kits'
import { PART_SCALE, PIN_LOCAL, partBounds, pinWorld } from '@/lib/rover/wiring3d'
import { ARENA_MODELS, PART_MODELS } from './kit-models'
import { MontajStep } from './montaj-step'
import { buildElectronic } from './parts3d'

const kits = ROBOT_IDS.map((id) => [id, KITS[id]] as const)
const withAssembly = kits.filter(([, k]) => k.three?.assembly)
const withWiring = kits.filter(([, k]) => k.three?.wiring)
const withArena = kits.filter(([, k]) => k.three?.arena)
const montaj = (kit: RobotKit) => renderToString(<MontajStep kit={kit} value={{ done: [], mistakes: 0 }} onChange={() => {}} en={false} locked={false} />)

it('rover üç 3B yeteneğin üçüne de sahiptir', () => {
  for (const list of [withAssembly, withWiring, withArena]) expect(list.map(([id]) => id)).toContain('rover')
})

it('çizgi izleyen 3B montaj ve kablolamaya sahiptir, arenası henüz yoktur', () => {
  for (const list of [withAssembly, withWiring]) expect(list.map(([id]) => id)).toContain('cizgi')
  expect(KITS.cizgi.three?.arena).toBeUndefined()
})

it('kıskaçlı 3B montaj ve kablolamaya sahiptir, arenası henüz yoktur', () => {
  for (const list of [withAssembly, withWiring]) expect(list.map(([id]) => id)).toContain('kiskac')
  expect(KITS.kiskac.three?.arena).toBeUndefined()
})

it('robot köpek 3B montaj ve kablolamaya sahiptir, arenası henüz yoktur', () => {
  for (const list of [withAssembly, withWiring]) expect(list.map(([id]) => id)).toContain('kopek')
  expect(KITS.kopek.three?.arena).toBeUndefined()
})

describe.each(withAssembly)('3B montaj verisi: %s', (id, kit) => {
  const bench = kit.three!.assembly!
  const { order, steps, slots, boxes, tray } = kit.assembly

  it('her adımın her yuvasının 3B yeri, parça modeli ve kutusu var', () => {
    expect(Object.keys(bench.seats).sort()).toEqual(Object.keys(slots).sort())
    const models = PART_MODELS[id]!
    expect(models, 'PART_MODELS kaydı').toBeDefined()
    for (const step of order) for (const slot of steps[step].slots) {
      const seat = bench.seats[slot]
      expect(seat, slot).toBeDefined()
      expect(seat.step, slot).toBe(step)
      expect(bench.partKinds, slot).toContain(seat.kind)
      expect(models.box[seat.kind], seat.kind).toBeDefined()
      expect(models.build(seat.kind), seat.kind).toBeInstanceOf(THREE.Group)
    }
  })

  it('taşıyıcı kuralı kurulum sırasıyla çelişmez: sıradaki adımın bütün yuvaları açıktır', () => {
    const done: string[] = []
    for (const step of order) {
      const open = openSlots(done, [], bench) as string[]
      for (const slot of steps[step].slots) expect(open, `${step}: ${slot}`).toContain(slot)
      done.push(step)
    }
  })

  it('2B yedek şemanın kutuları ve tepsisi (verildiyse) eksiksiz', () => {
    if (boxes) expect(Object.keys(boxes).sort()).toEqual(Object.keys(slots).sort())
    if (tray) expect([...tray].sort()).toEqual([...order].sort())
  })

  it('tezgâhlı montaj ekranı açılır', () => {
    expect(montaj(kit)).toContain('data-testid="rover-montaj"')
  })
})

describe.each(withWiring)('3B kablolama verisi: %s', (_id, kit) => {
  const { places, board } = kit.three!.wiring!

  it('devredeki her parçanın tezgâh yeri, modeli ve her pininin konumu var', () => {
    for (const circuit of [kit.starterCircuit(), kit.referenceCircuit()]) {
      for (const part of circuit.parts) {
        expect(places[part.id], part.id).toBeDefined()
        expect(places[part.id].type, part.id).toBe(part.type)
        expect(PART_SCALE[part.type], part.type).toBeDefined()
        expect(PIN_LOCAL[part.type], part.type).toBeDefined()
        expect(buildElectronic(part.type), part.type).not.toBeNull()
        for (const pin of PINS[part.type]) expect(pinWorld(part.id, pin, places), `${part.id}.${pin}`).not.toBeNull()
      }
    }
  })

  it('parça kutuları tezgâhın içinde ve birbiriyle çakışmaz', () => {
    const ids = kit.starterCircuit().parts.map((p) => p.id)
    ids.forEach((a, i) => {
      const [x0, x1, z0, z1] = partBounds(a, places)!
      expect(Math.max(-x0, x1), a).toBeLessThanOrEqual(board.w / 2)
      expect(Math.max(-z0, z1), a).toBeLessThanOrEqual(board.d / 2)
      for (const b of ids.slice(i + 1)) {
        const [u0, u1, v0, v1] = partBounds(b, places)!
        expect(x0 < u1 && u0 < x1 && z0 < v1 && v0 < z1, `${a} / ${b}`).toBe(false)
      }
    })
  })
})

describe.each(withArena)('arena köprüsü: %s', (_id, kit) => {
  const arena = kit.three!.arena!
  const wiring = kit.analyzeWiring(kit.referenceCircuit())

  it('model kayıtlı, boş taslak ve dosya adı var', () => {
    expect(ARENA_MODELS[arena.model], arena.model).toBeDefined()
    expect(arena.sketchFile).toMatch(/\.ino$/)
    expect(arena.blankSketch).toContain('void setup()')
    expect(arena.blankSketch).toContain('void loop()')
  })

  it('her görev türünün arena sahnesi ve hedef seti var', () => {
    for (const kind of kit.taskKinds) {
      expect(arena.kinds, kind).toContain(kind)
      const m = kit.mission({ robot: kit.id, kind, seed: 7, level: 'orta' })
      const goals = arena.goals(m)
      expect(goals.length, kind).toBeGreaterThan(0)
      for (const g of goals) expect(m.goals.map((x) => x.id), `${kind}: ${g.id}`).toContain(g.id)
      const scene = arena.scene(m, wiring)
      expect(scene.model).toBe(arena.model)
      expect(scene.hardware?.motors, kind).toBeDefined()
      expect(arena.skeleton(m, wiring.pins), kind).toContain('void loop()')
    }
  })
})

describe.each(kits)('3B verisi olmayan adım eski görünümde: %s', (id, kit) => {
  it('montaj verisi yoksa genel montaj ekranı açılır, parça modeli aranmaz', () => {
    if (kit.three?.assembly) return
    expect(montaj(kit)).toContain('data-testid="kit-montaj"')
    expect(PART_MODELS[id]).toBeUndefined()
  })
})
