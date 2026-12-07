import { describe, expect, it } from 'vitest'
import { FIELD, errorLineOf, advancePlayback, angleDiff, chaseOffset, easeInOut, isTypingTarget, sampleTrace, sceneModeOf, togglePlayback, traceEnd } from './flight'
import { STAGE_IDS, WORKSHOP_STAGES } from './stages'

const tr = [0, 1, 2, 4].map((t) => ({ t }))

describe('sahne kipi', () => {
  it('aşama 1-3 atölye, 4-5 iz oynatma, 6 serbest uçuş', () => {
    expect(STAGE_IDS.map(sceneModeOf)).toEqual(['workshop', 'workshop', 'workshop', 'trace', 'trace', 'fly'])
    for (const s of WORKSHOP_STAGES) expect(sceneModeOf(s)).toBe('workshop')
  })
  it('pist masanın dışında (örtüşmez)', () => { expect(FIELD.x - FIELD.padSize).toBeGreaterThan(1.2); expect(Math.abs(FIELD.z) - FIELD.padSize).toBeGreaterThan(0.65) })
})

describe('iz örnekleme', () => {
  it('komşu örnek ve oran', () => {
    expect(sampleTrace(tr, 0.5)).toMatchObject({ i: 0, k: 0.5 })
    expect(sampleTrace(tr, 3)).toMatchObject({ i: 2, k: 0.5 })
    expect(sampleTrace(tr, 99)).toMatchObject({ i: 3, k: 0 })
    expect(sampleTrace([], 1)).toBeNull()
    expect(traceEnd(tr)).toBe(4)
    expect(traceEnd([])).toBe(0)
  })
})

describe('oynatma saati', () => {
  const p = { time: 0, end: 4, playing: true, speed: 2 }
  it('hızla ilerler, sonda durur', () => {
    expect(advancePlayback(p, 0.5).time).toBeCloseTo(1)
    const e = advancePlayback({ ...p, time: 3.5 }, 1)
    expect(e).toMatchObject({ time: 4, playing: false })
  })
  it('duruyorsa ve iz boşsa değişmez', () => {
    expect(advancePlayback({ ...p, playing: false }, 1).time).toBe(0)
    expect(advancePlayback({ ...p, end: 0 }, 1).time).toBe(0)
  })
  it('oynat düğmesi: sondaysa baştan, oynuyorsa duraklat', () => {
    expect(togglePlayback({ ...p, time: 4, playing: false })).toMatchObject({ time: 0, playing: true })
    expect(togglePlayback(p).playing).toBe(false)
    expect(togglePlayback({ ...p, end: 0, playing: false }).playing).toBe(false)
  })
})

describe('kamera yardımcıları', () => {
  it('takip kamerası burnun arkasında', () => {
    const [x, y, z] = chaseOffset(0, 2, 1) // kuzeye bakıyor → kamera güneyde (+z)
    expect(x).toBeCloseTo(0); expect(y).toBe(1); expect(z).toBeCloseTo(2)
    const [x2, , z2] = chaseOffset(Math.PI / 2, 2, 1) // doğuya bakıyor → kamera batıda (−x)
    expect(x2).toBeCloseTo(-2); expect(z2).toBeCloseTo(0)
  })
  it('yumuşatma ve açı farkı', () => {
    expect(easeInOut(0)).toBe(0); expect(easeInOut(1)).toBe(1); expect(easeInOut(0.5)).toBeCloseTo(0.5); expect(easeInOut(2)).toBe(1)
    expect(angleDiff(0.1, Math.PI * 2 - 0.1)).toBeCloseTo(0.2)
  })
  it('yazı alanı uçuş tuşlarını yutmaz', () => {
    expect(isTypingTarget({ tagName: 'textarea' })).toBe(true)
    expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true)
    expect(isTypingTarget({ tagName: 'CANVAS' })).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
})

describe('hata satırı', () => {
  it('Python iletisinden satır numarası', () => {
    expect(errorLineOf('File "<exec>", line 7, in <module>\nNameError')).toBe(7)
    expect(errorLineOf('Satır 3: takeof yok')).toBe(3)
    expect(errorLineOf('zaman aşımı')).toBeNull()
    expect(errorLineOf(null)).toBeNull()
  })
})
