import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createTestDb } from '@/lib/test-db'
import { eq, examAttempts, examSessions, type Db } from '@ask/db'
import { EXAM_PROJECTS } from './projects'
import { MOCK_PROJECT } from './projects/mock'
import { DEFINITION_BANK, MCQ_BANK } from './questions'
import {
  attemptByToken, createSession, ExamError, extendAttempt, finalize, getAttempt, gradingIdle, listAttempts, saveAttempt,
  setGrader, setSessionStatus, startAttempt, studentView, submitAttempt, allowRelogin, totalScore, attemptStatus, LIMITS, enqueuePending,
  DEFAULT_CONFIG, getSession, listSessions, type ExamConfig,
} from './service'

let db: Db
const FULL = { mcqCount: 10, mcqPoints: 3, definitionPoints: 10, projectPoints: 60 }
const testGrader = async (d: Db, id: string) => {
  await d.update(examAttempts).set({ projectScore: 50, gradeStatus: 'done' }).where(eq(examAttempts.id, id))
}
beforeAll(async () => {
  db = await createTestDb()
  // Testte gerçek derleyici yok: proje puanı sabit 50
  setGrader(testGrader)
}, 60_000)
afterEach(async () => { await gradingIdle(); setGrader(testGrader); vi.restoreAllMocks() })

const open = async () => {
  const s = await createSession(db, { title: 'Test', durationMin: 60, config: FULL })
  await setSessionStatus(db, s.id, 'open')
  return s
}
const fresh = async () => {
  const s = await open()
  const r = await startAttempt(db, { code: s.code, studentNo: 'fresh', studentName: 'Student' })
  return (await getAttempt(db, r.attemptId))!
}
const deadline = async (id: string, time: number) => {
  await db.update(examAttempts).set({ deadlineAt: new Date(time) }).where(eq(examAttempts.id, id))
  return (await getAttempt(db, id))!
}

