import { describe, expect, it } from 'vitest'
import { wiringFor } from './wiring'

const FIVE = { frame: 'frame-5in-225', motor: 'motor-2207-1750', esc: 'esc-45a-305', prop: 'prop-5143', battery: 'bat-6s-1300', fc: 'fc-f7-305', rx: 'rx-elrs-24', vtx: 'vtx-analog-800' }

describe('wiringFor', () => {
  it('boş seçimde kablo yok, düğümler eksik', () => {
    const w = wiringFor({})
    expect(w.wires).toHaveLength(0)
    expect(w.nodes.every((n) => !n.present)).toBe(true)
  })
  it('tam 5" yapı: güç, 4 faz, sinyal, UART sırası', () => {
    const w = wiringFor(FIVE)
    expect(w.maxV).toBe(25.2)
    expect(w.wires.filter((x) => x.kind === 'phase')).toHaveLength(4)
    expect(w.wires.find((x) => x.to === 'rx')?.uart).toBe(1)
    expect(w.wires.find((x) => x.to === 'vtx')?.uart).toBe(2)
    expect(w.wires.some((x) => x.error)).toBe(false)
  })
  it('UART yetmezse fazlası hata', () => {
    const w = wiringFor({ ...FIVE, fc: 'fc-f4-aio-20', esc: 'esc-35a-20', vtx: 'vtx-dji-o3' })
    expect(w.uartsUsed).toBe(3)
    expect(w.wires.filter((x) => x.error)).toHaveLength(1)
  })
  it('analog AIO VTX UART almaz', () => {
    const w = wiringFor({ ...FIVE, vtx: 'vtx-analog-aio' })
    const v = w.wires.find((x) => x.to === 'vtx')
    expect(v?.kind).toBe('power'); expect(v?.uart).toBeUndefined()
  })
})
