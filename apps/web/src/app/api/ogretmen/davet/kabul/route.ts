import { getDb } from '@/lib/db'
import { acceptInvite } from '@/lib/org-staff'
import { bad, currentUserId, readJson } from '@/lib/teacher-page'

export const dynamic = 'force-dynamic'

// Davet kodunu kabul eder: { token }. Giriş şart; kullanıcı okula öğretmen olarak eklenir.
export async function POST(req: Request) {
  const userId = await currentUserId()
  if (!userId) return bad('Giriş yapmalısın', 401)
  const body = await readJson(req)
  const token = typeof body?.token === 'string' ? body.token : ''
  if (!token) return bad('Davet bağlantısı geçersiz ya da süresi dolmuş')
  const r = await acceptInvite(getDb(), userId, token)
  return r.ok ? Response.json({ ok: true, orgName: r.orgName, already: r.already }) : bad(r.error, r.status)
}
