import { describe, expect, it } from 'vitest'
import { removeWire } from '@/lib/lab/ops'
import { onStart, project } from '@/lib/mikro/program'
import { evaluateMission } from '@/lib/mikro/robot-missions'
import type { AssemblyState } from '../contract'
import { kitAssemblyComplete, kitBom, kitNextStep, kitPlaceStep, type TaskLevel } from '../kit'
import { cizgiKit as kit } from './cizgi'

const N = Number(process.env.ROVER_SEEDS ?? 200)

describe('çizgi robotu görevleri: hazır çözüm her tohumda hedefe ulaşır', () => {
  for (const kind of kit.taskKinds) {
    it(`${kind}: ${N} tohum`, () => {
      const fails: string[] = []
      for (let i = 1; i <= N; i++) {
        const level: TaskLevel = i % 2 ? 'orta' : 'lise'
        const m = kit.mission({ robot: 'cizgi', kind, seed: i * 7919, level })
        const r = evaluateMission(m, m.solution())
        if (!r.done) fails.push(`${i * 7919} ${level}: ${r.error ?? r.status.filter((s) => !s.done).map((s) => s.id).join(',')}`)
      }
      expect(fails).toEqual([])
    }, 600_000)

    it(`${kind}: boş program başaramaz, referans devre profiliyle çözülür, sahne belirlenimci`, () => {
      const t = { robot: 'cizgi' as const, kind, seed: 4242, level: 'lise' as const }
      const m = kit.mission(t)
      expect(m.id).toBe(`cizgi-${kind}-4242`)
      expect(evaluateMission(m, project('boş', [onStart()])).done).toBe(false)
      expect(evaluateMission(m, m.solution(), kit.profile(kit.analyzeWiring(kit.referenceCircuit()))).done).toBe(true)
      expect(kit.mission(t).scene()).toEqual(m.scene())
      expect(kit.mission({ ...t, seed: 4243 }).scene().lines).not.toEqual(m.scene().lines)
    })
  }
  it('alıştırmalar', () => {
    for (const level of ['orta', 'lise'] as const) {
      const ms = kit.practice(level)
      expect(ms.map((m) => m.id)).toEqual(['cizgi-hizli', 'cizgi-kavsak', 'cizgi-kesik'])
      for (const m of ms) expect(evaluateMission(m, m.solution()).done, m.id).toBe(true)
    }
  })
})

describe('çizgi robotu montajı', () => {
  it('adımlar, yuvalar ve parça listesi tutarlı; sırayla tamamlanır', () => {
    let s: AssemblyState = { done: [], mistakes: 0 }
    expect(kit.assembly.order).toHaveLength(10)
    expect(kitPlaceStep(kit, s, 'motorlar', 'ic-sol-arka').ok).toBe(false)
    expect(kitPlaceStep(kit, s, 'sasi', 'ust-on').state.mistakes).toBe(1)
    for (let id = kitNextStep(kit, s); id; id = kitNextStep(kit, s)) {
      const step = kit.assembly.steps[id]
      for (const slot of step.slots) expect(kit.assembly.slots[slot]).toBeDefined()
      const r = kitPlaceStep(kit, s, id, step.slots[0])
      expect(r.ok).toBe(true)
      s = r.state
    }
    expect(kitAssemblyComplete(kit, s)).toBe(true)
    expect(new Set(kitBom(kit).map((p) => p.id)).size).toBe(kitBom(kit).length)
  })
  it('çizim: her yuvanın kutusu var, tuvale sığar ve çakışmaz; tepsi karışık', () => {
    const { boxes, slots, tray, order } = kit.assembly
    expect(Object.keys(boxes!).sort()).toEqual(Object.keys(slots).sort())
    const all = Object.entries(boxes!)
    for (const [id, [x, y, w, h]] of all) {
      expect(x - w / 2 >= 0 && x + w / 2 <= 400 && y - h / 2 >= 0 && y + h / 2 <= 530, id).toBe(true)
      for (const [other, [a, b, c, d]] of all) if (other !== id) expect(Math.abs(x - a) >= (w + c) / 2 || Math.abs(y - b) >= (h + d) / 2, `${id}/${other}`).toBe(true)
    }
    expect([...tray!].sort()).toEqual([...order].sort())
    expect(tray).not.toEqual(order)
  })
})

describe('çizgi robotu kablolaması', () => {
  it('kablosuz devre çalışmaz; referans devre tam', () => {
    const none = kit.analyzeWiring(kit.starterCircuit())
    expect(none.driveOk).toBe(false)
    expect(none.sensors).toEqual([])
    const w = kit.analyzeWiring(kit.referenceCircuit())
    expect(w.checks.filter((c) => !c.ok)).toEqual([])
    expect(w.driveOk).toBe(true)
    expect(w.pins).toEqual(kit.defaultPins)
  })
  it('çizgi sensörü kablosu çıkınca sensör yok', () => {
    const c = kit.referenceCircuit()
    const wire = c.wires.find((x) => [x.a, x.b].some((p) => p.part === 'cizgiSol' && p.pin === 'OUT'))!
    expect(kit.analyzeWiring(removeWire(c, wire.id)).sensors).not.toContain('line')
  })
})

describe('çizgi robotu .ino', () => {
  for (const kind of kit.taskKinds) {
    it(`${kind}: uyarısız, rover'a özgü iz yok`, () => {
      const { code, warnings } = kit.ino(kit.mission({ kind, seed: 7, level: 'orta' }).solution(), kit.defaultPins)
      for (const s of ['void setup() {', 'void loop() {', 'cizgide(SOL)', 'cizgide(SAG)', 'digitalWrite(LED, HIGH);']) expect(code).toContain(s)
      expect(warnings).toEqual([])
      for (const s of ['rover', 'MPU6050', 'Wire', 'gyro', 'desteklenmeyen', 'UYARI']) expect(code).not.toContain(s)
      if (kind === 'kavsak') { expect(code).toContain('* 4.25;'); expect(code).toContain('43 mm teker') }
    })
  }
})
