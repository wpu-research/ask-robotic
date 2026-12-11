import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { eq, examAttempts, examSessions, type Db } from '@ask/db'
import { createTestDb } from '@/lib/test-db'
import { allowRelogin, createSession, EXAM_COOKIE, getAttempt, listAttempts, saveAttempt, setSessionStatus, startAttempt } from '@/lib/sinav/service'
import { currentAttempt, mockResumeCookieName } from '@/lib/sinav/http'
import { MOCK_PROJECT } from '@/lib/sinav/projects/mock'
import { GET, POST } from './route'
import { GET as statusGET } from './durum/route'

const state = vi.hoisted(() => ({ db: undefined as Db | undefined, cookies: new Map<string, string>(), setCookie: vi.fn() }))
vi.mock('@/lib/db', () => ({ getDb: () => state.db }))
vi.mock('@/lib/auth/admin', () => ({ getAdminUser: async () => null }))
vi.mock('@/lib/auth/rate-limit', () => ({ rateLimited: () => false }))
vi.mock('@/lib/sinav/grader', () => ({}))
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (key: string) => state.cookies.has(key) ? { value: state.cookies.get(key) } : undefined,
    getAll: () => [...state.cookies].map(([name, value]) => ({ name, value })),
    set: (key: string, value: string, options: unknown) => { state.setCookie(key, value, options); state.cookies.set(key, value) },
  }),
}))

let sessionId: string
const request = (body: object) => new Request('http://localhost/api/sinav', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
})
beforeAll(async () => {
  state.db = await createTestDb()
  const s = await createSession(state.db, { title: 'MOCK', durationMin: 90, config: { projectMode: 'mock' } })
  sessionId = s.id
  await state.db.update(examSessions).set({ code: 'MOCK01' }).where(eq(examSessions.id, s.id))
  await setSessionStatus(state.db, s.id, 'open')
}, 60_000)
beforeEach(() => { state.cookies.clear(); state.setCookie.mockClear() })
afterEach(() => { vi.unstubAllEnvs() })

