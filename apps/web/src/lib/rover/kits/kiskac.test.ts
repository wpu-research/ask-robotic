import { describe, expect, it } from 'vitest'
import { removeWire } from '@/lib/lab/ops'
import { b, ifThen, onStart, project } from '@/lib/mikro/program'
import { evaluateMission } from '@/lib/mikro/robot-missions'
import type { AssemblyState } from '../contract'
import { kitAssemblyComplete, kitPlaceStep, type TaskLevel } from '../kit'
import { kiskacKit as kit } from './kiskac'

const N = Number(process.env.KISKAC_SEEDS ?? 200)
const LEVELS: TaskLevel[] = ['orta', 'lise']
const ref = () => kit.analyzeWiring(kit.referenceCircuit())

/** Yorum ve metinler atıldıktan sonra parantezler dengeli mi. */
function balanced(code: string): boolean {
  const s = code.replace(/\/\/.*$|\/\*[\s\S]*?\*\/|"(\\.|[^"\\])*"/gm, '')
  return [['{', '}'], ['(', ')']].every(([a, z]) => {
    let n = 0
    for (const ch of s) { if (ch === a) n++; else if (ch === z && --n < 0) return false }
    return n === 0
  })
}

describe('kıskaçlı robot görevleri: hazır çözüm her tohumda hedefe ulaşır', () => {
  for (const kind of kit.taskKinds) for (const level of LEVELS) {
    it(`${kind} / ${level}`, () => {
      const profile = kit.profile(ref())
      const fails: string[] = []
      for (let i = 1; i <= N; i++) {
        const seed = i * 7919
        const m = kit.mission({ kind, seed, level })
        // hem hazır gövdeyle hem öğrencinin (doğru kablolanmış) robot profiliyle
        for (const p of [undefined, profile]) {
          const r = evaluateMission(m, m.solution(), p)
          if (!r.done) fails.push(`${seed}: ${r.error ?? r.status.filter((s) => !s.done).map((s) => s.id).join(',')}`)
        }
      }
      expect(fails).toEqual([])
    }, 600_000)
  }

  it('kimlikler, belirlenimcilik, İngilizce hedefler', () => {
    const t = { kind: 'ayikla', seed: 5, level: 'orta' as const }
    expect(kit.mission(t).id).toBe('kiskac-ayikla-5')
    expect(kit.mission(t).scene()).toEqual(kit.mission(t).scene())
    expect(kit.mission(t).scene()).not.toEqual(kit.mission({ ...t, seed: 6 }).scene())
    expect(kit.practice('orta').map((m) => m.id)).toEqual(kit.taskKinds.map((k) => `kiskac-${k}`))
    for (const m of kit.practice('lise')) expect(Object.keys(m.en.goals!).sort()).toEqual(m.goals.map((g) => g.id).sort())
  })
})

describe('kıskaçlı robot kablolaması', () => {
  it('önerilen kablolama: bütün denetimler geçer', () => {
    const w = ref()
    expect(w.checks.filter((c) => !c.ok)).toEqual([])
    expect(w.driveOk).toBe(true)
    expect(w.pins).toEqual(kit.defaultPins)
    expect(new Set(w.sensors)).toEqual(new Set(['distance', 'gripper', 'color', 'force']))
  })

  it('kablosuz devrede hiçbir şey çalışmaz', () => {
    const w = kit.analyzeWiring(kit.starterCircuit())
    expect(w.driveOk).toBe(false)
    expect(w.sensors).toEqual([])
  })

  it('renk sensörü bağlı değilse ayıklama başarısız, taşıma başarılı', () => {
    const c = kit.referenceCircuit()
    const wire = c.wires.find((x) => [x.a, x.b].some((p) => p.part === 'renk' && p.pin === 'OUT'))!
    const profile = kit.profile(kit.analyzeWiring(removeWire(c, wire.id)))
    const run = (kind: string) => { const m = kit.mission({ kind, seed: 42, level: 'orta' }); return evaluateMission(m, m.solution(), profile).done }
    expect(run('ayikla')).toBe(false)
    expect(run('tasi')).toBe(true)
  })
})

describe('kıskaçlı robot montajı ve kodu', () => {
  it('sırayla tamamlanır; yuvalar, kutular ve tepsi eksiksiz', () => {
    const A = kit.assembly
    let s: AssemblyState = { done: [], mistakes: 0 }
    for (const id of A.order) {
      const r = kitPlaceStep(kit, s, id, A.steps[id].slots[0]!)
      expect(r.ok).toBe(true)
      s = r.state
    }
    expect(kitAssemblyComplete(kit, s)).toBe(true)
    const slots = Object.keys(A.slots).sort()
    expect(A.order.flatMap((id) => A.steps[id].slots).sort()).toEqual(slots)
    expect(Object.keys(A.boxes!).sort()).toEqual(slots)
    expect([...A.tray!].sort()).toEqual([...A.order].sort())
  })

  it('hazır çözümlerden uyarısız, dengeli kod', () => {
    for (const kind of kit.taskKinds) {
      const { code, warnings } = kit.ino(kit.mission({ kind, seed: 7, level: 'lise' }).solution(), kit.defaultPins)
      expect(warnings).toEqual([])
      expect(balanced(code)).toBe(true)
      expect(code).toContain('kiskacServo(-60);')
      expect(code).toContain('mesafeCm()')
      for (const bad of ['desteklenmeyen', 'jiroskop', 'Wire', 'rover']) expect(code).not.toContain(bad)
    }
  })

  it('küp tutuyor / küp rengi blokları ve bağlı olmayan pinler', () => {
    const p = project('t', [onStart(ifThen(b('rb_holding'), [b('rb_stop')]), ifThen(b('rb_held_is', { f: { C: 'mavi' } }), [b('rb_stop')]))])
    const ok = kit.ino(p, kit.defaultPins)
    for (const s of ['const int COLOR = A0;', 'bool kupRengi_mavi() {', 'bool kiskacDolu() {', 'if (kupRengi_mavi())']) expect(ok.code).toContain(s)
    const none = kit.ino(p, {})
    expect(none.warnings.some((w) => w.includes('COLOR'))).toBe(true)
    expect(none.code).not.toContain('const int COLOR')
    expect(balanced(none.code)).toBe(true)
  })
})
