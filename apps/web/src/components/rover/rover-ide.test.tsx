import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { WiringResult } from '@/lib/rover/contract'
import { roverMission } from '@/lib/rover/missions'
import { analyzeRoverWiring, referenceRoverCircuit } from '@/lib/rover/wiring'
import { RoverIde } from './rover-ide'

const html = (el: React.ReactElement) => renderToString(el).replaceAll('&quot;', '"').replaceAll('<!-- -->', '')
const w = analyzeRoverWiring(referenceRoverCircuit()) as WiringResult
const m = roverMission({ kind: 'cizgi', seed: 12345, level: 'orta' })
const base = { en: false, mission: m, wiring: w, pins: w.pins, results: [], onSketch: () => {}, onResult: () => {} }

describe('RoverIde', () => {
  const h = html(<RoverIde {...base} sketch={null} locked={false} />)
  it('Arduino IDE: rover.ino sekmesi, iskelet kod, görev hedefleri ve resmi deneme düğmesi', () => {
    expect(h).toContain('rover.ino'); expect(h).toContain('data-testid="lab-code"')
    for (const g of m.goals) expect(h).toContain(`data-goal="${g.id}"`)
    expect(h).toContain('data-testid="arena-official"'); expect(h).toContain('Resmi deneme')
    expect(h).toContain('data-testid="rover-ino-download"'); expect(h).toContain('data-testid="rover-ino-reset"')
    expect(h).toContain('Henüz resmi deneme yok.')
  })
  it('blok editörü ve alıştırma sekmeleri yoktur', () => {
    expect(h).not.toContain('rover-pick-task'); expect(h).not.toContain('Alıştırma')
  })
  it('kilitliyken (teslim edilmiş / öğretmen) resmi deneme ve sıfırlama yoktur; geçmiş görünür', () => {
    const k = html(<RoverIde {...base} sketch={'void setup() {}\nvoid loop() {}\n'} locked results={[{ missionId: m.id, done: 2, total: 3, timeMs: 41200, collisions: 1, at: '2026-12-24T10:00:00.000Z' }]} />)
    expect(k).not.toContain('arena-official'); expect(k).not.toContain('rover-ino-reset')
    expect(k).toContain('2/3'); expect(k).toContain('41.2 s')
  })
})
