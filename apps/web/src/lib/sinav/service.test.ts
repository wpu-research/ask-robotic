import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createTestDb } from '@/lib/test-db'
import { eq, examAttempts, type Db } from '@ask/db'
import { EXAM_PROJECTS } from './projects'
import { MCQ_BANK } from './questions'
import {
  attemptByToken, createSession, ExamError, extendAttempt, finalize, getAttempt, gradingIdle, listAttempts, saveAttempt,
  setGrader, setSessionStatus, startAttempt, studentView, submitAttempt, allowRelogin, totalScore, attemptStatus, LIMITS, enqueuePending,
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
    expect([...counts.values()].every((c) => c === 2)).toBe(true)
    const a = rows[0]
    expect(new Set(a.mcq.map((m) => m.id)).size).toBe(10)
    const view = studentView(a, s)
    expect(JSON.stringify(view)).not.toMatch(/"answer"|"why"|"rubric"/)
    expect(view.mcq[0].options).toHaveLength(4)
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
    expect(Object.keys(attemptStatus(a)).sort()).toEqual(['attemptId', 'deadlineAt', 'reopenVersion', 'serverNow', 'submitted', 'submittedAt', 'writeVersion'])
    expect(Date.parse(attemptStatus(a).serverNow)).toBeLessThanOrEqual(Date.now())
  })

  it('preserves a monotonic reopening marker across saves without changing active-extension semantics', async () => {
    const a = await fresh()
    expect(attemptStatus(a).reopenVersion).toBe(0)
    await extendAttempt(db, a.id, 1)
    expect(attemptStatus((await getAttempt(db, a.id))!).reopenVersion).toBe(0)
    await finalize(db, a.id)
    await extendAttempt(db, a.id, 1)
    const reopened = (await getAttempt(db, a.id))!
    expect(attemptStatus(reopened).reopenVersion).toBe(1)
    await saveAttempt(db, reopened, { code: 'reopened work', blur: 2, pastes: 1 })
    const saved = (await getAttempt(db, a.id))!
    expect(saved.flags).toEqual({ blur: 2, pastes: 1, reopenVersion: 1, writeVersion: 1 })
    await finalize(db, a.id)
    await extendAttempt(db, a.id, 1)
    expect(attemptStatus((await getAttempt(db, a.id))!).reopenVersion).toBe(2)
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