describe.skipIf(EXAM_PROJECTS.length === 0)('sınav servisi', () => {
  it('taslak sınava girilemez, kod büyük/küçük harf duyarsız', async () => {
    const s = await createSession(db, { title: 'Draft', durationMin: 30 })
    await expect(startAttempt(db, { code: s.code, studentNo: '1', studentName: 'Ali' })).rejects.toThrow(ExamError)
    await setSessionStatus(db, s.id, 'open')
    const r = await startAttempt(db, { code: s.code.toLowerCase(), studentNo: '1001', studentName: 'Ali Veli' })
    expect(r.token.length).toBeGreaterThan(20)
  })

  it('projeler dengeli dağılır, sorular benzersiz, görünümde doğru cevap yok', async () => {
    const s = await open()
    const n = EXAM_PROJECTS.length * 2
    for (let i = 0; i < n; i++) await startAttempt(db, { code: s.code, studentNo: `S${i}`, studentName: `Student ${i}` })
    const rows = await listAttempts(db, s.id)
    const counts = new Map<string, number>()
    for (const r of rows) counts.set(r.projectId, (counts.get(r.projectId) ?? 0) + 1)
    expect([...counts.keys()].sort()).toEqual(EXAM_PROJECTS.map((p) => p.id).sort())
    expect(counts.has(MOCK_PROJECT.id)).toBe(false)
    expect([...counts.values()].every((c) => c === 2)).toBe(true)
    const a = rows[0]
    expect(new Set(a.mcq.map((m) => m.id)).size).toBe(10)
    const view = studentView(a, s)
    expect(JSON.stringify(view)).not.toMatch(/"answer"|"why"|"rubric"/)
    expect(view.mcq[0].options).toHaveLength(4)
    const def = DEFINITION_BANK.find((d) => d.id === a.definitionId)!
    expect(view.definition).toEqual({ id: def.id, term: def.term, prompt: def.prompt, points: FULL.definitionPoints })
  })

  it('başka cihazdan giriş engellenir, öğretmen izin verince devralınır', async () => {
    const s = await open()
    const first = await startAttempt(db, { code: s.code, studentNo: '777', studentName: 'Ayşe' })
    const again = await startAttempt(db, { code: s.code, studentNo: '777', studentName: 'Ayşe' }, first.token)
    expect(again.attemptId).toBe(first.attemptId)
    await expect(startAttempt(db, { code: s.code, studentNo: '777', studentName: 'Ayşe' })).rejects.toThrow(/another device/)
    await allowRelogin(db, first.attemptId)
    const taken = await startAttempt(db, { code: s.code, studentNo: '777', studentName: 'Ayşe' })
    expect(taken.attemptId).toBe(first.attemptId)
    expect(await attemptByToken(db, first.token)).toBeNull()
  })

  it('kaydet + teslim: çoktan seçmeli puanı, proje kuyruğu, toplam', async () => {
    const s = await open()
    const r = await startAttempt(db, { code: s.code, studentNo: '42', studentName: 'Zeynep' })
    let a = (await attemptByToken(db, r.token))!
    const right = Object.fromEntries(a.mcq.slice(0, 4).map((m) => [m.id, MCQ_BANK.find((q) => q.id === m.id)!.answer]))
    await saveAttempt(db, a, { mcq: { ...right, bogus: 1 }, definition: 'An interrupt is…', code: 'void setup(){}\nvoid loop(){}', blur: 2 })
    a = (await getAttempt(db, a.id))!
    expect(a.answers.mcq).toEqual(right)
    expect(a.flags.blur).toBe(2)
    await expect(saveAttempt(db, a, { circuit: { parts: 'x' } })).rejects.toThrow(/Invalid circuit/)
    await submitAttempt(db, a, {}, 'manual')
    await gradingIdle()
    a = (await getAttempt(db, a.id))!
    expect(a.submittedAt).not.toBeNull()
    expect(a.mcqScore).toBe(12)
    expect(a.projectScore).toBe(50)
    expect(totalScore(a, s.config)).toEqual({ project: 30, total: 42, max: 100 })
    await expect(saveAttempt(db, a, { definition: 'late' })).rejects.toThrow(/Already submitted/)
  })

  it('süre dolduktan sonra kayıt teslime döner; süre uzatma teslimi geri alır', async () => {
    const s = await open()
    const r = await startAttempt(db, { code: s.code, studentNo: '9', studentName: 'Can' })
    const { examAttempts, eq } = await import('@ask/db')
    await db.update(examAttempts).set({ deadlineAt: new Date(Date.now() - 10 * 60_000) }).where(eq(examAttempts.id, r.attemptId))
    const a = (await getAttempt(db, r.attemptId))!
    await expect(saveAttempt(db, a, { definition: 'x' })).rejects.toThrow(/Time is up/)
    expect((await getAttempt(db, r.attemptId))!.submittedAt).not.toBeNull()
    await extendAttempt(db, r.attemptId, 10)
    const b = (await getAttempt(db, r.attemptId))!
    expect(b.submittedAt).toBeNull()
    expect(b.deadlineAt.getTime()).toBeGreaterThan(Date.now())
  })

  it('varsayılan sınav yalnız projedir', async () => {
    const s = await createSession(db, { title: 'Only project', durationMin: 60 })
    await setSessionStatus(db, s.id, 'open')
    const r = await startAttempt(db, { code: s.code, studentNo: 'P1', studentName: 'Proje Ogr' })
    const a = (await getAttempt(db, r.attemptId))!
    expect(a.mcq).toEqual([])
    expect(studentView(a, s).session.config.projectPoints).toBe(100)
    expect(s.config).toEqual(DEFAULT_CONFIG)
    expect(s.config).not.toHaveProperty('projectMode')
    const def = DEFINITION_BANK.find((d) => d.id === a.definitionId)!
    expect(studentView(a, s).definition).toEqual({ id: def.id, term: def.term, prompt: def.prompt, points: 0 })
  })

  it('sınavı kapatmak açık girişleri teslim eder', async () => {
    const s = await open()
    await startAttempt(db, { code: s.code, studentNo: 'A', studentName: 'Ece Y' })
    await setSessionStatus(db, s.id, 'closed')
    const rows = await listAttempts(db, s.id)
    expect(rows.every((x) => x.submittedAt)).toBe(true)
    await expect(startAttempt(db, { code: s.code, studentNo: 'B', studentName: 'Late K' })).rejects.toThrow(/closed/)
    await finalize(db, rows[0].id) // ikinci kez: etkisiz
  })

  it('compact status exposes only timing and submission state', async () => {
    const a = await fresh()
    const s = (await getSession(db, a.sessionId))!
    expect(Object.keys(attemptStatus(a, s)).sort()).toEqual(['attemptId', 'deadlineAt', 'reopenVersion', 'serverNow', 'submitted', 'submittedAt', 'untimed', 'writeVersion'])
    expect(attemptStatus(a, s).untimed).toBe(false)
    expect(Date.parse(attemptStatus(a, s).serverNow)).toBeLessThanOrEqual(Date.now())
  })

  it('preserves a monotonic reopening marker across saves without changing active-extension semantics', async () => {
    const a = await fresh()
    const s = (await getSession(db, a.sessionId))!
    expect(attemptStatus(a, s).reopenVersion).toBe(0)
    await extendAttempt(db, a.id, 1)
    expect(attemptStatus((await getAttempt(db, a.id))!, s).reopenVersion).toBe(0)
    await finalize(db, a.id)
    await extendAttempt(db, a.id, 1)
    const reopened = (await getAttempt(db, a.id))!
    expect(attemptStatus(reopened, s).reopenVersion).toBe(1)
    await saveAttempt(db, reopened, { code: 'reopened work', blur: 2, pastes: 1 })
    const saved = (await getAttempt(db, a.id))!
    expect(saved.flags).toEqual({ blur: 2, pastes: 1, reopenVersion: 1, writeVersion: 1 })
    await finalize(db, a.id)
    await extendAttempt(db, a.id, 1)
    expect(attemptStatus((await getAttempt(db, a.id))!, s).reopenVersion).toBe(2)
  })

  it('automatic submission never authorizes from the browser/snapshot deadline', async () => {
    const a = await fresh()
    const result = await submitAttempt(db, { ...a, deadlineAt: new Date(0) }, { expectedDeadlineAt: a.deadlineAt.toISOString(), code: 'discard' }, 'automatic')
    expect(result).toMatchObject({ saved: false, transitioned: false, status: { submitted: false } })
    expect((await getAttempt(db, a.id))!.code).toBe(a.code)
  })

  it('extension invalidates stale automatic AND manual submission input', async () => {
    const a = await deadline((await fresh()).id, Date.now() - 1000)
    await extendAttempt(db, a.id, 10)
    for (const mode of ['automatic', 'manual'] as const) {
      const result = await submitAttempt(db, a, { code: 'stale', expectedDeadlineAt: a.deadlineAt.toISOString() }, mode)
      expect(result.transitioned).toBe(false)
      expect(result.status.submitted).toBe(false)
      expect(result.status.deadlineAt).not.toBe(a.deadlineAt.toISOString())
    }
    expect((await getAttempt(db, a.id))!.code).toBe(a.code)
  })

  it('does not finalize or overwrite work from a stale save after extension/reopening', async () => {
    const a = await deadline((await fresh()).id, Date.now() - 120_000)
    await finalize(db, a.id)
    await extendAttempt(db, a.id, 10)
    const result = await saveAttempt(db, a, { code: 'stale work', definition: 'stale answer' })
    expect(result).toMatchObject({ saved: false, status: { submitted: false } })
    const current = (await getAttempt(db, a.id))!
    expect(current.code).toBe(a.code)
    const saved = await saveAttempt(db, current, { code: 'new work' })
    expect(saved.saved).toBe(true)
    expect((await getAttempt(db, a.id))!.code).toBe('new work')
  })

  it('merges partial answers/flags using the locked row, not stale authentication snapshots', async () => {
    const a = await fresh()
    await saveAttempt(db, a, { mcq: { [a.mcq[0].id]: 1 }, blur: 2 })
    await saveAttempt(db, a, { mcq: { [a.mcq[1].id]: 2 }, pastes: 3 })
    const current = (await getAttempt(db, a.id))!
    expect(current.answers.mcq).toEqual({ [a.mcq[0].id]: 1, [a.mcq[1].id]: 2 })
    expect(current.flags).toEqual({ blur: 2, pastes: 3, writeVersion: 2 })
  })

  it('manual submission saves current work before the deadline; duplicate submissions grade once after commit', async () => {
    const a = await fresh()
    const grade = vi.fn(async (d: Db, id: string) => {
      expect(d).toBe(db) // Never a transaction handle.
      expect((await getAttempt(d, id))!.submittedAt).not.toBeNull()
    })
    setGrader(grade)
    const results = await Promise.all(Array.from({ length: 3 }, () => submitAttempt(db, a, { code: 'latest', definition: 'final' }, 'manual')))
    await gradingIdle()
    expect(results.filter((r) => r.transitioned)).toHaveLength(1)
    expect(grade).toHaveBeenCalledTimes(1)
    expect((await getAttempt(db, a.id))!).toMatchObject({ code: 'latest', answers: { definition: 'final' } })
  })

  it('a delayed timed-out save cannot overwrite a newer acknowledged retry', async () => {
    const a = await fresh()
    let release!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    const transaction = db.transaction.bind(db)
    vi.spyOn(db, 'transaction').mockImplementationOnce(async (fn) => { await gate; return transaction(fn) })
    const oldRequest = saveAttempt(db, a, { code: 'OLD', blur: 1, expectedWriteVersion: 0 })
    try {
      const newer = await saveAttempt(db, a, { code: 'NEW', blur: 1, expectedWriteVersion: 0 })
      expect(newer.saved).toBe(true)
      expect(newer.status.writeVersion).toBe(1)
    } finally { release() }
    const oldResult = await oldRequest
    expect(oldResult.saved).toBe(false)
    const current = (await getAttempt(db, a.id))!
    expect(current.code).toBe('NEW')
    expect(current.flags.blur).toBe(1)
    expect((await saveAttempt(db, current, { code: 'LATEST', expectedWriteVersion: 1 })).saved).toBe(true)
  })

  it('ignores deleted attempts during finalization instead of interrupting close-all', async () => {
    const a = await fresh()
    await db.delete(examAttempts).where(eq(examAttempts.id, a.id))
    await expect(finalize(db, a.id)).resolves.toBeUndefined()
    await expect(setSessionStatus(db, a.sessionId, 'closed')).resolves.toBeUndefined()
  })

  it('serializes simultaneous extension and automatic submission; the extended attempt stays open', async () => {
    const a = await deadline((await fresh()).id, Date.now() - 1000)
    const grade = vi.fn(async () => {})
    setGrader(grade)
    await Promise.all([extendAttempt(db, a.id, 10), submitAttempt(db, a, { code: 'stale' }, 'automatic')])
    await gradingIdle()
    expect((await getAttempt(db, a.id))!.submittedAt).toBeNull()
    expect((await getAttempt(db, a.id))!.code).toBe(a.code)
    expect(grade).not.toHaveBeenCalled()
  })

  it('allows latest automatic submission work through the exact 90 second grace boundary, not beyond it', async () => {
    const now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now)
    const a = await deadline((await fresh()).id, now - LIMITS.graceMs)
    expect((await submitAttempt(db, a, { code: 'grace work' }, 'automatic')).saved).toBe(true)
    expect((await getAttempt(db, a.id))!.code).toBe('grace work')
    clock.mockReturnValue(now + 1)
    const b = await deadline((await fresh()).id, now - LIMITS.graceMs)
    const result = await submitAttempt(db, b, { code: 'too late' }, 'automatic')
    expect(result).toMatchObject({ saved: false, transitioned: true, status: { submitted: true } })
    expect((await getAttempt(db, b.id))!.code).toBe(b.code)
  })

  it('rolls back an invalid save+submission without enqueuing grading', async () => {
    const a = await fresh()
    const grade = vi.fn(async () => {})
    setGrader(grade)
    await expect(submitAttempt(db, a, { code: 'changed', circuit: {} }, 'manual')).rejects.toThrow(/Invalid circuit/)
    await gradingIdle()
    expect(grade).not.toHaveBeenCalled()
    expect((await getAttempt(db, a.id))!).toMatchObject({ code: a.code, submittedAt: null })
  })

  it('does not enqueue a transition whose transaction fails to commit', async () => {
    const a = await fresh()
    const grade = vi.fn(async () => {})
    setGrader(grade)
    const transaction = db.transaction.bind(db)
    vi.spyOn(db, 'transaction').mockImplementationOnce((fn) => transaction(async (tx) => {
      await fn(tx)
      throw new Error('simulated rollback before commit')
    }))
    await expect(submitAttempt(db, a, {}, 'manual')).rejects.toThrow(/rollback/)
    await gradingIdle()
    expect(grade).not.toHaveBeenCalled()
    expect((await getAttempt(db, a.id))!.submittedAt).toBeNull()
  })

  it('does not drop grading for a resubmission while the older submission is still grading', async () => {
    const a = await fresh()
    let release!: () => void, started!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    const ready = new Promise<void>((resolve) => { started = resolve })
    const grade = vi.fn(async () => { started(); await gate })
    setGrader(grade)
    await submitAttempt(db, a, { code: 'first' }, 'manual')
    await ready
    await extendAttempt(db, a.id, 10)
    const reopened = (await getAttempt(db, a.id))!
    await submitAttempt(db, reopened, { code: 'second' }, 'manual')
    release()
    await gradingIdle()
    expect(grade).toHaveBeenCalledTimes(2)
  })

  it('deduplicates pending recovery polls against the already queued submission', async () => {
    const a = await fresh()
    let release!: () => void, started!: () => void
    const gate = new Promise<void>((resolve) => { release = resolve })
    const ready = new Promise<void>((resolve) => { started = resolve })
    const grade = vi.fn(async () => { started(); await gate })
    setGrader(grade)
    await submitAttempt(db, a, {}, 'manual')
    await ready
    await enqueuePending(db, a.sessionId)
    await enqueuePending(db, a.sessionId)
    release()
    await gradingIdle()
    expect(grade).toHaveBeenCalledTimes(1)
  })

  it('rejects an old authenticated snapshot after device takeover', async () => {
    const a = await fresh()
    await db.update(examAttempts).set({ tokenHash: 'new-device' }).where(eq(examAttempts.id, a.id))
    await expect(saveAttempt(db, a, { code: 'old-device' })).rejects.toMatchObject({ status: 401 })
    await expect(submitAttempt(db, a, {}, 'manual')).rejects.toMatchObject({ status: 401 })
  })
})