describe('practice student login', () => {
  it.each(['MOCK', 'MOCK001', 'MOCK!1'])('keeps the six-character alphanumeric validator unchanged (%s)', async (code) => {
    const r = await POST(request({ code, studentNo: 'INVALID', studentName: 'Student' }))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ error: 'Enter the 6-character exam code' })
    expect(state.cookies.has(EXAM_COOKIE)).toBe(false)
  })

  it('requires an exam cookie to read a practice attempt', async () => {
    const r = await GET()
    expect(r.status).toBe(401)
    expect(r.headers.get('cache-control')).toBe('no-store')
  })

  it('lets two account-free students join MOCK01 but ignores forged project choices', async () => {
    const views = []
    const tokens = []
    for (const studentNo of ['MOCK-111', 'MOCK-222']) {
      state.cookies.clear()
      const r = await POST(request({
        code: 'mock01', studentNo, studentName: `Student ${studentNo}`,
        projectId: 'p01', config: { projectMode: 'exam' },
      }))
      expect(r.status).toBe(200)
      tokens.push(state.cookies.get(EXAM_COOKIE))
      const response = await GET()
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('no-store')
      const view = await response.json()
      expect(view.project.id).toBe('mock01')
      expect(view.project.brief).toContain('PRACTICE ONLY')
      expect(view.mcq).toEqual([])
      expect(view.definition).toEqual({ id: '', term: '', prompt: '', points: 0 })
      expect(view.code).toBe(MOCK_PROJECT.starter().code)
      expect(view.session.config.projectMode).toBe('mock')
      expect(view.untimed).toBe(true)
      expect(JSON.stringify(view)).not.toMatch(/"solution"|"scenario"|"check"|"tokenHash"|"rubric"|"projectGrade"/)
      views.push(view)
    }
    expect(tokens[0]).toBeTruthy()
    expect(tokens[0]).not.toBe(tokens[1])
    expect(views[0].attemptId).not.toBe(views[1].attemptId)
    expect(views[0].project).toEqual(views[1].project)
    expect(views[0].definition).toEqual(views[1].definition)
    expect(views[0].circuit).toEqual(views[1].circuit)
    expect((await listAttempts(state.db!, sessionId)).every((a) => a.projectId === 'mock01')).toBe(true)
  })

  it.each(['production', 'test'])('issues a scoped 365-day cookie for mock login in %s, ignoring student policy', async (env) => {
    vi.stubEnv('NODE_ENV', env)
    const r = await POST(request({
      code: 'MOCK01', studentNo: `COOKIE-${env}`, studentName: 'Cookie Student',
      untimed: false, config: { projectMode: 'exam' },
    }))
    expect(r.status).toBe(200)
    expect(state.setCookie).toHaveBeenCalledWith(EXAM_COOKIE, state.cookies.get(EXAM_COOKIE), {
      path: '/', maxAge: 365 * 24 * 60 * 60, httpOnly: true, secure: env === 'production', sameSite: 'lax',
    })
    const a = (await currentAttempt()).a
    expect(state.setCookie).toHaveBeenCalledWith(mockResumeCookieName(a.id), state.cookies.get(EXAM_COOKIE), {
      path: '/api/sinav', maxAge: 365 * 24 * 60 * 60, httpOnly: true, secure: env === 'production', sameSite: 'lax',
    })
  })

  it.each([undefined, 'exam'] as const)('keeps real login at one day and does not renew real GETs (%s mode)', async (projectMode) => {
    vi.stubEnv('NODE_ENV', 'production')
    const s = await createSession(state.db!, { title: 'MOCK', durationMin: 90, config: { projectMode } })
    await setSessionStatus(state.db!, s.id, 'open')
    const r = await POST(request({
      code: s.code, studentNo: 'REAL-COOKIE', studentName: 'Real Student',
      untimed: true, config: { projectMode: 'mock' },
    }))
    expect(r.status).toBe(200)
    expect(state.setCookie).toHaveBeenCalledWith(EXAM_COOKIE, state.cookies.get(EXAM_COOKIE), {
      path: '/', maxAge: 24 * 60 * 60, httpOnly: true, secure: true, sameSite: 'lax',
    })
    expect(state.setCookie.mock.calls.some(([name]) => name.startsWith('ask_mock_'))).toBe(false)
    state.setCookie.mockClear()
    for (const read of [GET, statusGET]) {
      const response = await read()
      expect(response.headers.get('cache-control')).toBe('no-store')
      expect(await response.json()).toMatchObject({ untimed: false })
    }
    expect(state.setCookie).not.toHaveBeenCalled()
  })

  it.each([['view', GET], ['status', statusGET]] as const)('migrates a valid legacy mock cookie via %s to an attempt-specific resume cookie without touching another attempt', async (name, read) => {
    vi.stubEnv('NODE_ENV', 'production')
    const input = { code: 'MOCK01', studentNo: `LEGACY-${name}`, studentName: 'Legacy Student' }
    const first = await startAttempt(state.db!, input)
    const other = await startAttempt(state.db!, { ...input, studentNo: `OTHER-${name}` })
    // A valid incoming token from the old one-day cookie: GET retains it without writing ask_exam.
    state.cookies.set(EXAM_COOKIE, first.token)
    const before = await listAttempts(state.db!, sessionId)
    const response = await read()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toMatchObject({ attemptId: first.attemptId, untimed: true })
    expect(state.setCookie).toHaveBeenCalledTimes(1)
    expect(state.setCookie).toHaveBeenCalledWith(mockResumeCookieName(first.attemptId), first.token, {
      path: '/api/sinav', maxAge: 365 * 24 * 60 * 60, httpOnly: true, secure: true, sameSite: 'lax',
    })
    expect(await listAttempts(state.db!, sessionId)).toEqual(before)
    expect(other.token).not.toBe(first.token)
    state.setCookie.mockClear()
    await read()
    expect(state.setCookie).toHaveBeenCalledTimes(1)
  })

  it.each([null, 'invalid-token'])('never sets a cookie on unauthenticated GETs (%s)', async (token) => {
    if (token) state.cookies.set(EXAM_COOKIE, token)
    for (const read of [GET, statusGET]) expect((await read()).status).toBe(401)
    expect(state.setCookie).not.toHaveBeenCalled()
  })

  it('cannot renew a mock cookie after instructor-authorized device takeover', async () => {
    const input = { code: 'MOCK01', studentNo: 'REVOKED-COOKIE', studentName: 'Revoked Student' }
    const first = await startAttempt(state.db!, input)
    state.cookies.set(EXAM_COOKIE, first.token)
    await GET()
    state.setCookie.mockClear()
    await allowRelogin(state.db!, first.attemptId)
    const taken = await startAttempt(state.db!, input)
    state.cookies.set(EXAM_COOKIE, first.token)
    for (const read of [GET, statusGET]) expect((await read()).status).toBe(401)
    expect(state.setCookie).not.toHaveBeenCalled()
    state.cookies.delete(EXAM_COOKIE)
    expect((await POST(request(input))).status).toBe(409)
    expect(state.setCookie).not.toHaveBeenCalled()
    state.cookies.set(EXAM_COOKIE, taken.token)
    expect((await GET()).status).toBe(200)
    expect(state.setCookie).toHaveBeenCalledTimes(1)
  })

  it('keeps shared authentication read-only for Server Components', async () => {
    const joined = await startAttempt(state.db!, { code: 'MOCK01', studentNo: 'READ-ONLY', studentName: 'Read Only Student' })
    state.cookies.set(EXAM_COOKIE, joined.token)
    expect((await currentAttempt()).a.id).toBe(joined.attemptId)
    expect(state.setCookie).not.toHaveBeenCalled()
  })

  it.each([['view', GET], ['status', statusGET]] as const)('a delayed mock %s response cannot overwrite a later explicit real login', async (name, read) => {
    const mock = await startAttempt(state.db!, { code: 'MOCK01', studentNo: `RACE-${name}`, studentName: 'Race Student' })
    state.cookies.set(EXAM_COOKIE, mock.token)
    const oldResponse = await read()
    expect(oldResponse.status).toBe(200)
    const delayedCookies = [...state.setCookie.mock.calls]
    expect(delayedCookies).toHaveLength(1)
    expect(delayedCookies[0][0]).toBe(mockResumeCookieName(mock.attemptId))
    const real = await createSession(state.db!, { title: 'Real', durationMin: 90 })
    await setSessionStatus(state.db!, real.id, 'open')
    expect((await POST(request({ code: real.code, studentNo: 'REAL-RACE', studentName: 'Race Student' }))).status).toBe(200)
    const realToken = state.cookies.get(EXAM_COOKIE)
    const realAttempt = (await currentAttempt()).a
    expect(realAttempt.sessionId).toBe(real.id)
    // Browser applies the old response's Set-Cookie headers AFTER the real login response.
    for (const [key, value] of delayedCookies) state.cookies.set(key, value)
    expect(state.cookies.get(EXAM_COOKIE)).toBe(realToken)
    expect((await currentAttempt()).a.id).toBe(realAttempt.id)
    expect(await (await statusGET()).json()).toMatchObject({ attemptId: realAttempt.id, untimed: false })
  })

  it.each([['view', GET], ['status', statusGET]] as const)('legacy mock %s renewal enables explicit rejoin after the active cookie expires, never implicit switching', async (name, read) => {
    const input = { code: 'MOCK01', studentNo: `EXPIRED-${name}`, studentName: 'Returning Student' }
    const first = await startAttempt(state.db!, input)
    await state.db!.update(examAttempts).set({ deadlineAt: new Date('2001-01-01T00:00:00.000Z') }).where(eq(examAttempts.id, first.attemptId))
    await saveAttempt(state.db!, (await getAttempt(state.db!, first.attemptId))!, { code: 'retained practice work' })
    state.cookies.set(EXAM_COOKIE, first.token)
    expect((await read()).status).toBe(200)
    const before = await getAttempt(state.db!, first.attemptId)
    state.cookies.delete(EXAM_COOKIE) // Original one-day active cookie expired.
    state.setCookie.mockClear()
    for (const get of [GET, statusGET]) expect((await get()).status).toBe(401)
    await expect(currentAttempt()).rejects.toMatchObject({ status: 401 })
    expect(state.setCookie).not.toHaveBeenCalled()
    expect((await POST(request(input))).status).toBe(200)
    expect(state.cookies.get(EXAM_COOKIE)).toBe(first.token)
    expect(await getAttempt(state.db!, first.attemptId)).toEqual(before)
    const view = await (await GET()).json()
    expect(view).toMatchObject({ attemptId: first.attemptId, code: 'retained practice work', untimed: true, submitted: false })
    expect((await listAttempts(state.db!, sessionId)).filter((a) => a.studentNo === input.studentNo)).toHaveLength(1)
  })

  it.each([undefined, 'exam'] as const)('never accepts a mock fallback cookie for a real attempt, even with the exact real token (%s mode)', async (projectMode) => {
    const s = await createSession(state.db!, { title: 'MOCK', durationMin: 90, config: { projectMode } })
    await setSessionStatus(state.db!, s.id, 'open')
    const input = { code: s.code, studentNo: 'REAL-FALLBACK', studentName: 'Real Student' }
    const real = await startAttempt(state.db!, input)
    state.cookies.set(mockResumeCookieName(real.attemptId), real.token)
    const r = await POST(request({ ...input, untimed: true, config: { projectMode: 'mock' } }))
    expect(r.status).toBe(409)
    expect(state.cookies.has(EXAM_COOKIE)).toBe(false)
    expect(state.setCookie).not.toHaveBeenCalled()
    state.cookies.set(EXAM_COOKIE, real.token)
    expect((await POST(request(input))).status).toBe(200)
  })

  it.each(['wrong-prefix', 'invalid-id', 'suffix', 'other-attempt'])('ignores a correct mock token under a %s resume cookie name', async (kind) => {
    const input = { code: 'MOCK01', studentNo: `NAME-${kind}`, studentName: 'Named Cookie Student' }
    const first = await startAttempt(state.db!, input)
    const names = {
      'wrong-prefix': `other_${first.attemptId}`,
      'invalid-id': 'ask_mock_not-a-uuid',
      suffix: `${mockResumeCookieName(first.attemptId)}_extra`,
      'other-attempt': mockResumeCookieName('00000000-0000-0000-0000-000000000000'),
    }
    state.cookies.set(names[kind as keyof typeof names], first.token)
    expect((await POST(request(input))).status).toBe(409)
    expect(state.setCookie).not.toHaveBeenCalled()
    state.cookies.set(mockResumeCookieName(first.attemptId), first.token)
    expect((await POST(request(input))).status).toBe(200)
  })

  it('rejects forged resume tokens in JSON rather than authenticated cookie names', async () => {
    const input = { code: 'MOCK01', studentNo: 'BODY-RESUME', studentName: 'No Cookie Student' }
    const first = await startAttempt(state.db!, input)
    const r = await POST(request({ ...input, mockResumeTokens: { [first.attemptId]: first.token }, token: first.token }))
    expect(r.status).toBe(409)
    expect(state.setCookie).not.toHaveBeenCalled()
  })
})
