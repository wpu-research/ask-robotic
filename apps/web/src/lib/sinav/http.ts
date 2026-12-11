// Sınav rotalarının ortak yardımcıları (yalnız sunucu).
import { cookies } from 'next/headers'
import { getAdminUser } from '@/lib/auth/admin'
import { getDb } from '@/lib/db'
import { attemptByToken, EXAM_COOKIE, ExamError, getSession, type ExamSession } from './service'
import { isUntimed } from './timing'
import './grader'

export const noStore = { 'Cache-Control': 'no-store' }
export const ok = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })
export const fail = (status: number, error: string) => Response.json({ error }, { status, headers: noStore })

export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try { return await fn() } catch (e) {
    if (e instanceof ExamError) return fail(e.status, e.message)
    console.error('[sinav]', e)
    return fail(500, 'Server error, please try again')
  }
}

export const isJson = (req: Request) => req.headers.get('content-type')?.includes('application/json') ?? false
export const body = async (req: Request) => {
  if (!isJson(req)) throw new ExamError(415, 'JSON expected')
  const b = await req.json().catch(() => null)
  if (!b || typeof b !== 'object') throw new ExamError(400, 'Invalid request')
  return b as Record<string, unknown>
}

export async function examToken() { return (await cookies()).get(EXAM_COOKIE)?.value ?? null }

export const mockResumeCookieName = (attemptId: string) => `ask_mock_${attemptId}`
const MOCK_RESUME_COOKIE = /^ask_mock_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/

/** Read only for an explicit join, never as a fallback for currentAttempt/GETs. */
export async function mockResumeTokens(): Promise<ReadonlyMap<string, string>> {
  const tokens = new Map<string, string>()
  for (const { name, value } of (await cookies()).getAll()) {
    const match = MOCK_RESUME_COOKIE.exec(name)
    if (match && value) tokens.set(match[1], value)
  }
  return tokens
}

/** Only explicit POST joins may change the active exam cookie. */
export async function setExamToken(token: string, session: ExamSession) {
  (await cookies()).set(EXAM_COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/',
    maxAge: 60 * 60 * 24 * (isUntimed(session.config) ? 365 : 1),
  })
}

/** Route handlers only, after authentication. A delayed GET must never switch the active exam. */
export async function renewPracticeToken(token: string, session: ExamSession, attemptId: string) {
  if (!isUntimed(session.config)) return
  (await cookies()).set(mockResumeCookieName(attemptId), token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    path: '/api/sinav', maxAge: 60 * 60 * 24 * 365,
  })
}

/** Çerezdeki giriş ve oturumu; yoksa 401. */
export async function currentAttempt() {
  const db = getDb()
  const token = await examToken()
  const a = await attemptByToken(db, token)
  if (!a || !token) throw new ExamError(401, 'No active exam on this device')
  const s = await getSession(db, a.sessionId)
  if (!s) throw new ExamError(404, 'Exam not found')
  return { db, a, s, token }
}

export async function requireAdmin() {
  const u = await getAdminUser()
  if (!u) throw new ExamError(403, 'Instructor login required')
  return u
}