describe('practice-only project mode', () => {
  it('assigns the same new task and blank starter to everyone, with independent tokens and work', async () => {
    // A title other than MOCK must work: explicit configuration alone determines assignment.
    const s = await createSession(db, { title: 'Shared practice', durationMin: 90, config: { projectMode: 'mock' } })
    await setSessionStatus(db, s.id, 'open')
    const joins = []
    for (const studentNo of ['MOCK-A', 'MOCK-B', 'MOCK-C']) {
      joins.push(await startAttempt(db, { code: s.code, studentNo, studentName: `Student ${studentNo}` }))
    }
    expect(new Set(joins.map((j) => j.attemptId)).size).toBe(3)
    expect(new Set(joins.map((j) => j.token)).size).toBe(3)
    const rows = await listAttempts(db, s.id)
    const starter = MOCK_PROJECT.starter()
    for (const a of rows) {
      expect(a.projectId).toBe('mock01')
      expect(a.circuit).toEqual(starter.circuit)
      expect(a.code).toBe(starter.code)
      expect(a.mcq).toEqual([])
      expect(a.answers).toEqual({ mcq: {}, definition: '' })
      expect(a.deadlineAt.getTime() - a.startedAt.getTime()).toBeGreaterThan(89 * 60_000)
      expect(a.deadlineAt.getTime() - a.startedAt.getTime()).toBeLessThanOrEqual(91 * 60_000)
      const view = studentView(a, s)
      expect(view.untimed).toBe(true)
      expect(view.project).toEqual(studentView(rows[0], s).project)
      expect(view.project.brief).toContain('PRACTICE ONLY')
      expect(view.project.brief).toContain('NOT appear in the real exam')
      expect(view.session.config).toEqual({ ...DEFAULT_CONFIG, projectMode: 'mock' })
      expect(view.definition).toEqual({ id: '', term: '', prompt: '', points: 0 })
      expect(JSON.stringify(view)).not.toMatch(/"solution"|"check"|"scenario"|"tokenHash"|"projectGrade"|"rubric"/)
      expect(view.code).not.toBe(MOCK_PROJECT.solution().code)
      expect(totalScore(a, s.config)).toEqual({ project: null, total: 0, max: 100 })
    }
    const a = (await attemptByToken(db, joins[0].token))!
    const b = (await attemptByToken(db, joins[1].token))!
    await saveAttempt(db, a, { code: '// student A work', circuit: MOCK_PROJECT.solution().circuit, blur: 1, expectedWriteVersion: 0 })
    expect(await getAttempt(db, b.id)).toEqual(b)
    await saveAttempt(db, b, { code: '// student B work', expectedWriteVersion: 0 })
    const savedA = (await getAttempt(db, a.id))!
    expect(savedA.code).toBe('// student A work')
    expect(savedA.circuit).not.toEqual(starter.circuit)
    expect(savedA.flags.blur).toBe(1)
    const savedB = (await getAttempt(db, b.id))!
    expect(savedB.code).toBe('// student B work')
    expect(savedB.circuit).toEqual(starter.circuit)
    expect(savedB.flags.blur).toBe(0)
    // Shared task does not mean shared device identity, answers or submission state.
    const again = await startAttempt(db, { code: s.code, studentNo: a.studentNo, studentName: a.studentName }, joins[0].token)
    expect(again).toEqual(joins[0])
    await expect(startAttempt(db, { code: s.code, studentNo: a.studentNo, studentName: a.studentName }, joins[1].token)).rejects.toMatchObject({ status: 409 })
    await submitAttempt(db, savedA, {}, 'manual')
    await gradingIdle()
    expect((await getAttempt(db, b.id))!.submittedAt).toBeNull()
  })

  it.each([undefined, 'exam'] as const)('keeps all 25 real projects for %s mode, even with the title MOCK', async (projectMode) => {
    const s = await createSession(db, { title: 'MOCK', durationMin: 90, config: projectMode ? { projectMode } : undefined })
    // Access-code spelling also cannot select practice mode.
    if (!projectMode) {
      await db.update(examSessions).set({ code: 'MOCK01' }).where(eq(examSessions.id, s.id))
      s.code = 'MOCK01'
    }
    await setSessionStatus(db, s.id, 'open')
    for (let i = 0; i < 25; i++) await startAttempt(db, { code: s.code, studentNo: `REAL-${i}`, studentName: `Student ${i}` })
    expect((await listAttempts(db, s.id)).map((a) => a.projectId).sort()).toEqual(EXAM_PROJECTS.map((p) => p.id).sort())
    expect(s.config.projectMode).toBe(projectMode)
  })

  it('normalizes malicious extra sections and weights into a project-only 100-point mock', async () => {
    const config: ExamConfig = { ...FULL, projectMode: 'mock', projectPoints: 1 }
    const s = await createSession(db, { title: 'Practice', durationMin: 90, config })
    expect(s.config).toEqual({ ...DEFAULT_CONFIG, projectMode: 'mock' })
    expect(config).toEqual({ ...FULL, projectMode: 'mock', projectPoints: 1 }) // do not mutate caller input
    await setSessionStatus(db, s.id, 'open')
    const joined = await startAttempt(db, { code: s.code, studentNo: 'PRACTICE', studentName: 'Student' })
    const a = (await getAttempt(db, joined.attemptId))!
    expect(a.mcq).toEqual([])
    // The student view and totals also defend against externally supplied, noncanonical JSON.
    expect(studentView(a, { ...s, config }).session.config).toEqual(s.config)
    expect(totalScore({ ...a, projectScore: 100, mcqScore: 30, definitionScore: 10 }, config)).toEqual({ project: 100, total: 100, max: 100 })
  })

  it('redacts every real definition assignment to the same empty practice placeholder', async () => {
    const s = await createSession(db, { title: 'Practice', durationMin: 90, config: { projectMode: 'mock' } })
    await setSessionStatus(db, s.id, 'open')
    const joined = await startAttempt(db, { code: s.code, studentNo: 'REDACT', studentName: 'Student' })
    const a = (await getAttempt(db, joined.attemptId))!
    // Mock display must not even depend on a valid ID in the real definition bank.
    for (const definitionId of [...DEFINITION_BANK.map((d) => d.id), 'unknown-definition']) {
      const view = studentView({ ...a, definitionId }, s)
      expect(view.definition).toEqual({ id: '', term: '', prompt: '', points: 0 })
      expect(view.mcq).toEqual([])
    }
  })

  it.each(['unknown', 'MOCK', '', null, true, 1, [], {}])('rejects unknown or malformed mode %j before creating a session', async (projectMode) => {
    const before = (await listSessions(db)).length
    await expect(createSession(db, {
      title: 'Invalid mode', durationMin: 90, config: { projectMode } as Partial<ExamConfig>,
    })).rejects.toMatchObject({ status: 400, message: 'Invalid project mode' })
    expect((await listSessions(db)).length).toBe(before)
  })
})

