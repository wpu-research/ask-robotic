import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { eq, examSessions, type Db } from '@ask/db'
import { createTestDb } from '@/lib/test-db'
import { createSession, EXAM_COOKIE, listAttempts, setSessionStatus } from '@/lib/sinav/service'
import { MOCK_PROJECT } from '@/lib/sinav/projects/mock'
import { GET, POST } from './route'

const state = vi.hoisted(() => ({ db: undefined as Db | undefined, cookies: new Map<string, string>() }))
vi.mock('@/lib/db', () => ({ getDb: () => state.db }))
vi.mock('@/lib/auth/admin', () => ({ getAdminUser: async () => null }))
vi.mock('@/lib/auth/rate-limit', () => ({ rateLimited: () => false }))
vi.mock('@/lib/sinav/grader', () => ({}))
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (key: string) => state.cookies.has(key) ? { value: state.cookies.get(key) } : undefined,
    set: (key: string, value: string) => { state.cookies.set(key, value) },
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
beforeEach(() => { state.cookies.clear() })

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
})
