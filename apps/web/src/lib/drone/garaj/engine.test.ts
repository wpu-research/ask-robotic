import { describe, expect, it } from 'vitest'
import { CATALOG, PART_CATEGORIES } from './catalog'
import { buildToQuadParams, checkCompatibility, computeMetrics, createBuild, type Selection } from './engine'

const GOOD: Selection = { frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143', battery: 'bat-6s-1300', fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800' }
const rules = (s: Selection) => checkCompatibility(s).filter((i) => i.severity === 'error').map((i) => i.rule)

describe('katalog', () => {
  it('her kategoride 3-5 seçenek, kimlikler benzersiz', () => {
    const ids = new Set<string>()
    for (const c of PART_CATEGORIES) {
      expect(CATALOG[c].length).toBeGreaterThanOrEqual(3)
      expect(CATALOG[c].length).toBeLessThanOrEqual(5)
      for (const p of CATALOG[c]) { expect(ids.has(p.id)).toBe(false); ids.add(p.id) }
    }
  })
})

describe('uyumluluk', () => {
  it('iyi 5" 6S yapı hatasız', () => {
    expect(rules(GOOD)).toEqual([])
    expect(createBuild(GOOD).ok).toBe(true)
  })
  it('stack deliği uyumsuzluğu', () => {
    expect(rules({ ...GOOD, frame: 'frame-5in-210' })).toEqual(expect.arrayContaining(['stack-fc', 'stack-esc']))
    expect(rules({ ...GOOD, fc: 'fc-f7-20' })).toContain('stack-mismatch')
  })
  it('pervane çerçeveye sığmalı', () => {
    expect(rules({ ...GOOD, prop: 'prop-7040' })).toContain('prop-fit')
  })
  it('hücre sayısı ESC ve motora uymalı', () => {
    const s = { ...GOOD, battery: 'bat-4s-650', esc: 'esc-12a-20', fc: 'fc-f7-20', frame: 'frame-5in-225' }
    expect(rules({ ...s, battery: 'bat-6s-1300' })).toContain('cells-esc')
    expect(rules({ ...GOOD, motor: 'motor-2306-2450' })).toContain('cells-motor')
  })
  it('motor tepe akımı ESC sınırını aşmamalı', () => {
    expect(rules({ ...GOOD, esc: 'esc-30a-305-4s', battery: 'bat-4s-1500', motor: 'motor-2306-2450' })).toContain('esc-current')
    const w = checkCompatibility({ ...GOOD, esc: 'esc-45a-305', motor: 'motor-2207-1750', battery: 'bat-6s-1300' })
    expect(w.find((i) => i.rule === 'esc-current')).toBeUndefined()
  })
  it('batarya akım sınırı', () => {
    expect(rules({ ...GOOD, battery: 'bat-4s-650', motor: 'motor-2306-2450' })).toContain('battery-current')
  })
  it('UART yetmezse hata', () => {
    expect(rules({ ...GOOD, frame: 'frame-5in-210', fc: 'fc-f4-aio-20', esc: 'esc-35a-20', battery: 'bat-4s-1500', motor: 'motor-2207-1750' })).toContain('uart')
    expect(rules({ ...GOOD, fc: 'fc-f4-aio-20', frame: 'frame-5in-210', esc: 'esc-12a-20', motor: 'motor-1404-3850', prop: 'prop-3030', battery: 'bat-4s-650', vtx: 'vtx-analog-aio' })).not.toContain('uart')
  })
  it('mesajlar Türkçe ve boş değil', () => {
    for (const i of checkCompatibility({ ...GOOD, prop: 'prop-7040', fc: 'fc-f7-20' })) { expect(i.tr.length).toBeGreaterThan(10); expect(i.en.length).toBeGreaterThan(10) }
  })
  it('eksik parça bilgi verir, metrik yok', () => {
    const b = createBuild({ frame: 'frame-5in-225' })
    expect(b.complete).toBe(false); expect(b.ok).toBe(false); expect(b.metrics).toBeNull()
    expect(b.issues[0].rule).toBe('missing')
  })
})

describe('hesaplar', () => {
  const m = computeMetrics(GOOD)!
  it('AUW parça toplamı, TWR = 4·itki·0,85/AUW', () => {
    const sum = Object.values(m.massG).reduce((a, b) => a + b, 0)
    expect(m.auwG).toBeCloseTo(sum, 6)
    expect(m.thrustG).toBeCloseTo(1850 * 0.85, 6)
    expect(m.twr).toBeCloseTo(4 * 1850 * 0.85 / m.auwG, 6)
    expect(m.twr).toBeGreaterThan(8)
  })
  it('hover gazı ve uçuş süresi makul', () => {
    expect(m.hoverThrottle).toBeGreaterThan(0.1); expect(m.hoverThrottle).toBeLessThan(0.5)
    expect(m.flightMin).toBeGreaterThan(3); expect(m.flightMin).toBeLessThan(25)
  })
  it('büyük batarya uçuş süresini uzatır', () => {
    const big = computeMetrics({ ...GOOD, battery: 'bat-6s-2200' })!
    expect(big.flightMin).toBeGreaterThan(m.flightMin)
    expect(big.auwG).toBeGreaterThan(m.auwG)
  })
  it('ağır X500 düşük TWR uyarısı verir', () => {
    const b = createBuild({ frame: 'frame-x500', motor: 'motor-2216-920', esc: 'esc-30a-305-4s', prop: 'prop-1045', battery: 'bat-4s-5000', fc: 'fc-h7-305', rx: 'rx-elrs-900', vtx: 'vtx-dji-o3' })
    expect(b.ok).toBe(true)
    expect(b.metrics!.twr).toBeGreaterThan(1.5); expect(b.metrics!.twr).toBeLessThan(4)
    expect(b.issues.some((i) => i.rule === 'twr' && i.severity === 'warning')).toBe(true)
  })
})

describe('DroneBuild → QuadParams', () => {
  it('JSON dönüşümü sağlam, QuadParams değerleri tutarlı', () => {
    const b = createBuild(GOOD, 'Test')
    const re = JSON.parse(JSON.stringify(b))
    const q = buildToQuadParams(re)!
    expect(q.massKg).toBeCloseTo(b.metrics!.auwG / 1000, 9)
    expect(q.armM).toBeCloseTo(0.1125, 6)
    expect(q.maxThrustN * 4 / (q.massKg * 9.81)).toBeCloseTo(b.metrics!.twr, 6)
    expect(q.inertia.every((x) => x > 0)).toBe(true)
    expect(q.inertia[2]).toBeGreaterThan(q.inertia[0])
  })
  it('eksik yapı için null', () => {
    expect(buildToQuadParams(createBuild({ frame: 'frame-5in-225' }))).toBeNull()
  })
})
