import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { eq, examAttempts, type Db } from '@ask/db'
import { createTestDb } from '@/lib/test-db'
import { createSession, extendAttempt, getAttempt, gradingIdle, setGrader, setSessionStatus, startAttempt } from '@/lib/sinav/service'
import { POST } from './route'
import { PUT } from '../kaydet/route'

const state = vi.hoisted(() => ({ db: undefined as Db | undefined, token: null as string | null }))
vi.mock('@/lib/db', () => ({ getDb: () => state.db }))
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => state.token ? { value: state.token } : undefined }) }))
vi.mock('@/lib/auth/admin', () => ({ getAdminUser: async () => null }))
vi.mock('@/lib/sinav/grader', () => ({}))

let attemptId: string, observedDeadline: string
const grade = vi.fn(async () => {})
const request = (body: unknown) => new Request('http://localhost/api/sinav/teslim', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedWriteVersion: 0, ...body as object }),
})
beforeAll(async () => { state.db = await createTestDb() }, 60_000)
beforeEach(async () => {
  await gradingIdle(); grade.mockClear(); setGrader(grade)
  const db = state.db!
  const session = await createSession(db, { title: 'Submit', durationMin: 30 })
  await setSessionStatus(db, session.id, 'open')
  const r = await startAttempt(db, { code: session.code, studentNo: '123', studentName: 'Student' })
  state.token = r.token
  attemptId = r.attemptId
  observedDeadline = (await getAttempt(db, attemptId))!.deadlineAt.toISOString()
})

describe('POST /api/sinav/teslim', () => {
  it('requires authentication', async () => {
    state.token = null
    const r = await POST(request({ mode: 'manual', expectedDeadlineAt: observedDeadline }))
    expect(r.status).toBe(401)
    expect(r.headers.get('cache-control')).toBe('no-store')
  })
  it.each([{}, { mode: 'other' }, { mode: 'manual' }])('requires an explicit valid mode and observed deadline: %j', async (b) => {
    expect((await POST(request(b))).status).toBe(400)
    expect((await getAttempt(state.db!, attemptId))!.submittedAt).toBeNull()
  })
  it('rejects malformed JSON and non-JSON bodies', async () => {
    expect((await POST(new Request('http://localhost', { method: 'POST', body: '{' }))).status).toBe(415)
    expect((await POST(new Request('http://localhost', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' }))).status).toBe(400)
  })
  it.each([undefined, -1, 0.5, '0'])('requires a nonnegative write version on saves and submissions (%s)', async (expectedWriteVersion) => {
    const body = { mode: 'manual', expectedDeadlineAt: observedDeadline, expectedWriteVersion }
    expect((await POST(request(body))).status).toBe(400)
    expect((await PUT(request(body))).status).toBe(400)
  })
  it('rejects an old write version without overwriting a newer accepted save', async () => {
    const body = { expectedDeadlineAt: observedDeadline, expectedWriteVersion: 0 }
    expect((await (await PUT(request({ ...body, code: 'NEW' }))).json()).saved).toBe(true)
    const result = await (await PUT(request({ ...body, code: 'OLD' }))).json()
    expect(result).toMatchObject({ saved: false, status: { writeVersion: 1 } })
    expect((await getAttempt(state.db!, attemptId))!.code).toBe('NEW')
  })
  it('does not treat a successful early automatic request as submitted', async () => {
    const r = await POST(request({ mode: 'automatic', expectedDeadlineAt: observedDeadline, code: 'not yet' }))
    expect(r.status).toBe(200)
    expect(await r.json()).toMatchObject({ saved: false, transitioned: false, status: { submitted: false, deadlineAt: observedDeadline } })
    expect(grade).not.toHaveBeenCalled()
  })
  it('manual submission saves work and returns authoritative state; duplicates are idempotent', async () => {
    const body = { mode: 'manual', expectedDeadlineAt: observedDeadline, code: 'final code', definition: 'answer' }
    const responses = await Promise.all([POST(request(body)), POST(request(body))])
    const results = await Promise.all(responses.map((r) => r.json()))
    await gradingIdle()
    expect(results.every((r) => r.status.submitted)).toBe(true)
    expect(results.filter((r) => r.transitioned)).toHaveLength(1)
    expect(grade).toHaveBeenCalledTimes(1)
    expect((await getAttempt(state.db!, attemptId))!).toMatchObject({ code: 'final code', answers: { definition: 'answer' } })
  })
  it('automatic expiry saves permitted last work', async () => {
    const deadline = new Date(Date.now() - 1000)
    await state.db!.update(examAttempts).set({ deadlineAt: deadline }).where(eq(examAttempts.id, attemptId))
    const r = await POST(request({ mode: 'automatic', expectedDeadlineAt: deadline.toISOString(), code: 'latest work' }))
    expect(await r.json()).toMatchObject({ saved: true, transitioned: true, status: { submitted: true } })
    expect((await getAttempt(state.db!, attemptId))!.code).toBe('latest work')
  })
  it('stale save and submission bodies cannot overwrite work or close an extended attempt', async () => {
    await extendAttempt(state.db!, attemptId, 5)
    const body = { expectedDeadlineAt: observedDeadline, code: 'stale work' }
    const saved = await PUT(request(body))
    expect(await saved.json()).toMatchObject({ saved: false, status: { submitted: false } })
    const submitted = await POST(request({ ...body, mode: 'automatic' }))
    expect(await submitted.json()).toMatchObject({ saved: false, transitioned: false, status: { submitted: false } })
    expect((await getAttempt(state.db!, attemptId))!.code).not.toBe('stale work')
  })
  it('reopening can fetch the current saved work without replacing it with stale submission input', async () => {
    await POST(request({ mode: 'manual', expectedDeadlineAt: observedDeadline, code: 'saved final' }))
    await extendAttempt(state.db!, attemptId, 10)
    await POST(request({ mode: 'manual', expectedDeadlineAt: observedDeadline, code: 'old in-flight' }))
    const a = (await getAttempt(state.db!, attemptId))!
    expect(a.submittedAt).toBeNull()
    expect(a.code).toBe('saved final')
  })
})
