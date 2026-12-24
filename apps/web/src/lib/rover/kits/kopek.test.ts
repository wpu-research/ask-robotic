import { describe, expect, it } from 'vitest'
import { evaluateMission, runMission } from '../../mikro/robot-missions'
import { kitAssemblyComplete, kitPlaceStep } from '../kit'
import type { AssemblyState } from '../contract'
import { KOPEK_PROFILE } from '../kopek/model'
import { kopekKit } from './kopek'

const N = Number(process.env.KOPEK_SEEDS ?? 200)

describe('robot köpek kiti', () => {
  for (const kind of kopekKit.taskKinds) for (const level of ['orta', 'lise'] as const) {
    it(`${kind} / ${level}: hazır çözüm ${N} tohumda geçer`, () => {
      const fails: string[] = []
      for (let i = 1; i <= N; i++) {
        const seed = i * 7919
        const m = kopekKit.mission({ robot: 'kopek', kind, seed, level })
        expect(m.id).toBe(`kopek-${kind}-${seed}`)
        const r = evaluateMission(m, m.solution(), KOPEK_PROFILE)
        if (!r.done) fails.push(`${seed}: ${r.error ?? r.status.filter((s) => !s.done).map((s) => s.id).join(',')}`)
      }
      expect(fails).toEqual([])
    }, 600_000)
  }

  it('alıştırmalar: kimlik kopek-<tür>, çözüm geçer', () => {
    for (const m of kopekKit.practice('orta')) {
      expect(m.id).toMatch(/^kopek-(yuru|engel|rampa)$/)
      expect(evaluateMission(m, m.solution(), KOPEK_PROFILE).done).toBe(true)
    }
  })

  it('öğretmen devresi: bütün denetimler tamam, profil sağlam', () => {
    const w = kopekKit.analyzeWiring(kopekKit.referenceCircuit())
    expect(w.checks.filter((c) => !c.ok)).toEqual([])
    expect(w.driveOk).toBe(true)
    const p = kopekKit.profile(w)
    expect(p.legs?.servo).toEqual([1, 1, 1, 1, 1, 1, 1, 1])
    expect([...p.sensors].sort()).toEqual(['buzzer', 'distance', 'gyro', 'legs'])
    const empty = kopekKit.analyzeWiring(null)
    expect(empty.driveOk).toBe(false)
    expect(kopekKit.profile(empty).sensors).toEqual([])
  })

  // kablo değiştirme yardımcısı: `drop` ucuna giden kabloları çıkarır, `add` kablosunu ekler
  const rewire = (drop: string[], add: Array<[string, string]> = []) => {
    const c = kopekKit.referenceCircuit(), R = (s: string) => ({ part: s.split('.')[0], pin: s.split('.')[1] })
    const hit = (r: { part: string; pin: string }) => drop.includes(`${r.part}.${r.pin}`)
    return kopekKit.analyzeWiring({ ...c, wires: [...c.wires.filter((w) => !hit(w.a) && !hit(w.b)), ...add.map(([x, y], i) => ({ ...c.wires[0], id: `yeni${i}`, a: R(x), b: R(y) }))] })
  }
  const bad = (w: ReturnType<typeof kopekKit.analyzeWiring>) => w.checks.filter((c) => !c.ok).map((c) => c.id)

  it('PCA9685: servo yalnız kendi kanalında çalışır', () => {
    // sol ön kalça ve diz sinyalleri yer değiştirmiş
    const w = rewire(['servoSolOnKalca.SIG', 'servoSolOnDiz.SIG'], [['servoSolOnKalca.SIG', 'pca.S1'], ['servoSolOnDiz.SIG', 'pca.S0']])
    expect(w.pins).toMatchObject({ CH0: 'PCA 1', CH1: 'PCA 0' })
    expect(w.servo).toEqual([0, 0, 1, 1, 1, 1, 1, 1])
    expect(bad(w)).toEqual(['servo-0', 'servo-1'])
    // sinyali Uno'ya bağlamak yetmez
    expect(rewire(['servoSolOnKalca.SIG'], [['servoSolOnKalca.SIG', 'uno.D2']]).servo).toEqual([0, 1, 1, 1, 1, 1, 1, 1])
  })
  it('PCA9685: V+, I2C ya da mantık beslemesi yoksa hiçbir servo dönmez', () => {
    const v = rewire(['pca.V+'], [['pca.V+', 'uno.5V']])
    expect(v.driveOk).toBe(false); expect(bad(v)).toContain('pca-guc')
    expect(v.checks.find((c) => c.id === 'pca-guc')!.tr).toContain('Arduino 5V')
    for (const pin of ['pca.SDA', 'pca.SCL', 'pca.VCC']) {
      const w = rewire([pin])
      expect(w.servo, pin).toEqual([0, 0, 0, 0, 0, 0, 0, 0]); expect(bad(w), pin).toContain('pca-mantik'); expect(w.sensors, pin).not.toContain('legs')
    }
  })
  it('PCA9685: jiroskop bağlı olmasa da servolar çalışır', () => {
    const w = rewire(['imu.SDA'])
    expect(bad(w)).toEqual(['i2c']); expect(w.servo).toEqual([1, 1, 1, 1, 1, 1, 1, 1]); expect(w.sensors).not.toContain('gyro')
  })
  it('kartsız eski kayıt (servolar Uno pinlerinde) eskisi gibi tam geçer', () => {
    const c = kopekKit.referenceCircuit(), R = (part: string, pin: string) => ({ part, pin })
    const ids = c.parts.filter((p) => p.type === 'servo').map((p) => p.id)
    const wires = c.wires.filter((w) => w.a.part !== 'pca' && w.b.part !== 'pca')
    ids.forEach((id, i) => { for (const [k, [a, b]] of ([[R(id, 'VCC'), R('reg', 'VOUT')], [R(id, 'GND'), R('reg', 'GND')], [R(id, 'SIG'), R('uno', `D${i + 2}`)]] as const).entries()) wires.push({ ...c.wires[0], id: `e${i}-${k}`, a, b }) })
    const w = kopekKit.analyzeWiring({ parts: c.parts.filter((p) => p.id !== 'pca'), wires })
    expect(bad(w)).toEqual([]); expect(w.driveOk).toBe(true); expect(w.pins).toMatchObject({ CH0: 'D2', CH7: 'D9' })
  })

  it('montaj sırayla tamamlanır', () => {
    let s: AssemblyState = { done: [], mistakes: 0 }
    for (const id of kopekKit.assembly.order) {
      const st = kopekKit.assembly.steps[id]
      for (const slot of st.slots) expect(kopekKit.assembly.slots[slot]).toBeDefined()
      const r = kitPlaceStep(kopekKit, s, id, st.slots[0])
      expect(r.ok).toBe(true)
      s = r.state
    }
    expect(kitAssemblyComplete(kopekKit, s)).toBe(true)
    expect(Object.keys(kopekKit.assembly.boxes!).sort()).toEqual(Object.keys(kopekKit.assembly.slots).sort())
    expect([...kopekKit.assembly.tray!].sort()).toEqual([...kopekKit.assembly.order].sort())
  })

  it('bir servo bağlı değilken köpek sapar ve görev başarısız olur', () => {
    const ref = kopekKit.referenceCircuit()
    // sol ön diz servosunun sinyal kablosunu çıkar
    const cut = { ...ref, wires: ref.wires.filter((w) => !((w.a.part === 'servoSolOnDiz' && w.a.pin === 'SIG') || (w.b.part === 'servoSolOnDiz' && w.b.pin === 'SIG'))) }
    const w = kopekKit.analyzeWiring(cut)
    expect(w.checks.find((c) => c.id === 'servo-1')?.ok).toBe(false)
    const prof = kopekKit.profile(w)
    expect(prof.legs?.servo[1]).toBe(0)
    for (const kind of kopekKit.taskKinds) {
      const m = kopekKit.mission({ robot: 'kopek', kind, seed: 4242, level: 'orta' })
      expect(evaluateMission(m, m.solution(), prof).done, kind).toBe(false)
    }
    const m = kopekKit.mission({ robot: 'kopek', kind: 'yuru', seed: 4242, level: 'orta' })
    const good = runMission(m, m.solution(), KOPEK_PROFILE).robot!, bad = runMission(m, m.solution(), prof).robot!
    expect(Math.hypot(good.x - bad.x, good.y - bad.y)).toBeGreaterThan(0.1)
  })

  it('rampada tırıs devrilir (eğim ölçmeden)', () => {
    const m = kopekKit.mission({ robot: 'kopek', kind: 'rampa', seed: 99, level: 'orta' })
    const naive = { ...m.solution(), workspace: { blocks: { languageVersion: 0, blocks: [{ type: 'mk_on_start', inputs: { DO: { block: { type: 'kp_gait', fields: { GAIT: 'trot' }, inputs: { P: { shadow: { type: 'math_number', fields: { NUM: 70 } } } } } } } }] } } }
    expect(runMission(m, naive, KOPEK_PROFILE).robot!.fallen).toBe(true)
  })

  it('ino PCA9685 kodu üretir', () => {
    const m = kopekKit.mission({ robot: 'kopek', kind: 'rampa', seed: 1, level: 'orta' })
    const { code } = kopekKit.ino(m.solution(), kopekKit.defaultPins)
    expect(code).toContain('PCA_ADRES = 0x40')
    expect(code).toContain('#include <Wire.h>')
    expect(code).toMatch(/kpYuru\(2, 100\)/)
    expect(code).toContain('kpOnEgim()')
    expect(code).toContain('kpBaslat();')
    expect(code).not.toContain('desteklenmeyen')
    const e = kopekKit.mission({ robot: 'kopek', kind: 'engel', seed: 1, level: 'orta' })
    const c2 = kopekKit.ino(e.solution(), kopekKit.defaultPins).code
    expect(c2).toContain('kpDon(')
    expect(c2).toContain('kpGit(40)')
    expect(c2).toContain('mesafeCm()')
  })
})
