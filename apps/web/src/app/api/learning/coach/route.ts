import { z } from 'zod'
import { getDb } from '@/lib/db'
import { isJson } from '@/lib/auth/http'
import { rateLimited } from '@/lib/auth/rate-limit'
import { getCurrentUser } from '@/lib/auth/current'
import { hasGuardianAiConsent, isUnder13 } from '@/lib/learning/coach-server'
import { buildCoachContext, buildPassages, COACH_DAILY, COACH_PER_MIN, COACH_SYSTEM, coachModel, MAX_QUESTION_CHARS, UNKNOWN_TEXT, validateCoachAnswer } from '@/lib/learning/coach'
import { outcomeRegistry } from '@/lib/learning/outcomes/index'
import { ID_RE } from '@/lib/learning/types'
import { streamTutor, tutorEnabled, tutorErrorInfo } from '@/lib/tutor/claude'
import { refundDaily, takeDaily } from '@/lib/tutor/limits'
import { loadTutorUser, saveTutorExchange, tutorGate } from '@/lib/tutor/server'

export const dynamic = 'force-dynamic'

const bodySchema = z.object({
  outcomeId: z.string().regex(ID_RE),
  question: z.string().trim().max(MAX_QUESTION_CHARS).optional(),
  lang: z.enum(['tr', 'en']).optional(),
}).strict()

const json = (body: unknown, status = 200, headers?: Record<string, string>) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } })

// "Bu konuyu açıkla": yanıt yalnız ünite metninden, atıflı; kaynak yoksa "bilmiyorum". Mevcut Mac altyapısı (lib/tutor) yeniden kullanılır.
// Yalnız giriş yapmış öğrenci (anahtar yoksa 503; arayüz zaten gizler). 13 yaş altı: veli/öğretmen onayı (consents 'ai_tutor').
export async function POST(req: Request) {
  if (!tutorEnabled()) return json({ error: 'coach_disabled' }, 503)
  if (!process.env.DATABASE_URL) return json({ error: 'coach_disabled' }, 503)
  if (!isJson(req)) return json({ error: 'JSON bekleniyor' }, 415)
  const user = await getCurrentUser().catch(() => null)
  if (!user) return json({ error: 'login_required' }, 401)
  if (rateLimited(`coach|${user.id}`, COACH_PER_MIN, 60_000)) return json({ error: 'too_fast' }, 429, { 'retry-after': '20' })
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return json({ error: 'Geçersiz istek' }, 400)
  const { outcomeId, question } = parsed.data

  const db = getDb()
  const now = new Date()
  let profile: Awaited<ReturnType<typeof loadTutorUser>>
  try {
    const gate = await tutorGate(db, user.id)
    if (!gate.ok) return json({ error: 'tutor_not_allowed', reason: gate.reason }, 403)
    profile = await loadTutorUser(db, user.id, now)
    if (isUnder13(profile.age) && !(await hasGuardianAiConsent(db, user.id))) return json({ error: 'consent_required' }, 403)
  } catch { return json({ error: 'tutor_unavailable' }, 503) }

  const lang = (parsed.data.lang ?? profile.locale) === 'en' ? 'en' : 'tr'
  const outcome = outcomeRegistry.get(outcomeId)
  const passages = buildPassages(outcomeId, lang, question ?? '')
  // Kaynak yoksa modele hiç gitmez (kota da harcanmaz)
  if (!outcome || !passages.length) return json({ status: 'unknown', answer: UNKNOWN_TEXT[lang] })

  const key = `coach-day|${user.id}`
  if (!takeDaily(key, COACH_DAILY, now).ok) return json({ error: 'daily_limit', limit: COACH_DAILY }, 429)

  const ask = question || (lang === 'en' ? 'Explain this topic.' : 'Bu konuyu açıkla.')
  let text = ''
  let refused = false
  try {
    const gen = streamTutor(buildCoachContext(passages, outcome.title[lang], lang), [{ role: 'user', content: ask }], req.signal, COACH_SYSTEM, coachModel())
    let step = await gen.next()
    while (!step.done) { text += step.value; step = await gen.next() }
    refused = step.value.stopReason === 'refusal'
  } catch (err) {
    refundDaily(key, now)
    const info = tutorErrorInfo(err)
    if (info.status >= 500 && info.status !== 503) console.error('[coach]', err)
    return json({ error: info.error }, info.status)
  }
  const result = refused ? ({ status: 'unknown', answer: UNKNOWN_TEXT[lang] } as const) : validateCoachAnswer(text, passages, lang)
  // Öğretmen/veli görsün diye diğer Mac sohbetleriyle aynı yere kaydedilir
  await saveTutorExchange(db, { userId: user.id, deviceId: null, lessonId: null, question: `[koç:${outcomeId}] ${ask}`, answer: result.answer, flag: refused ? 'refusal' : null }).catch((e) => console.error('[coach] kayıt', e))
  return json(result)
}
