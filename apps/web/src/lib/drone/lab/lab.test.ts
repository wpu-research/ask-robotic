import { describe, expect, it } from 'vitest'
import { buildToQuadParams, createBuild } from '@/lib/drone/garaj'
import { DroneSim } from '../pyodide/bridge'
import { taskById } from '../pyodide/tasks'
import { accepts, chooseIntent, electronicsPlaced, mechanicalDone, place, propIssues, remove, renderSelection, slotBlocker, swapPart, type Assembly, type Held, type SlotId } from './assembly'
import { INTENTS, type IntentId } from './intents'
import { LAB_KEY, emptyLabState, loadLab, sanitize, saveLab, buildOf, type LabState } from './state'
import { STAGES, STAGE_IDS, labHref, parseLabQuery, stageOutcomeIds } from './stages'
import { stageComplete, stageStatuses, stepsFor, suggestedStage } from './steps'

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m } }
const must = (a: Assembly, slot: SlotId, h: Held): Assembly => { const r = place(a, slot, h); if (!r.ok) throw new Error(r.why.tr); return r.a }
const GOOD: Array<'cw' | 'ccw'> = ['ccw', 'cw', 'cw', 'ccw']

function mechanical(id: IntentId = 'freestyle'): Assembly {
  let a = chooseIntent(id)
  for (let i = 0; i < 4; i++) a = must(a, `motor${i}` as SlotId, 'motor')
  for (let i = 0; i < 4; i++) a = must(a, `prop${i}` as SlotId, GOOD[i] === 'cw' ? 'prop-cw' : 'prop-ccw')
  return must(a, 'strap', 'strap')
}
function fullyBuilt(): Assembly {
  let a = mechanical()
  for (const s of ['esc', 'fc', 'rx', 'vtx', 'battery'] as const) a = must(a, s, s)
  return { ...a, wired: true }
}
const stateOf = (assembly: Assembly): LabState => ({ ...emptyLabState(), assembly })

describe('amaç ön ayarları', () => {
  for (const it of INTENTS) {
    it_(it.id, () => {
      const b = createBuild(it.sel, it.id)
      expect(b.issues.filter((i) => i.severity === 'error'), JSON.stringify(b.issues.map((i) => i.tr))).toEqual([])
      expect(b.ok).toBe(true)
      expect(b.metrics!.twr).toBeGreaterThan(2)
      expect(buildToQuadParams(b)).not.toBeNull()
    })
  }
})
function it_(name: string, fn: () => void) { it(`${name} hatasız ve uçabilir`, fn) }

describe('montaj durum makinesi', () => {
  it('amaç seçmeden yuva kilitli', () => {
    expect(slotBlocker(chooseIntent('freestyle'), 'motor0')).toBeNull()
    expect(place({ ...chooseIntent('freestyle'), intent: null }, 'motor0', 'motor').ok).toBe(false)
  })
  it('pervane motor olmadan, FC ESC olmadan, batarya askı olmadan takılmaz', () => {
    const a = chooseIntent('freestyle')
    expect(place(a, 'prop0', 'prop-ccw').ok).toBe(false)
    expect(place(a, 'fc', 'fc').ok).toBe(false)
    expect(place(a, 'battery', 'battery').ok).toBe(false)
    expect(place(a, 'motor0', 'prop-cw').ok).toBe(false)
    expect(accepts('prop2', 'prop-cw')).toBe(true)
  })
  it('doğru yönlü montaj tamamlanır; yanlış yön uyarı verir ve bitirmez', () => {
    expect(mechanicalDone(mechanical())).toBe(true)
    let a = chooseIntent('freestyle')
    for (let i = 0; i < 4; i++) a = must(a, `motor${i}` as SlotId, 'motor')
    a = must(a, 'prop0', 'prop-cw') // sağ ön CCW olmalı
    const iss = propIssues(a)
    expect(iss).toHaveLength(1)
    expect(iss[0].tr).toContain('CCW')
    expect(iss[0].tr).toContain('M1')
    a = must(a, 'prop0', 'prop-ccw')
    expect(propIssues(a)).toHaveLength(0)
  })
  it('motor çıkarılınca pervane de çıkar; ESC çıkarılınca FC ve alıcı da', () => {
    const a = fullyBuilt()
    const b = remove(a, 'motor1')
    expect(b.motors[1]).toBe(false); expect(b.props[1]).toBeNull()
    const c = remove(a, 'esc')
    expect(c.fc || c.rx || c.vtx).toBe(false)
    expect(remove(a, 'strap').battery).toBe(false)
  })
  it('parça değişince bağlı yuvalar boşalır', () => {
    const a = swapPart(mechanical(), 'motor', 'motor-2306-2450')
    expect(a.motors.every((m) => !m)).toBe(true)
    expect(a.props.every((p) => p === null)).toBe(true)
    expect(swapPart(a, 'motor', 'yok')).toBe(a)
  })
  it('sahne seçimi: ESC/FC takılana dek yok, pervane hep null', () => {
    const r = renderSelection(mechanical())
    expect(r.esc).toBeNull(); expect(r.prop).toBeNull(); expect(r.motor).toBe('motor-2207-1750')
    expect(renderSelection(fullyBuilt()).fc).toBe('fc-f7-305')
    expect(renderSelection(chooseIntent('uzun') && { ...chooseIntent('uzun'), intent: null }).frame).toBeNull()
  })
})

