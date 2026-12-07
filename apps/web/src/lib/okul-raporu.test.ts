import { describe, expect, it } from 'vitest'
import type { ProgressMatrix } from './class-insights'
import type { OutcomeColumn, OutcomeHeatmap } from './outcome-insights'
import { buildClassReport } from './okul-raporu'

const now = new Date('2026-12-08T10:00:00Z')
const student = (id: string, name: string) => ({ id, name, username: null, loginMode: 'card' }) as unknown as ProgressMatrix['students'][number]
const asg = (id: string, label: string) => ({ id, label, dueAt: null, createdAt: now, target: 'lesson', targetId: 1, lessonIds: [1] }) as unknown as ProgressMatrix['assignments'][number]
const col = (id: string, course: string, m: number, d: number, s: number, meanAvg: number): OutcomeColumn => ({ id, title: id, course, students: m + d + s, mastered: m, developing: d, starting: s, meanAvg })

const matrix: ProgressMatrix = {
  students: [student('a', 'Ayşe'), student('b', 'Can')],
  assignments: [asg('x', 'Ödev 1'), asg('y', 'Ödev 2')],
  cells: { a: { x: { done: 2, total: 2 }, y: { done: 1, total: 2 } }, b: { x: { done: 2, total: 2 }, y: { done: 2, total: 2 } } },
  lastActivity: { a: new Date('2026-12-07T10:00:00Z'), b: new Date('2026-11-01T10:00:00Z') },
  units: {},
}
const heat: OutcomeHeatmap = {
  columns: [col('drone.u01', 'drone', 2, 0, 0, 0.9), col('drone.u02', 'drone', 0, 1, 1, 0.4), col('ml.u01', 'ml', 1, 1, 0, 0.6)],
  byUser: {},
}

describe('sınıf raporu', () => {
  const r = buildClassReport({ className: '9-A', matrix, heat, now })
  it('ödev tamamlama: yalnız tam biten hücre sayılır', () => {
    expect(r.assignments.map((a) => [a.completed, a.pct])).toEqual([[2, 100], [1, 50]])
    expect(r.completionPct).toBe(75)
    expect(r.students.map((s) => [s.name, s.completed, s.pct])).toEqual([['Ayşe', 1, 50], ['Can', 2, 100]])
  })
  it('son 7 günde etkin öğrenci', () => expect(r.activeLast7Days).toBe(1))
  it('kazanım özeti: toplam, ders kırılımı, zayıf/güçlü', () => {
    expect(r.outcomes).toMatchObject({ tracked: 3, mastered: 3, developing: 2, starting: 1, masteredPct: 50 })
    expect(r.outcomes.byCourse).toEqual([
      { course: 'drone', outcomes: 2, mastered: 2, developing: 1, starting: 1, masteredPct: 50 },
      { course: 'ml', outcomes: 1, mastered: 1, developing: 1, starting: 0, masteredPct: 50 },
    ])
    expect(r.outcomes.weakest[0].id).toBe('drone.u02')
  })
  it('boş sınıf ve ödevsiz sınıf bölme hatası vermez', () => {
    const e = buildClassReport({ className: 'Boş', matrix: { ...matrix, students: [], assignments: [], cells: {}, lastActivity: {} }, heat: { columns: [], byUser: {} }, now })
    expect(e.completionPct).toBe(0)
    expect(e.outcomes.masteredPct).toBe(0)
  })
})
