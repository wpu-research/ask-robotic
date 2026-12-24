import { getDb } from '@/lib/db'
import { listLmsGrades } from '@/lib/lms/grades'
import { LMS_COURSES, verifyRequest, type LmsCourse } from '@/lib/lms/token'

export const dynamic = 'force-dynamic'

// GET ?course=esof301&since=<ISO>: çevrimiçi üniversite sunucusu notları çeker. İmza: x-lms-time + x-lms-signature =
// HMAC(LMS_SSO_SECRET, `${time}.${sorgu dizesi}`), sorgu dizesi `?`siz ve gönderildiği gibi (ör. "course=esof301").
export async function GET(req: Request) {
  const url = new URL(req.url)
  const qs = url.search.replace(/^\?/, '')
  if (!verifyRequest(process.env.LMS_SSO_SECRET ?? '', qs, req.headers.get('x-lms-time'), req.headers.get('x-lms-signature'))) {
    return Response.json({ error: 'İmza geçersiz' }, { status: 401 })
  }
  const course = url.searchParams.get('course')
  if (!(LMS_COURSES as readonly string[]).includes(course ?? '')) return Response.json({ error: 'Geçersiz ders' }, { status: 400 })
  const sinceQ = url.searchParams.get('since')
  const since = sinceQ ? new Date(sinceQ) : undefined
  if (since && Number.isNaN(since.getTime())) return Response.json({ error: 'Geçersiz tarih' }, { status: 400 })
  return Response.json({ grades: await listLmsGrades(getDb(), course as LmsCourse, { since }) }, { headers: { 'cache-control': 'no-store' } })
}