describe('adımlar ve aşama durumu', () => {
  it('boş durumda hiçbir aşama bitmemiş; ilk aşama güncel', () => {
    const s = emptyLabState()
    expect(stageStatuses(s).mekanik).toBe('current')
    expect(suggestedStage(s)).toBe('mekanik')
    for (const id of STAGE_IDS) { const st = stepsFor(id, s); expect(st.length).toBeGreaterThanOrEqual(3); expect(st.length).toBeLessThanOrEqual(6); for (const x of st) expect(x.hints).toHaveLength(3) }
  })
  it('mekanik adımları sırayla işaretlenir', () => {
    let a = chooseIntent('freestyle')
    const done = () => stepsFor('mekanik', stateOf(a)).map((x) => x.done)
    expect(done()).toEqual([true, false, false, false])
    for (let i = 0; i < 4; i++) a = must(a, `motor${i}` as SlotId, 'motor')
    expect(done()).toEqual([true, true, false, false])
    expect(stageComplete('mekanik', stateOf(mechanical()))).toBe(true)
  })
  it('elektronik: tüm parçalar + kablolama sonrası tamam; hatalı parça tamamlatmaz', () => {
    const s = stateOf(fullyBuilt())
    expect(stageComplete('elektronik', s)).toBe(true)
    expect(stageStatuses(s).elektronik).toBe('done')
    const bad = swapPart(fullyBuilt(), 'battery', 'bat-4s-1500') // 4S, ESC 3-6S ve motor 4-6S: hatasız; hücre dışı test için 2207+3S yok
    expect(createBuild(bad.chosen).ok).toBe(true)
    const broken = { ...fullyBuilt(), chosen: { ...fullyBuilt().chosen, fc: 'fc-f4-aio-20' } } // 20 mm FC, 30,5 mm ESC
    expect(createBuild(broken.chosen).ok).toBe(false)
    expect(stepsFor('elektronik', stateOf(broken)).find((x) => x.id === 'uyum')!.done).toBe(false)
  })
  it('ayar: güvenli failsafe ve doğru yönler gerekir', () => {
    const s = stateOf(fullyBuilt())
    s.test = { propsOff: false, offEver: true, ran: true, answers: ['ccw', 'ccw', 'cw', 'cw'], failsafe: 'hold' } // sıra M1..M4 değil yuva sırası
    const d = Object.fromEntries(stepsFor('ayar', s).map((x) => [x.id, x.done]))
    expect(d.yon).toBe(false); expect(d.failsafe).toBe(false); expect(d.tak).toBe(true); expect(d.sonuc).toBe(true)
    s.test = { ...s.test, answers: ['ccw', 'cw', 'cw', 'ccw'], failsafe: 'land' }
    expect(stageComplete('ayar', s)).toBe(true)
  })
  it('bloklar/python/uçuş: başarımlar adımı işaretler, ek görev zorunlu değil', () => {
    const s = emptyLabState()
    s.ach = { 'bl-ilk': true, 'bl-kare': true }
    expect(stageComplete('bloklar', s)).toBe(true)
    expect(stageComplete('python', s)).toBe(false)
  })
  it('aşama sırası: ilk bitmemiş "current", sonrası "todo"', () => {
    const s = stateOf(mechanical())
    const st = stageStatuses(s)
    expect(st.mekanik).toBe('done'); expect(st.elektronik).toBe('current'); expect(st.ucus).toBe('todo')
    expect(suggestedStage(s)).toBe('elektronik')
  })
})

