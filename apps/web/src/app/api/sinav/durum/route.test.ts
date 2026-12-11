import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Db } from '@ask/db'
import { createTestDb } from '@/lib/test-db'
import { createSession, extendAttempt, finalize, getAttempt, getSession, setSessionStatus, startAttempt, studentView } from '@/lib/sinav/service'
import { GET } from './route'

const state = vi.hoisted(() => ({ db: undefined as Db | undefined, token: null as string | null }))
vi.mock('@/lib/db', () => ({ getDb: () => state.db }))
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => state.token ? { value: state.token } : undefined }) }))
vi.mock('@/lib/auth/admin', () => ({ getAdminUser: async () => null }))
vi.mock('@/lib/sinav/grader', () => ({}))

let attemptId: string
beforeAll(async () => { state.db = await createTestDb() }, 60_000)
beforeEach(async () => {
  const db = state.db!
  const session = await createSession(db, { title: 'Status', durationMin: 30 })
  await setSessionStatus(db, session.id, 'open')
  const r = await startAttempt(db, { code: session.code, studentNo: '123', studentName: 'Student' })
  state.token = r.token
  attemptId = r.attemptId
})

describe('GET /api/sinav/durum', () => {
  it.each([null, 'invalid-token'])('requires a valid exam cookie (%s)', async (token) => {
    state.token = token
    const r = await GET()
    expect(r.status).toBe(401)
    expect(r.headers.get('cache-control')).toBe('no-store')
  })

  it('returns only compact student-safe fields and authoritative server time', async () => {
    const before = Date.now()
    const r = await GET()
    const b = await r.json()
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(Object.keys(b).sort()).toEqual(['attemptId', 'deadlineAt', 'reopenVersion', 'serverNow', 'submitted', 'submittedAt', 'untimed', 'writeVersion'])
    expect(b.untimed).toBe(false)
    expect(b.attemptId).toBe(attemptId)
    expect(Date.parse(b.serverNow)).toBeGreaterThanOrEqual(before)
    expect(Date.parse(b.serverNow)).toBeLessThanOrEqual(Date.now())
    expect(JSON.stringify(b)).not.toMatch(/solution|rubric|token|grade|answers|circuit|code/)
  })

  it('observes extension, teacher submission and reopening on subsequent requests', async () => {
    const initial = await (await GET()).json()
    await extendAttempt(state.db!, attemptId, 5)
    const extended = await (await GET()).json()
    expect(Date.parse(extended.deadlineAt) - Date.parse(initial.deadlineAt)).toBe(5 * 60_000)
    expect(extended.reopenVersion).toBe(0)
    await finalize(state.db!, attemptId)
    expect((await (await GET()).json()).submitted).toBe(true)
    await extendAttempt(state.db!, attemptId, 5)
    const reopened = await (await GET()).json()
    expect(reopened.submitted).toBe(false)
    expect(reopened.submittedAt).toBeNull()
    expect(reopened.reopenVersion).toBe(1)
  })

  it('exposes reopening even if submission and extension both happen between polls', async () => {
    const initial = await (await GET()).json()
    await finalize(state.db!, attemptId)
    await extendAttempt(state.db!, attemptId, 5)
    const current = await (await GET()).json()
    expect(initial.submitted).toBe(false)
    expect(current.submitted).toBe(false)
    expect(current.reopenVersion).toBe(initial.reopenVersion + 1)
  })

  it('the full initial view also carries the server clock but no solutions', async () => {
    const a = (await getAttempt(state.db!, attemptId))!
    const session = await getSession(state.db!, a.sessionId)
    const view = studentView(a, session!)
    expect(view.serverNow).toBeTruthy()
    expect(JSON.stringify(view)).not.toMatch(/"solution"|"rubric"|"tokenHash"|"projectGrade"/)
  })
})
