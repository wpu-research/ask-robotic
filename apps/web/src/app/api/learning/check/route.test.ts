import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ user: vi.fn(), limited: vi.fn(() => false) }))
vi.mock('@/lib/auth/current', () => ({ getCurrentUser: h.user }))
vi.mock('@/lib/auth/rate-limit', () => ({ rateLimited: h.limited }))
import { POST } from './route'
import { resolveItemKey } from '@/lib/learning/answer-key'

const req = (body: unknown, ct = 'application/json') => new Request('http://x/api/learning/check', { method: 'POST', headers: { 'content-type': ct }, body: typeof body === 'string' ? body : JSON.stringify(body) })
beforeEach(() => { h.user.mockResolvedValue(null); h.limited.mockReturnValue(false) })

describe('POST /api/learning/check', () => {
  const key = resolveItemKey('drone.u01.q1')!
  it('doğru şık: correct true; yanlış: false ve anahtar döner', async () => {
    const ok = await (await POST(req({ itemId: 'drone.u01.q1', chosen: key.answer }))).json()
    expect(ok.correct).toBe(true)
    const wrong = await (await POST(req({ itemId: 'drone.u01.q1', chosen: (key.answer + 1) % key.optionCount }))).json()
    expect(wrong).toMatchObject({ correct: false, answer: key.answer })
    expect(typeof wrong.why).toBe('string')
  })
  it('istemci correct alanı kabul edilmez (strict)', async () => {
    expect((await POST(req({ itemId: 'drone.u01.q1', chosen: 0, correct: true }))).status).toBe(400)
  })
  it('bilinmeyen madde 404, şık aralık dışı 404, JSON değil 415, hız sınırı 429', async () => {
    expect((await POST(req({ itemId: 'drone.u99.q1', chosen: 0 }))).status).toBe(404)
    expect((await POST(req({ itemId: 'drone.u01.q1', chosen: 9 }))).status).toBe(404)
    expect((await POST(req('x', 'text/plain'))).status).toBe(415)
    h.limited.mockReturnValue(true)
    expect((await POST(req({ itemId: 'drone.u01.q1', chosen: 0 }))).status).toBe(429)
  })
})