describe('kalıcılık ve URL', () => {
  it('kaydet-yükle gidiş dönüş; bozuk kayıt temiz durum verir', () => {
    const m = mem()
    const s = stateOf(fullyBuilt()); s.done.mekanik = true; s.ach['py-hover'] = true
    saveLab(m, s)
    expect(loadLab(m)).toEqual(s)
    m.setItem(LAB_KEY, '{bozuk'); expect(loadLab(m)).toEqual(emptyLabState())
    m.setItem(LAB_KEY, JSON.stringify({ v: 2 })); expect(loadLab(m)).toEqual(emptyLabState())
  })
  it('hatasız yapı uçuş aktarımına da yazılır', () => {
    const m = mem(); saveLab(m, stateOf(fullyBuilt()))
    expect(m.m.get('macx-drone-garaj-build')).toContain('frame-5in-225')
  })
  it('kimlikler katalogdan doğrulanır, ach anahtarları temizlenir', () => {
    const s = sanitize({ v: 1, assembly: { intent: 'freestyle', chosen: { frame: 'x', motor: 'motor-2207-1750' }, motors: [1, 0, 0, 0], props: ['cw', 'zz', null, null] }, ach: { 'ok-1': 1, '../x': 1 }, done: { mekanik: 1, hacker: 1 } })
    expect(s.assembly.chosen.frame).toBeNull(); expect(s.assembly.motors).toEqual([true, false, false, false]); expect(s.assembly.props).toEqual(['cw', null, null, null])
    expect(s.ach).toEqual({ 'ok-1': true }); expect(s.done).toEqual({ mekanik: true })
  })
  it('URL ayrıştırma ve bağlantı', () => {
    expect(parseLabQuery('bloklar', 'kare')).toEqual({ stage: 'bloklar', gorev: 'kare' })
    expect(parseLabQuery('x', '../../a')).toEqual({ stage: null, gorev: null })
    expect(labHref('python', 'hover')).toBe('/muhendislik/drone/lab?asama=python&gorev=hover')
    expect(stageOutcomeIds('ayar')).toEqual(['drone.u07', 'drone.u08'])
    expect(STAGES.mekanik.itemId).toMatch(/^[a-z0-9][a-z0-9._-]{0,79}$/)
  })
})

describe('kendi drone\'u fiziği', () => {
  it('öğrencinin 5" drone\'u ile "ilk kalkış" görevi geçer (köprüye quad parametresi)', () => {
    const b = buildOf(stateOf(fullyBuilt()))
    const quad = buildToQuadParams(b)!
    const t = taskById('hover')!
    const sim = new DroneSim({ maxLevel: t.level, ...t.scenario, quad })
    expect(sim.takeoff(1)).toBe(true); sim.wait(5); sim.land(); sim.finish()
    const e = t.evaluate({ trajectory: sim.trajectory, calls: sim.calls, crashed: sim.crashed })
    expect(e.passed, e.feedback.tr).toBe(true)
  })
  for (const it of INTENTS) {
    it_p(it.id)
  }
})
function it_p(id: IntentId) {
  it(`${id} drone'u hover görevini geçer`, () => {
    const quad = buildToQuadParams(buildOf(stateOf(mechanical(id))))
    expect(quad).not.toBeNull()
    const t = taskById('hover')!
    const sim = new DroneSim({ maxLevel: t.level, ...t.scenario, quad: quad! })
    sim.takeoff(1); sim.wait(5); sim.land(); sim.finish()
    const e = t.evaluate({ trajectory: sim.trajectory, calls: sim.calls, crashed: sim.crashed })
    expect(e.passed, e.feedback.tr).toBe(true)
  })
}
