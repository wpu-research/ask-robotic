import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  user: vi.fn(), limited: vi.fn(() => false), enabled: vi.fn(() => true), stream: vi.fn(), gate: vi.fn(), profile: vi.fn(), save: vi.fn(), consent: vi.fn(),
}))
vi.mock('@/lib/db', () => ({ getDb: () => ({}) }))
vi.mock('@/lib/auth/current', () => ({ getCurrentUser: h.user }))
vi.mock('@/lib/auth/rate-limit', () => ({ rateLimited: h.limited }))
vi.mock('@/lib/tutor/claude', () => ({ streamTutor: h.stream, tutorEnabled: h.enabled, tutorErrorInfo: () => ({ status: 502, error: 'tutor_unavailable' }) }))
vi.mock('@/lib/tutor/server', () => ({ tutorGate: h.gate, loadTutorUser: h.profile, saveTutorExchange: h.save }))
vi.mock('@/lib/learning/coach-server', async (orig) => ({ ...(await orig<typeof import('@/lib/learning/coach-server')>()), hasGuardianAiConsent: h.consent }))
import { POST } from './route'
import { resetDailyCounts } from '@/lib/tutor/limits'
import { outcomeRegistry } from '@/lib/learning/outcomes/index'

const OUT = outcomeRegistry.all().find((x) => x.course === 'drone' && x.unit === 2)!.id
const req = (body: unknown) => new Request('http://x/api/learning/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
const gen = (text: string) => async function* () { yield text; return { stopReason: 'end_turn', model: 'm', fallback: false } }
beforeEach(() => {
  vi.stubEnv('DATABASE_URL', 'postgres://x'); resetDailyCounts()
  h.user.mockResolvedValue({ id: 'u1' }); h.limited.mockReturnValue(false); h.enabled.mockReturnValue(true)
  h.gate.mockResolvedValue({ ok: true }); h.profile.mockResolvedValue({ age: 16, locale: 'tr' }); h.consent.mockResolvedValue(false)
  h.save.mockResolvedValue(undefined); h.stream.mockReset()
})

describe('POST /api/learning/coach', () => {
  it('anahtar yok → 503; misafir → 401; hız sınırı → 429', async () => {
    h.enabled.mockReturnValue(false); expect((await POST(req({ outcomeId: OUT }))).status).toBe(503)
    h.enabled.mockReturnValue(true); h.user.mockResolvedValue(null); expect((await POST(req({ outcomeId: OUT }))).status).toBe(401)
    h.user.mockResolvedValue({ id: 'u1' }); h.limited.mockReturnValue(true); expect((await POST(req({ outcomeId: OUT }))).status).toBe(429)
  })
  it('13 yaş altı onaysız → 403, model çağrılmaz; veli onayıyla geçer', async () => {
    h.profile.mockResolvedValue({ age: 10, locale: 'tr' })
    const r = await POST(req({ outcomeId: OUT }))
    expect(r.status).toBe(403); expect((await r.json()).error).toBe('consent_required'); expect(h.stream).not.toHaveBeenCalled()
    h.consent.mockResolvedValue(true); h.stream.mockImplementation(gen('Doğru [K1].'))
    expect((await POST(req({ outcomeId: OUT }))).status).toBe(200)
  })
  it('kurum AI koçu kapattıysa 403', async () => {
    h.gate.mockResolvedValue({ ok: false, reason: 'org_disabled' }); expect((await POST(req({ outcomeId: OUT }))).status).toBe(403)
  })
  it('atıflı yanıt kaynakla döner, claude-sonnet-5-5 modeliyle çağrılır; atıfsız yanıt "bilmiyorum"', async () => {
    h.stream.mockImplementation(gen('İtki ağırlığa eşittir [K1].'))
    const ok = await (await POST(req({ outcomeId: OUT }))).json()
    expect(ok.status).toBe('ok'); expect(ok.sources[0].href).toBe('/muhendislik/drone/ders/2')
    expect(h.stream.mock.calls[0][4]).toBe('claude-sonnet-5-5')
    h.stream.mockImplementation(gen('Uydurma yanıt.'))
    expect((await (await POST(req({ outcomeId: OUT }))).json()).status).toBe('unknown')
  })
  it('kaynağı olmayan kazanım: model çağrılmadan "bilmiyorum"; geçersiz gövde 400', async () => {
    const r = await (await POST(req({ outcomeId: 'yok.u01' }))).json()
    expect(r.status).toBe('unknown'); expect(h.stream).not.toHaveBeenCalled()
    expect((await POST(req({ outcomeId: OUT, ekstra: 1 }))).status).toBe(400)
  })
})
