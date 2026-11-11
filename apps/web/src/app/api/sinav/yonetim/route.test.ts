import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { users, type Db } from '@ask/db'
import { createTestDb } from '@/lib/test-db'
import { createSession, DEFAULT_CONFIG, getSession, listSessions } from '@/lib/sinav/service'
import { GET, POST } from './route'
import { PATCH } from './[id]/route'

const state = vi.hoisted(() => ({
  db: undefined as Db | undefined,
  user: null as { id: string; role: 'admin' | 'student' | 'teacher' } | null,
  getDb: vi.fn(),
}))
vi.mock('@/lib/db', () => ({ getDb: () => { state.getDb(); return state.db } }))
vi.mock('@/lib/auth/current', () => ({ getCurrentUser: async () => state.user }))
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }))
vi.mock('@/lib/sinav/grader', () => ({}))

let adminId: string
const request = (json: unknown, method = 'POST') => new Request('http://localhost/api/sinav/yonetim', {
  method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(json),
})
beforeAll(async () => {
  state.db = await createTestDb()
  const [admin] = await state.db.insert(users).values({ name: 'Test instructor', email: 'mock-admin@example.test', role: 'admin' }).returning()
  adminId = admin.id
}, 60_000)
beforeEach(() => { state.user = { id: adminId, role: 'admin' }; state.getDb.mockClear() })

describe('exam management project mode', () => {
  it.each([null, 'student', 'teacher'] as const)('requires admin authorization for list/create/status changes (%s)', async (role) => {
    state.user = role ? { id: adminId, role } : null
    const before = (await listSessions(state.db!)).length
    const responses = [
      await GET(),
      await POST(request({ title: 'MOCK', durationMin: 90, config: { projectMode: 'mock' } })),
      await PATCH(request({ status: 'open', projectMode: 'mock' }, 'PATCH'), { params: Promise.resolve({ id: adminId }) }),
    ]
    for (const r of responses) {
      expect(r.status).toBe(403)
      expect(r.headers.get('cache-control')).toBe('no-store')
      expect(await r.json()).toEqual({ error: 'Instructor login required' })
    }
    expect(state.getDb).not.toHaveBeenCalled()
    expect((await listSessions(state.db!)).length).toBe(before)
  })

  it('creates a draft mock only with explicit configuration, canonicalizes extra sections and lists its mode', async () => {
    const r = await POST(request({
      title: 'MOCK', durationMin: 90,
      config: { projectMode: 'mock', mcqCount: 42, mcqPoints: 20, definitionPoints: 50, projectPoints: 1 },
    }))
    expect(r.status).toBe(201)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const { session } = await r.json()
    expect(session).toMatchObject({
      title: 'MOCK', status: 'draft', durationMin: 90, createdBy: adminId,
      config: { ...DEFAULT_CONFIG, projectMode: 'mock' },
    })
    expect(session.code).toMatch(/^[A-Z0-9]{6}$/)
    expect((await getSession(state.db!, session.id))!.config).toEqual({ ...DEFAULT_CONFIG, projectMode: 'mock' })
    const list = await GET()
    expect(list.status).toBe(200)
    expect((await list.json()).sessions.find((s: { id: string }) => s.id === session.id).config.projectMode).toBe('mock')
  })

  it.each([undefined, 'exam'] as const)('leaves normal exams unchanged for mode %s even with the title MOCK', async (projectMode) => {
    const r = await POST(request({ title: 'MOCK', durationMin: 90, config: { projectMode } }))
    expect(r.status).toBe(201)
    const { session } = await r.json()
    expect(session.config).toEqual(projectMode ? { ...DEFAULT_CONFIG, projectMode } : DEFAULT_CONFIG)
  })

  it.each(['unknown', 'MOCK', '', null, true, 1, [], {}, ['mock']])('rejects malformed projectMode %j without a write', async (projectMode) => {
    const before = (await listSessions(state.db!)).length
    const r = await POST(request({ title: 'Invalid', durationMin: 90, config: { projectMode } }))
    expect(r.status).toBe(400)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(await r.json()).toEqual({ error: 'Invalid project mode' })
    expect(state.getDb).not.toHaveBeenCalled()
    expect((await listSessions(state.db!)).length).toBe(before)
  })

  it.each([null, 'mock', true, 1, [], [{ projectMode: 'mock' }]])('rejects malformed config %j without silently creating a real exam', async (config) => {
    const r = await POST(request({ title: 'Invalid', durationMin: 90, config }))
    expect(r.status).toBe(400)
    expect(await r.json()).toEqual({ error: 'Invalid exam config' })
    expect(state.getDb).not.toHaveBeenCalled()
  })

  it('retains title, duration and JSON validation for mocks', async () => {
    for (const b of [
      { title: '', durationMin: 90 },
      { title: 'MOCK', durationMin: 9 },
      { title: 'MOCK', durationMin: 301 },
      { title: 'MOCK', durationMin: 90.5 },
    ]) expect((await POST(request({ ...b, config: { projectMode: 'mock' } }))).status).toBe(400)
    expect((await POST(new Request('http://localhost', { method: 'POST', body: '{}' }))).status).toBe(415)
    expect((await POST(new Request('http://localhost', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' }))).status).toBe(400)
    expect(state.getDb).not.toHaveBeenCalled()
  })

  it('status changes do not provide an alternate way to change a session project mode', async () => {
    const s = await createSession(state.db!, { title: 'Real exam', durationMin: 90 })
    const r = await PATCH(request({ status: 'open', config: { projectMode: 'mock' } }, 'PATCH'), { params: Promise.resolve({ id: s.id }) })
    expect(r.status).toBe(200)
    expect(await getSession(state.db!, s.id)).toMatchObject({ status: 'open', config: DEFAULT_CONFIG })
    expect((await getSession(state.db!, s.id))!.config).not.toHaveProperty('projectMode')
  })
})