describe('untimed mock attempts', () => {
  const practice = async () => {
    const s = await createSession(db, { title: 'Practice', durationMin: 90, config: { projectMode: 'mock' } })
    await setSessionStatus(db, s.id, 'open')
    const input = { code: s.code, studentNo: 'UNTIMED', studentName: 'Practice Student' }
    const joined = await startAttempt(db, input)
    const a = await deadline(joined.attemptId, Date.UTC(2001, 0, 1))
    return { s, input, joined, a }
  }

  it('saves and resumes existing expired mock work without moving its deadline or relaxing ownership', async () => {
    const { s, a, joined, input } = await practice()
    const circuit = MOCK_PROJECT.solution().circuit
    const result = await saveAttempt(db, a, {
      code: 'saved years later', circuit, definition: 'notes',
      blur: 2, expectedDeadlineAt: a.deadlineAt.toISOString(), expectedWriteVersion: 0,
    })
    expect(result).toMatchObject({ saved: true, transitioned: false, status: { untimed: true, submitted: false, writeVersion: 1, deadlineAt: a.deadlineAt.toISOString() } })
    const resumed = await startAttempt(db, input, joined.token)
    expect(resumed.attemptId).toBe(a.id)
    expect(resumed.token).toBe(joined.token)
    const saved = (await attemptByToken(db, joined.token))!
    expect(studentView(saved, s)).toMatchObject({ untimed: true, code: 'saved years later', circuit, answers: { definition: 'notes' } })
    expect(saved.deadlineAt).toEqual(a.deadlineAt)
    expect(saved.flags).toEqual({ blur: 2, pastes: 0, writeVersion: 1 })
    expect(await listAttempts(db, s.id)).toHaveLength(1)
    await expect(startAttempt(db, input)).rejects.toThrow(/another device/)
    await allowRelogin(db, a.id)
    const taken = await startAttempt(db, input)
    expect(taken.attemptId).toBe(a.id)
    expect(await attemptByToken(db, joined.token)).toBeNull()
    await expect(saveAttempt(db, saved, { code: 'old device' })).rejects.toMatchObject({ status: 401 })
    await expect(submitAttempt(db, saved, {}, 'automatic')).rejects.toMatchObject({ status: 401 })
  })

  it('ignores automatic requests before/at/after the marker, grace boundary and years later without any writes or grading', async () => {
    const { a } = await practice()
    const grade = vi.fn(async () => {})
    setGrader(grade)
    const now = vi.spyOn(Date, 'now')
    for (const offset of [-1, 0, LIMITS.graceMs, LIMITS.graceMs + 1, 50 * 365 * 24 * 3600_000]) {
      now.mockReturnValue(a.deadlineAt.getTime() + offset)
      const result = await submitAttempt(db, a, {
        expectedDeadlineAt: a.deadlineAt.toISOString(), expectedWriteVersion: 0,
        code: 'must not save', circuit: {}, blur: 100,
      }, 'automatic')
      expect(result).toMatchObject({ saved: false, transitioned: false, status: { untimed: true, submitted: false, writeVersion: 0 } })
      expect(await getAttempt(db, a.id)).toEqual(a)
    }
    await gradingIdle()
    expect(grade).not.toHaveBeenCalled()
  })

  it('manually saves and submits after the old deadline exactly once; never resets submitted work', async () => {
    const { a, joined, input, s } = await practice()
    const grade = vi.fn(async (d: Db, id: string) => {
      expect(d).toBe(db)
      expect((await getAttempt(d, id))!).toMatchObject({ code: 'final mock', answers: { definition: 'final answer' } })
      expect((await getAttempt(d, id))!.submittedAt).not.toBeNull()
    })
    setGrader(grade)
    const body = { code: 'final mock', definition: 'final answer', expectedWriteVersion: 0, expectedDeadlineAt: a.deadlineAt.toISOString() }
    const results = await Promise.all([submitAttempt(db, a, body, 'manual'), submitAttempt(db, a, body, 'manual')])
    await gradingIdle()
    expect(results.filter((r) => r.transitioned)).toHaveLength(1)
    expect(results.every((r) => r.status.untimed && r.status.submitted)).toBe(true)
    expect(grade).toHaveBeenCalledTimes(1)
    const submitted = (await getAttempt(db, a.id))!
    await submitAttempt(db, a, { code: 'late auto' }, 'automatic')
    await submitAttempt(db, a, { code: 'duplicate' }, 'manual')
    await expect(saveAttempt(db, a, { code: 'late save' })).rejects.toThrow(/Already submitted/)
    await startAttempt(db, input, joined.token)
    expect(studentView((await getAttempt(db, a.id))!, s).submitted).toBe(true)
    expect(await getAttempt(db, a.id)).toEqual(submitted)
    await gradingIdle()
    expect(grade).toHaveBeenCalledTimes(1)
  })

  it('rejects invalid mock payloads after the old deadline without finalizing or altering saved work', async () => {
    const { a } = await practice()
    const grade = vi.fn(async () => {})
    setGrader(grade)
    await expect(saveAttempt(db, a, { circuit: {} })).rejects.toMatchObject({ status: 400 })
    await expect(submitAttempt(db, a, { code: 'x'.repeat(LIMITS.code + 1) }, 'manual')).rejects.toMatchObject({ status: 413 })
    expect(await getAttempt(db, a.id)).toEqual(a)
    await gradingIdle()
    expect(grade).not.toHaveBeenCalled()
  })

  it('preserves write-version and reopened deadline guards for saves and both submission modes', async () => {
    const { a } = await practice()
    const initial = { expectedWriteVersion: 0, expectedDeadlineAt: a.deadlineAt.toISOString() }
    await saveAttempt(db, a, { ...initial, code: 'newer work' })
    for (const mode of ['save', 'manual', 'automatic'] as const) {
      const input = { ...initial, code: 'stale work', blur: 100 }
      const result = mode === 'save' ? await saveAttempt(db, a, input) : await submitAttempt(db, a, input, mode)
      expect(result).toMatchObject({ saved: false, transitioned: false, status: { untimed: true, writeVersion: 1, submitted: false } })
    }
    await finalize(db, a.id)
    await gradingIdle()
    await extendAttempt(db, a.id, 1) // Instructor's existing explicit reopening remains available.
    const reopened = (await getAttempt(db, a.id))!
    expect(reopened).toMatchObject({ submittedAt: null, code: 'newer work', flags: { reopenVersion: 1 } })
    for (const mode of ['save', 'manual', 'automatic'] as const) {
      const input = { expectedWriteVersion: 1, expectedDeadlineAt: a.deadlineAt.toISOString(), code: 'pre-reopening work' }
      const result = mode === 'save' ? await saveAttempt(db, a, input) : await submitAttempt(db, a, input, mode)
      expect(result).toMatchObject({ saved: false, transitioned: false, status: { untimed: true, reopenVersion: 1, deadlineAt: reopened.deadlineAt.toISOString() } })
    }
    expect(await getAttempt(db, a.id)).toEqual(reopened)
    expect((await saveAttempt(db, reopened, { expectedWriteVersion: 1, code: 'continued' })).saved).toBe(true)
  })

  it('loads policy from the stored locked-row session rather than a stale auth snapshot', async () => {
    const a = await deadline((await fresh()).id, Date.UTC(2001, 0, 1))
    await db.update(examSessions).set({ config: { ...DEFAULT_CONFIG, projectMode: 'mock' } }).where(eq(examSessions.id, a.sessionId))
    const result = await saveAttempt(db, a, { code: 'existing practice after policy change' })
    expect(result).toMatchObject({ saved: true, status: { untimed: true, submitted: false } })
    expect((await getAttempt(db, a.id))!.deadlineAt).toEqual(a.deadlineAt)
  })

  it.each([undefined, 'exam'] as const)('keeps a real session titled MOCK timed (%s mode), ignoring forged flags/policy', async (projectMode) => {
    const s = await createSession(db, { title: 'MOCK', durationMin: 90, config: { projectMode } })
    await setSessionStatus(db, s.id, 'open')
    const joined = await startAttempt(db, { code: s.code, studentNo: 'REAL', studentName: 'Real Student' })
    const a = await deadline(joined.attemptId, Date.UTC(2001, 0, 1))
    expect(attemptStatus(a, s).untimed).toBe(false)
    const mock = await practice()
    const forgedSnapshot = { ...a, sessionId: mock.s.id, projectId: 'mock01', flags: { ...a.flags, untimed: true } }
    const input = { code: 'forged late work', untimed: true, config: { projectMode: 'mock' } }
    await expect(saveAttempt(db, forgedSnapshot, input)).rejects.toThrow(/Time is up/)
    const current = (await getAttempt(db, a.id))!
    expect(current.submittedAt).not.toBeNull()
    expect(current.code).toBe(a.code)
    expect(attemptStatus(current, s).untimed).toBe(false)
  })

  it('instructor close still submits all mock work, denies new joins and does not reopen submitted attempts', async () => {
    const { a, s, input } = await practice()
    await saveAttempt(db, a, { code: 'before closing' })
    await setSessionStatus(db, s.id, 'closed')
    await gradingIdle()
    const closed = (await getAttempt(db, a.id))!
    expect(closed).toMatchObject({ code: 'before closing', gradeStatus: 'done' })
    expect(closed.submittedAt).not.toBeNull()
    await expect(startAttempt(db, { ...input, studentNo: 'LATE' })).rejects.toThrow(/closed/)
    await expect(saveAttempt(db, a, { code: 'after closing' })).rejects.toThrow(/Already submitted/)
    await submitAttempt(db, a, { code: 'late auto' }, 'automatic')
    await setSessionStatus(db, s.id, 'open')
    expect(await getAttempt(db, a.id)).toEqual(closed)
  })

  it('accepts a retained token only for the exact mock attempt on explicit join, preserving saved/submitted work', async () => {
    const { a, s, input, joined } = await practice()
    await saveAttempt(db, a, { code: 'keep this work' })
    await finalize(db, a.id)
    await gradingIdle()
    const before = await getAttempt(db, a.id)
    const tokens = new Map([[a.id, joined.token]])
    const resumed = await startAttempt(db, input, 'another-active-exam-token', tokens)
    expect(resumed).toMatchObject({ attemptId: a.id, token: joined.token })
    expect(await getAttempt(db, a.id)).toEqual(before)
    await expect(startAttempt(db, input)).rejects.toThrow(/already submitted/)
    await setSessionStatus(db, s.id, 'closed')
    await expect(startAttempt(db, input, null, tokens)).rejects.toThrow(/closed/)
  })

  it('rejects wrong-attempt, wrong-token and revoked retained credentials without rotating or resetting work', async () => {
    const { a, input, joined } = await practice()
    const other = await startAttempt(db, { ...input, studentNo: 'OTHER-RESUME' })
    for (const tokens of [
      new Map([[other.attemptId, joined.token]]),
      new Map([[a.id, other.token]]),
      new Map([[a.id, 'invalid-token']]),
    ]) {
      await expect(startAttempt(db, input, null, tokens)).rejects.toThrow(/another device/)
      expect(await getAttempt(db, a.id)).toEqual(a)
    }
    await allowRelogin(db, a.id)
    const taken = await startAttempt(db, input)
    await expect(startAttempt(db, input, null, new Map([[a.id, joined.token]]))).rejects.toThrow(/another device/)
    expect((await startAttempt(db, input, null, new Map([[a.id, taken.token]]))).attemptId).toBe(a.id)
  })

  it.each([undefined, 'exam'] as const)('never permits retained-token authentication for stored real mode %s', async (projectMode) => {
    const { a, s, input, joined } = await practice()
    await db.update(examSessions).set({ config: { ...DEFAULT_CONFIG, projectMode } }).where(eq(examSessions.id, s.id))
    await expect(startAttempt(db, input, null, new Map([[a.id, joined.token]]))).rejects.toThrow(/another device/)
    // The primary cookie's existing real-exam authentication remains unchanged.
    expect((await startAttempt(db, input, joined.token)).attemptId).toBe(a.id)
  })
})
