import { describe, expect, it } from 'vitest'
import { PINS } from '@/lib/lab/contract'
import { REFERENCE_WIRES, referenceRoverCircuit, starterRoverCircuit } from './wiring'
import { CABLE_BLACK, CABLE_RED, PLACES, SIGNAL_COLORS, defaultWireColor, nearestPin, partBounds, pinWorld, wirePath, wireStacks } from './wiring3d'

const circuit = starterRoverCircuit()
const all = circuit.parts.flatMap((p) => PINS[p.type].map((pin) => ({ part: p.id, pin })))

describe('3B kablolama yerleşimi', () => {
  it('devredeki her parçanın her pini için konum var', () => {
    expect(Object.keys(PLACES).sort()).toEqual(circuit.parts.map((p) => p.id).sort())
    for (const p of circuit.parts) expect(PLACES[p.id].type).toBe(p.type)
    for (const r of all) expect(pinWorld(r.part, r.pin), `${r.part}.${r.pin}`).not.toBeNull()
    expect(pinWorld('uno', 'D99')).toBeNull(); expect(pinWorld('yok', 'A')).toBeNull()
  })
  it('önerilen kabloların her ucu çözülür', () => {
    for (const w of REFERENCE_WIRES) for (const end of w) {
      const i = end.lastIndexOf('.')
      expect(pinWorld(end.slice(0, i), end.slice(i + 1)), end).not.toBeNull()
    }
  })
  it('pinler birbirinden en az 8 mm ayrık', () => {
    const pts = all.map((r) => pinWorld(r.part, r.pin)!)
    let min = Infinity
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      min = Math.min(min, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1], pts[i][2] - pts[j][2]))
    }
    expect(min).toBeGreaterThanOrEqual(8)
  })
  it('parça kutuları çakışmaz ve pinler kendi kutusunun içinde kalır', () => {
    const ids = Object.keys(PLACES)
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = partBounds(ids[i])!, b = partBounds(ids[j])!
      expect(a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3], `${ids[i]} / ${ids[j]}`).toBe(false)
    }
    for (const r of all) {
      const [x, , z] = pinWorld(r.part, r.pin)!, [x0, x1, z0, z1] = partBounds(r.part)!
      expect(x >= x0 && x <= x1 && z >= z0 && z <= z1, `${r.part}.${r.pin}`).toBe(true)
    }
  })
})

describe('kablo yolu, en yakın pin, renk', () => {
  it('yol pinden pine gider, yukarı kavislenir; aynı pindeki kablolar ayrışır', () => {
    const a = pinWorld('uno', '5V')!, b = pinWorld('surucu', '5V')!
    const p = wirePath(a, b)
    expect(p[0]).toEqual(a); expect(p.at(-1)).toEqual(b)
    expect(p[2][1]).toBeGreaterThan(Math.max(a[1], b[1]) + 20)
    const q = wirePath(a, b, 1, 0)
    expect(q[0]).toEqual(a); expect(q[1]).not.toEqual(p[1])
    const stacks = wireStacks(referenceRoverCircuit().wires)
    expect(stacks[0]).toEqual([0, 0]); expect(stacks.some(([x, y]) => x > 0 || y > 0)).toBe(true)
  })
  it('nearestPin eşik içindeki en yakını seçer, dışında null', () => {
    const pts = [{ ref: { part: 'uno', pin: 'D5' }, x: 10, y: 10 }, { ref: { part: 'uno', pin: 'D6' }, x: 30, y: 10 }]
    expect(nearestPin(pts, 24, 12)?.pin).toBe('D6')
    expect(nearestPin(pts, 200, 200)).toBeNull()
    expect(nearestPin([], 0, 0)).toBeNull()
  })
  it('besleme kırmızı, GND siyah, sinyaller sırayla', () => {
    const color = (a: string, pa: string, b: string, pb: string) => defaultWireColor(circuit, { part: a, pin: pa }, { part: b, pin: pb })
    expect(color('pil', '+', 'surucu', '12V')).toBe(CABLE_RED)
    expect(color('imu', 'VCC', 'uno', '5V')).toBe(CABLE_RED)
    expect(color('pil', '-', 'surucu', 'GND')).toBe(CABLE_BLACK)
    expect(color('tampon', 'B', 'uno', 'GND3')).toBe(CABLE_BLACK)
    expect(color('buzzer', '+', 'uno', 'D10')).toBe(SIGNAL_COLORS[0])
  })
})
