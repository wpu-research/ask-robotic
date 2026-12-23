import { describe, expect, it } from 'vitest'
import { evaluateMission } from '../mikro/robot-missions'
import { roverMission } from './missions'
import { TASK_KINDS, type TaskLevel } from './task'

const N = Number(process.env.ROVER_SEEDS ?? 12)

describe('rover görevleri: hazır çözüm her tohumda hedefe ulaşır', () => {
  for (const kind of TASK_KINDS) for (const level of ['orta', 'lise'] as TaskLevel[]) {
    it(`${kind} / ${level}`, () => {
      const fails: string[] = []
      for (let seed = 1; seed <= N; seed++) {
        const m = roverMission({ kind, seed: seed * 7919, level })
        const r = evaluateMission(m, m.solution())
        if (!r.done) fails.push(`${seed * 7919}: ${r.error ?? r.status.filter((s) => !s.done).map((s) => s.id).join(',')}`)
      }
      expect(fails).toEqual([])
    }, 600_000)
  }
  it('aynı tohum aynı sahne, farklı tohum farklı sahne', () => {
    const a = roverMission({ kind: 'labirent', seed: 5, level: 'orta' }).scene()
    const b = roverMission({ kind: 'labirent', seed: 5, level: 'orta' }).scene()
    const c = roverMission({ kind: 'labirent', seed: 6, level: 'orta' }).scene()
    expect(a.walls).toEqual(b.walls)
    expect(a.walls).not.toEqual(c.walls)
  })
})
