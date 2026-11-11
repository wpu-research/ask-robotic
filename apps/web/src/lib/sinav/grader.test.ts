import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Db } from '@ask/db'
import { createTestDb } from '@/lib/test-db'
import { createSession, extendAttempt, finalize, getAttempt, setGrader, setSessionStatus, startAttempt } from './service'
import { gradeAttempt } from './grader'
import type { ProjectGrade } from './types'
import { MOCK_PROJECT } from './projects/mock'

const grade = vi.hoisted(() => vi.fn())
vi.mock('./grade', () => ({ gradeProject: grade }))
vi.mock('@/lib/compile/compile', () => ({ compileSketch: vi.fn() }))

let db: Db, id: string
const result: ProjectGrade = { score: 100, compiled: true, goals: [], serialTail: '' }
beforeAll(async () => { db = await createTestDb() }, 60_000)
beforeEach(async () => {
  setGrader(null); grade.mockReset()
  const s = await createSession(db, { title: 'Grader isolation', durationMin: 30 })
  await setSessionStatus(db, s.id, 'open')
  id = (await startAttempt(db, { code: s.code, studentNo: '123', studentName: 'Student' })).attemptId
})

describe('grading and reopening', () => {
  it('does not grade an open attempt', async () => {
    await gradeAttempt(db, id)
    expect(grade).not.toHaveBeenCalled()
  })
  it('writes results for the same submitted attempt', async () => {
    await finalize(db, id)
    grade.mockResolvedValue(result)
    await gradeAttempt(db, id)
    expect((await getAttempt(db, id))!).toMatchObject({ projectScore: 100, gradeStatus: 'done' })
  })
  it('resolves mock01 through the production grading path, never substituting a real project', async () => {
    const s = await createSession(db, { title: 'MOCK', durationMin: 90, config: { projectMode: 'mock' } })
    await setSessionStatus(db, s.id, 'open')
    const joined = await startAttempt(db, { code: s.code, studentNo: 'MOCK-STUDENT', studentName: 'Student' })
    await finalize(db, joined.attemptId)
    grade.mockResolvedValue(result)
    await gradeAttempt(db, joined.attemptId)
    expect(grade).toHaveBeenCalledWith(MOCK_PROJECT, MOCK_PROJECT.starter().circuit, MOCK_PROJECT.starter().code, expect.any(Function))
    expect((await getAttempt(db, joined.attemptId))!).toMatchObject({ projectId: 'mock01', projectScore: 100, gradeStatus: 'done' })
  })
  it('ignores an older queued job that starts after reopening and resubmission', async () => {
    await finalize(db, id)
    const old = (await getAttempt(db, id))!
    await extendAttempt(db, id, 10)
    await finalize(db, id)
    await gradeAttempt(db, id, { deadlineAt: old.deadlineAt, submittedAt: old.submittedAt! })
    expect(grade).not.toHaveBeenCalled()
  })
  it.each([false, true])('does not publish a stale result after reopening (resubmitted=%s)', async (resubmit) => {
    await finalize(db, id)
    let release!: (value: ProjectGrade) => void, started!: () => void
    const pending = new Promise<ProjectGrade>((resolve) => { release = resolve })
    const ready = new Promise<void>((resolve) => { started = resolve })
    grade.mockImplementationOnce(() => { started(); return pending })
    const grading = gradeAttempt(db, id)
    await ready
    await extendAttempt(db, id, 10)
    if (resubmit) await finalize(db, id)
    release(result)
    await grading
    expect((await getAttempt(db, id))!).toMatchObject({ projectScore: null, gradeStatus: 'pending' })
  })
})
